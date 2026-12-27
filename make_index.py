"""Rebuild the sample index and poster thumbnails from the ten original MP4s."""
import csv
import json
from hashlib import sha256
from engine import ROOT, sample, jpeg, score

folder = ROOT / 'examples'
english = json.loads((folder/'en.json').read_text('utf-8'))
clips = {}
with (folder/'annotations.csv').open(encoding='utf-8-sig') as f:
    for row in csv.DictReader(f):
        sid = row['id']
        data = (folder/'videos'/f'{sid}.mp4').read_bytes()
        assert sha256(data).hexdigest() == row['sha256_clip']
        title,category,q,summary = english[sid]
        item = dict(id=sid,title=title,category=category,question=q,summary=summary,
                    original=row['question'],reference=row['resume_attendu'],credit=row['credit'],
                    source=row['url_source'],license=row['licence'],start=float(row['debut_s']) if row['debut_s'] else None,
                    end=float(row['fin_exclue_s']) if row['fin_exclue_s'] else None)
        for n in (4,12):
            dur, frames = sample(data,n)
            item['duration']=dur
            ts = [t for t,_ in frames]
            item[str(n)] = dict(samples=ts,covered=score(item,ts,[])[0])
        thumb = frames[[1,2,6,5,3,5,5,11,6,10][int(sid[1:])-1]][1]
        thumb.thumbnail((200,180))
        item['thumbnail']=jpeg(thumb)
        clips[sid]=item
(folder/'index.json').write_text(json.dumps(clips,ensure_ascii=False),encoding='utf-8')
