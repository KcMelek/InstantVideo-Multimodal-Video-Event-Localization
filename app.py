"""Streamlit app. The Groq key and inference request are handled on the server."""
import binascii
import hashlib
import json
import os
import time
from base64 import b64decode
from dotenv import dotenv_values
import streamlit as st
from engine import ROOT, MODEL, LIMIT, AppError, Cooldown, sample, analyze, score, jpeg, b64

st.set_page_config(page_title="InstantVideo · Video Q&A", page_icon="🎬", layout="wide", initial_sidebar_state="collapsed")
st.html("""<style>
header[data-testid=stHeader], [data-testid=stToolbar], [data-testid=stDecoration], #MainMenu, footer{display:none!important}
.stMainBlockContainer,.block-container{max-width:none!important;padding:0!important}
[data-testid=stElementContainer]:has(iframe){margin:0}
[data-testid=stVerticalBlock]{gap:0!important}
.stApp,html,body{background:#0d0e13!important}
[data-stale=true]{opacity:1!important;transition:none!important}
</style>""")

env = dotenv_values(ROOT/'.env')
key = (os.getenv('GROQ_API_KEY') or env.get('GROQ_API_KEY') or '').strip()
model = (os.getenv('GROQ_MODEL') or env.get('GROQ_MODEL') or MODEL).strip()
examples = json.loads((ROOT/'examples/index.json').read_text('utf-8'))
results_dir = ROOT/'.results'
session = st.session_state
session.setdefault("cache", {})
session.setdefault("runs", {})
session.setdefault("wait_until",0)
ui = ROOT/'ui'

def video(sid):
    if sid not in examples:
        raise AppError("Unknown sample.")
    return (ROOT/'examples'/'videos'/(sid+'.mp4')).read_bytes()

def prepare(sid, raw, name):
    try:
        dur, frames = sample(raw,12)
    except AppError as exc:
        if "Too few" not in str(exc):
            raise
        dur, frames = sample(raw,4)
    uid = sid or hashlib.sha256(raw).hexdigest()[:16]
    clip = dict(uid=uid, sid=sid, name=name, duration=dur,
                frames=[dict(t=t, src=jpeg(img)) for t,img in frames])
    session.current = (clip,raw)
    return clip | ({"mp4":b64(raw)} if sid else {})

def handle(e):
    action = e.get('action')
    if action == 'open':
        sid=e.get('sid')
        return {'clip':prepare(sid,video(sid),examples[sid]['title'])}
    if action == 'upload':
        name=e.get('name','')
        payload=e.get('payload','')
        if not isinstance(name,str) or not name.lower().endswith('.mp4') or len(payload)>4*((LIMIT+2)//3):
            raise AppError("Choose an MP4 up to 50 MB.")
        try:
            raw=b64decode(payload,validate=True)
        except (binascii.Error,ValueError):
            raise AppError("Could not read this upload.")
        return {'clip':prepare(None,raw,name[:150])}
    if action == 'clear':
        session.cache.clear()
        return {'cleared':True}
    if action not in ('ask','bench'):
        raise AppError("Unknown action.")
    n=e['n']
    benchmark=action=='bench'
    if benchmark:
        sid=e['sid']
        raw=video(sid)
        question=examples[sid]['original']
    else:
        clip,raw=session.current
        if clip["uid"]!=e.get('uid'):
            raise AppError("The clip changed. Try again.")
        sid=clip['sid']
        question=e['question']
    if time.time()<session.wait_until:
        raise Cooldown(max(1,round(session.wait_until-time.time())))
    try:
        r=analyze(raw,question,n,model,key,session.cache,benchmark,results_dir)
    except Cooldown as ex:
        session.wait_until=time.time()+ex.seconds
        raise
    if benchmark:
        ref=examples[sid]
        coverage,verdict=score(ref,r['samples'],r['times'])
        r.update(sid=sid,covered=coverage,verdict=verdict,expected=[ref['start'],ref['end']])
        session.runs[sid+'-'+str(n)]=r
    return {"result":r}

def capture():
    session.incoming=session.studio.event

event=session.pop('incoming',None)
message={}
if event:
    message['seq']=event.get('seq')
    try:
        message.update(handle(event))
    except AppError as exc:
        message['error']=str(exc)
    except Exception as exc:
        message['error']="The action could not be completed. Check the file and server configuration."
        print("InstantVideo request failed:",type(exc).__name__)
elif 'current' not in session:
    message=handle({'action':'open','sid':'V07'})
else:
    clip,raw=session.current
    message={'clip':clip | {'mp4':b64(raw)}}
studio=st.components.v2.component('instantvideo_studio',js=(ui/'studio.js').read_text('utf-8'),
                                    css=(ui/'theme.css').read_text('utf-8'))
studio(key="studio",on_event_change=capture,
       data=dict(ready=bool(key),model=model,examples=examples,runs=session.runs,**message))
