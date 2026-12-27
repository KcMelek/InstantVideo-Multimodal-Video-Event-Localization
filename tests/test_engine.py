import json

import httpx
import pytest
from groq import Groq

import engine as iv

CLIPS = iv.ROOT / 'examples'
INDEX = json.loads((CLIPS/'index.json').read_text('utf-8'))
CAT = (CLIPS/'videos/V04.mp4').read_bytes()


def test_all_clips_and_midpoints():
    count = {4:0,12:0}
    for sid, info in INDEX.items():
        clip = (CLIPS/'videos'/f'{sid}.mp4').read_bytes()
        for n in count:
            dur, frames = iv.sample(clip,n)
            ts = [stamp for stamp, _ in frames]
            assert dur == info['duration'] and ts == info[str(n)]['samples']
            assert len(list(iv.grids(frames))) == n // 4
            if iv.score(info, ts, [])[0]:
                count[n] += 1
        assert ts[1::3] == info['4']['samples']
    assert count == {4:6,12:8}


def test_scoring():
    cat = INDEX['V04']
    assert iv.score(cat,cat['4']['samples'],[]) == (False,'Not sampled')
    for times, verdict in [([8.5],'Localized'),([10.8],'Outside interval'),([7.2,8.8],'Outside interval'),([],'Missed')]:
        assert iv.score(cat,cat['12']['samples'],times) == (True,verdict)
    assert iv.score(INDEX['V08'],[0.5],[]) == (None,'Correct abstention')
    assert iv.score(INDEX['V09'],[0.5],[0.5]) == (None,'False alarm')


@pytest.mark.parametrize('bad',[b'',b'no movie',b'0000ftypbroken'])
def test_bad_mp4(bad):
    with pytest.raises(iv.AppError):
        iv.sample(bad,4)


@pytest.mark.parametrize('ids', [[5],[0],[True],[-1],['1'],None])
def test_no_invalid_ids(ids):
    with pytest.raises(iv.AppError):
        iv.validate({'resume':'OK','answer':'yes','indices':ids},4)


def test_empty_answer_and_untrusted_claim():
    result = iv.validate({'resume':'Station','answer':'doors opened','indices':[]},4)
    assert result['ids']==[] and result['answer']==''
    with pytest.raises(iv.AppError):
        iv.request([], " ", iv.MODEL)


def client(handler):
    return Groq(api_key='unused',max_retries=0,http_client=httpx.Client(
        transport=httpx.MockTransport(handler),trust_env=False))


def test_groq_transport_retry_grid_cache_and_no_label_leak(tmp_path, monkeypatch):
    calls, delays = [], []
    def reply(req):
        body=json.loads(req.content)
        parts=body['messages'][0]['content']
        assert len(parts)==4
        assert parts[0]['text']==iv.BENCHMARK+INDEX['V04']['original']
        assert all(i['image_url']['url'].startswith('data:image/jpeg;base64,') for i in parts[1:])
        assert all(v not in str(body) for v in ['debut_s','reference_summary','V04.mp4'])
        calls.append(1)
        if len(calls)==1:
            return httpx.Response(429,headers={'retry-after':'0'},json={'error':{'message':'busy'}})
        payload=json.dumps(dict(resume='Chat',indices=[7,6,6]))
        return httpx.Response(200,json={'id':'test','object':'chat.completion','created':1,
            'model':iv.MODEL,'choices':[{'index':0,'message':{'role':'assistant','content':payload},
            'finish_reason':'stop'}],'usage':{'prompt_tokens':20,'completion_tokens':4,'total_tokens':24}})
    real_call=iv.call_groq
    monkeypatch.setattr(iv, 'call_groq',lambda *a:real_call(*a,sleep=delays.append))
    with client(reply) as fake:
        args = (CAT, INDEX['V04']['original'], 12, iv.MODEL, 'unused')
        first=iv.analyze(*args,{},True,tmp_path,fake)
        again=iv.analyze(*args,{},True,tmp_path,fake)
    assert first['times']==[8.8,10.4] and first['tokens']==24
    assert len(calls)==2 and delays==[2] and again['cached']


def test_long_cooldown():
    def fail(req):
        return httpx.Response(429,headers={'retry-after':'900'},json={'error':{'message':'busy'}})
    with client(fail) as fake, pytest.raises(iv.Cooldown):
        iv.call_groq(fake,iv.request(iv.sample(CAT,4)[1],"When?",iv.MODEL),4,False)
