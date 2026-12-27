// Vanilla JS in Streamlit's isolated component. No external assets or client-side API key.
export default function render({parentElement, data, setTriggerValue}) {
  let root=parentElement.querySelector('#studio')
  if(!root){
    root=document.createElement('div')
    root.id='studio'
    parentElement.append(root)
    root.app=create(root)
  }
  root.app.update(data,setTriggerValue)
}

function create(root){
 const $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)]
 const paths={
 home:'M3 4h18v16H3z M14 4v16 M3 10h11',
 lab:'M9 3h6 M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3 M8 14h8',
 book:'M3 6h18v14H3z M7 3h10 M8 6v14 M16 6v14',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2q-2 1-2 3 M12 17h.01',
 up:'M12 16V3 M7 8l5-5 5 5 M4 15v4q0 2 2 2h12q2 0 2-2v-4',
 spark:'M10 4q0 8 8 9-8 1-8 9-1-8-8-9 7-1 8-9Z M19 2v6 M16 5h6',
 go:'M4 12h16 M13 5l7 7-7 7',close:'M6 6l12 12M18 6 6 18',
 scan:'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6 M3 12h18',
 movie:'M3 5h18v14H3z M7 5v14 M17 5v14 M3 10h4 M17 10h4 M3 14h4 M17 14h4',
 full:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6M22 9l-6 6',
 vol:'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12',
 play:'M6 4l13 8-13 8Z',pause:'M6 5h3v14H6zM15 5h3v14h-3z',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 download:'M12 3v12 M7 10l5 5 5-5M4 16v5h16v-5',
 reset:'M4 10a8 8 0 1 1 1 6 M3 4v6h6',down:'M6 9l6 6 6-6',
 compare:'M3 5h7v14H3z M14 5h7v14h-7z',
 check:'M4 12l5 5L20 6',history:'M4 10a8 8 0 1 1 1 6 M3 4v6h6 M12 8v5l3 2'
 }
 function ic(name,size=19){return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${['play','pause'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`}
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const time=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(Math.floor(x%60)).padStart(2,'0')
 const sec=x=>Number(x.toFixed(3))+'s'
 const iconBtn=(act,label,icon)=>`<button data-a="${act}" class="icon" title="${label}" aria-label="${label}">${ic(icon)}</button>`
 let demo=false, d,emit,clip,ref,mode=12,active=12,results=[],history=[],objectURL,pendingFile,busy=false,stop=false,seq=0,job,playError=false
 const question=()=>$('#question').value.trim()
 const frames=n=>n===4&&clip.frames.length===12?clip.frames.filter((_,i)=>i%3===1):clip.frames
 root.innerHTML=`
 <header><div class="nav">
 <div class="brand"><svg viewBox="0 0 38 38" width="36" height="36" aria-hidden="true"><path fill="#8874ff" d="M4 6Q4 1 9 4L29 16Q34 19 29 22L9 34Q4 37 4 32Z"/><path fill="#ccbdff" d="M14 8Q14 4 18 7L34 17Q37 19 34 21L18 31Q14 34 14 30Z"/><path fill="#6643ed" d="M14 10L29 19 14 28Z"/></svg>Instant<span>Video</span></div>
 <nav><button data-a="home" class="selected">${ic('home',17)}Workspace</button><button data-a="lab">${ic('lab',17)}Experiments</button></nav>
 <div class="end"><button id="status" data-a="setup"></button>${iconBtn('help','How it works','help')}</div>
 </div></header>
 <main>
 <section id="home">
 <div class="top"><h1>Video workspace</h1><div class="actions">
 <button class="secondary" data-a="library">${ic('book')}Sample videos ${ic('down',15)}</button>
 <button class="primary" data-a="upload">${ic('up',18)}Upload video</button></div></div>
 <div class="pair">
 <div id="player">
 <video playsinline preload="auto" muted></video>
 <img id="still" alt="Selected video frame" hidden/>
 <div class="meta">${ic('movie',17)}<b id="clipName"></b><span id="clipTag"></span></div>
 <button data-a="play" class="bigplay" aria-label="Play video">${ic('play',28)}</button>
 <div id="fallback" hidden></div>
 <div class="transport"><div class="track"><input id="scrub" aria-label="Video position" type="range" min="0" step=".001" value="0"/><div id="markers"></div></div>
 <div class="tools">${iconBtn('toggle','Play or pause','play')}<span class="counter"></span><div class="end">${iconBtn('mute','Toggle sound','mute')}${iconBtn('full','Fullscreen','full')}</div></div></div></div>
 <div class="panel ask">
 <div class="row"><span class="spark">${ic('spark',22)}</span><h2>Ask about this video</h2><div class="end">${iconBtn('history','Previous answers','history')}</div></div>
 <div class="field"><textarea aria-label="Video question" id="question" placeholder="Ask when an event happens or what you see…" maxlength="300"></textarea><div class="fieldFoot"><button data-a="reset">${ic('reset',14)}<span></span></button><small id="limit"></small></div></div>
 <div><div class="row setting">Frame sampling <span class="end">${iconBtn('help','About frame sampling','help')}</span></div>
 <div class="segments"><button data-a="4">4 frames</button><button data-a="12">12 frames</button><button data-a="compare">${ic('compare',16)}Compare</button></div></div>
 <div><button data-a="analyze" class="primary wide"></button><div id="privacy"></div></div>
 </div></div>
 <div id="answers" hidden></div>
 <div class="panel strip">
 <div class="row striphead">${ic('scan',20)}<h2>Sampled frames</h2><span class="count"></span><div class="end">Click a frame to jump to it</div></div>
 <div id="frames"></div></div>
 <div id="credit"></div>
 </section>
 <section id="lab" hidden></section>
 <div id="toast" role="status" hidden></div>
 <div id="drop" hidden>${ic('up',38)} Drop your MP4 here</div>
 <div id="waiting" role="status" hidden><i></i><span></span></div>
 <input type="file" accept=".mp4,video/mp4" id="file" hidden />
 <dialog><div class="row"><h2></h2><div class="end">${iconBtn('close','Close','close')}</div></div><div id="dialogbody"></div></dialog>
 </main>`
 const video=$('video'), field=$('#question'),dialog=$('dialog')
 let to,ticker
 function toast(s){clearTimeout(to);$('#toast').textContent=s;$('#toast').hidden=false;to=setTimeout(()=>$('#toast').hidden=true,7000)}
 function loading(label){
   busy=!!label
   $('#waiting').hidden=!busy;$('#waiting span').textContent=label||''
   clearInterval(ticker)
   if(busy&&!label.includes('next trial')){
     const start=Date.now()
     ticker=setInterval(()=>{if(!root.isConnected){clearInterval(ticker);return}
       const s=Math.floor((Date.now()-start)/1000)
       $('#waiting span').textContent=label+' '+s+'s'+(s>20?' · Waiting for Groq':'')
     },1000)
   }
   all('.actions button,.segments button,[data-a=analyze],nav button,[data-a=reset],[data-a=history]').forEach(b=>b.disabled=busy)
   field.disabled=busy
 }
 function send(req,label){loading(label);emit('event',{...req,seq:++seq})}
 function show(name,body){
   video.pause();$('dialog h2').textContent=name;$('#dialogbody').innerHTML=body
   if(!dialog.open)dialog.showModal()
 }
 function setup(){
  show('Groq connection',`<p>${d.ready?'A key is configured on the server.':'Reference mode uses the labeled sample videos. Add your Groq key to ask your own questions or run the experiment.'}</p>
  <p>Model &nbsp; <code>${esc(d.model)}</code></p>
  ${d.ready?'<button data-a="demo" class="secondary">'+(demo?'Use Groq for questions':'Use reference mode in the workspace')+'</button>':''}
  <h3>Local setup</h3><p>Open <code>.env</code> in the app folder. Set <code>GROQ_API_KEY</code>, save and restart Streamlit. Keep the key private.</p>
  <p>For hosted apps, use a server secret. Only the question and sampled image grids go to Groq. Upload only clips you have permission to share.</p>`)
 }
 function help(){
  show('How it works',`<h3>1 &nbsp; Choose a video</h3><p>Try one of ten examples or drag an MP4 onto the workspace. Use H.264 for browser playback, up to 50 MB and under two minutes.</p>
  <h3>2 &nbsp; Ask a visual question</h3><p>Ask in English or French. Audio is not analyzed. Four frames use one grid, twelve use three. Compare runs both separately.</p>
  <h3>3 &nbsp; Inspect the evidence</h3><p>Click timestamps or thumbnails to seek to the cited frames. An event can happen between samples. No evidence does not prove absence.</p>
  <h3>Experiments</h3><p>Use the notebook’s ten French questions and compare coverage with localization. Coverage is computed locally. Live scores need Groq.</p><button class="secondary" data-a="setup">Groq setup</button>`)
 }
 function openLibrary(){
  show('Sample videos',`<div class="library">${Object.values(d.examples).map(x=>`<button class="sample ${x.id===clip.sid?'chosen':''}" data-a="open" data-id="${x.id}"><img src="${x.thumbnail}" alt=""><div><b>${esc(x.title)}</b><small>${x.id} &nbsp;·&nbsp; ${x.category} &nbsp;·&nbsp; ${sec(x.duration)}</small></div></button>`).join('')}</div>`)
 }
 function upload(f){
  if(!f||busy)return
  video.pause()
  if(!/\.mp4$/i.test(f.name)||!f.size||f.size>50000000)return toast('Choose a non-empty MP4 up to 50 MB.')
  pendingFile=f;loading('Reading video…')
  const reader=new FileReader()
  reader.onerror=()=>{loading();toast('Unable to read this file.')}
  reader.onload=()=>send({action:'upload',name:f.name,payload:reader.result.split(',')[1]},'Checking video and extracting frames…')
  reader.readAsDataURL(f)
 }
 function setClip(c){
   clip=c;ref=d.examples[c.sid];results=[];history=[];playError=false
   if(objectURL)URL.revokeObjectURL(objectURL)
   const blob=c.mp4?new Blob([Uint8Array.from(atob(c.mp4),s=>s.charCodeAt(0))],{type:'video/mp4'}):pendingFile
   objectURL=URL.createObjectURL(blob);pendingFile=null
   video.pause();video.poster=frames(c.frames.length)[Math.floor(c.frames.length*.45)].src
   video.src=objectURL;video.muted=true;video.load()
   $('#still').hidden=true;$('#fallback').hidden=true
   $('#player').classList.remove('failed','playing')
   $('#clipName').textContent=c.name;$('#clipTag').textContent=ref?'Sample · '+c.sid:'MP4'
   $('#credit').innerHTML=ref?`<a target="_blank" rel="noopener" href="${esc(ref.source)}">${esc(ref.credit)} · Wikimedia Commons ↗</a> &nbsp; / &nbsp; ${esc(ref.license)}`:'Uploaded video · Stored in this session'
   $('[data-a=mute]').innerHTML=ic('mute')
   $('[data-a=toggle]').innerHTML=ic('play')
   $('#scrub').max=c.duration;position(0)
   field.value=ref?.question||'';$('#file').value=''
   $('[data-a=reset] span').textContent=ref?'Sample question':'Clear'
   setMode(c.frames.length);home()
 }
 function position(t){
   if(!clip)return
   $('#scrub').value=t;$('#scrub').style.setProperty('--at',100*t/clip.duration+'%')
   const clock=x=>time(x)+'.'+String(Math.floor(x*10+.0001)%10)
   $('.counter').textContent=clock(t)+'  /  '+clock(clip.duration)
   all('.thumb').forEach(b=>b.classList.toggle('now',Math.abs(+b.dataset.t-t)<.05))
 }
 function seek(t){
   if(!Number.isFinite(t))return
   video.pause()
   if(!playError)video.currentTime=t
   const exact=clip.frames.find(f=>f.t===t)
   $('#still').hidden=!exact
   if(exact)$('#still').src=exact.src
   position(t)
 }
 function play(){
   if(playError)return toast('Playback unavailable. Inspect the extracted frames or upload H.264.')
   if(!video.paused)return video.pause()
   $('#still').hidden=true
   video.play().catch(()=>toast('This browser cannot play the video. Use the frame previews.'))
 }
 video.onplay=()=>{$('#player').classList.add('playing');$('[data-a=toggle]').innerHTML=ic('pause')}
 video.onpause=()=>{$('#player').classList.remove('playing');$('[data-a=toggle]').innerHTML=ic('play')}
 video.ontimeupdate=()=>position(video.currentTime)
 video.onerror=()=>{playError=true;$('#player').classList.add('failed');$('#fallback').textContent='Preview only · browser codec unavailable';$('#fallback').hidden=false}
 video.onclick=play;$('#still').onclick=play
 $('#scrub').oninput=e=>seek(+e.target.value)
 function setMode(n){
   if(clip.frames.length===4&&n!==4){toast('This clip has too few frames for that option.');return}
   mode=n;active=n===4?4:12;results=[]
   all('.segments button').forEach(b=>{const yes=b.dataset.a===String(n);b.classList.toggle('chosen',yes);b.setAttribute('aria-pressed',yes)})
   refresh();paint()
 }
 function refresh(){
   const sample=ref&&question()===ref.question
   $('#limit').textContent=field.value.length+' / 300'
   const action=d.ready&&!demo?(mode==='compare'?'Compare samples':'Analyze video'):sample?'View reference answer':demo?'Switch to Groq':'Set up Groq'
   $('[data-a=analyze]').innerHTML=action+' '+ic('go')
   $('#privacy').textContent=d.ready&&!demo?'Groq receives the question and sampled frames.':sample?'Annotated example · No API call':'New questions need a Groq API key.'
 }
 function paint(){
   const result=results.find(r=>r.n===active)
   $('.count').textContent=active
   function hit(i){return result?.ids.includes(i+1)}
   $('#frames').innerHTML=frames(active).map((f,i)=>`<button class="thumb ${hit(i)?'hit':''}" data-a="jump" data-t="${f.t}" title="Frame ${i+1} · ${sec(f.t)}"><img src="${f.src}" alt="Frame ${i+1}"><span>${sec(f.t)}</span></button>`).join('')
   $('#frames').className=active===4?'four':'twelve'
   all('.thumb img').forEach(img=>{
      function fit(){if(img.naturalHeight>img.naturalWidth)img.style.objectFit='contain'}
      if(img.complete)fit();else img.onload=fit
   })
   $('#markers').innerHTML=(result?.times||[]).map(t=>`<span style="left:${t*100/clip.duration}%"></span>`).join('')
   position(video.currentTime||0)
   const out=$('#answers');out.hidden=!results.length
   out.innerHTML=results.length?`<div class="row"><h2>${results[0].reference?'Reference answer':'Analysis'}</h2><button class="end secondary small" data-a="save">${ic('download',16)}Export JSON</button></div><div class="reports">${results.map(report).join('')}</div>`:''
 }
 function report(r){
   const note=r.reference?`Annotation · ${ref.start===null?'Event absent':sec(ref.start)+' – '+sec(ref.end)}`:`${r.cached?'Cached · ':''}${r.total}s total · ${r.api}s API · ${r.tokens??'—'} tokens`
   return `<article class="panel ${active===r.n?'focus':''}"><div class="row"><b>${r.n} frames</b><small>${note}</small></div>
   <p>${r.ids.length?esc(r.answer):'No evidence in these frames. An event can fall between samples.'}</p>
   <div class="evidence">${r.times.map(t=>`<button data-a="jump" data-n="${r.n}" data-t="${t}">${ic('play',13)}${sec(t)}</button>`).join('')}
   ${results.length>1&&active!==r.n?`<button data-a="inspect" data-n="${r.n}">Inspect frames</button>`:''}</div>
   <p class="summary"><b>${r.reference?'Reference summary':'Summary'}</b> ${esc(r.summary)}</p></article>`
 }
 function showResults(){
   active=results.at(-1).n;paint()
   history.unshift(results);history=history.slice(0,20)
   $('#answers').scrollIntoView({behavior:'smooth',block:'nearest'})
 }
 function analyze(){
   if(!question()){field.focus();return toast('Enter a question first.')}
   let ns=mode==='compare'?[4,12]:[mode]
   if(!d.ready||demo){
     if(!ref||question()!==ref.question)return setup()
     results=ns.map(n=>{
       const samples=frames(n).map(f=>f.t)
       const ids=samples.flatMap((t,i)=>ref.start!==null&&t>=ref.start&&t<ref.end?[i+1]:[])
       return {n,question:question(),reference:true,ids,times:ids.map(i=>samples[i-1]),
        summary:ref.summary,answer:'The highlighted frames fall inside the annotated interval.',interval:[ref.start,ref.end]}
     })
     showResults();return
   }
   job={kind:'ask',ns,done:[]};next()
 }
 function next(){
   const n=job.ns.shift()
   send({action:'ask',uid:clip.uid,question:question(),n},'Analyzing '+n+' frames with Groq…')
 }
 function home(){
   $('#home').hidden=false;$('#lab').hidden=true
   $('[data-a=home]').classList.add('selected');$('[data-a=lab]').classList.remove('selected')
 }
 function download(name,body,type){
   const a=document.createElement('a');a.download=name
   a.href=URL.createObjectURL(new Blob([body],{type}));a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }

 function rows(){
   return Object.values(d.examples).flatMap((x,i)=>(i%2?[12,4]:[4,12]).map(n=>({x,n,r:d.runs[x.id+'-'+n]})))
 }
 function stats(n){
   const trials=rows().filter(a=>a.n===n),pos=trials.filter(a=>a.x.start!==null),neg=trials.filter(a=>a.x.start===null)
   const ratio=(list,f)=>list.length?list.filter(f).length+' / '+list.length:'—'
   const times=trials.filter(a=>a.r).map(a=>a.r.total).sort((a,b)=>a-b),k=times.length
   const tokens=trials.filter(a=>a.r?.tokens!=null).map(a=>a.r.tokens)
   return `<div class="panel metric"><h2>${n} frames</h2>${[
   ['Event coverage',ratio(pos,a=>a.x[n].covered)],['Localized',ratio(pos.filter(a=>a.r),a=>a.r.verdict==='Localized')],
   ['False alarms',ratio(neg.filter(a=>a.r),a=>a.r.verdict==='False alarm')],
   ['Median time',k?((times[Math.floor(k/2)]+times[Math.floor((k-1)/2)])/2).toFixed(2)+'s':'—'],
   ['Mean tokens',tokens.length?Math.round(tokens.reduce((a,b)=>a+b,0)/tokens.length):'—']
   ].map(([l,v])=>`<div><small>${l}</small><strong>${v}</strong></div>`).join('')}</div>`
 }
 function lab(){
   video.pause();$('#home').hidden=true;$('#lab').hidden=false
   $('[data-a=lab]').classList.add('selected');$('[data-a=home]').classList.remove('selected')
   const count=rows().filter(a=>a.r).length
   const running=job?.kind==='bench'
   $('#lab').innerHTML=`<div class="top"><h1>Experiments</h1><div class="actions">
   <button data-a="csv" class="secondary">${ic('download')}Export CSV</button>
   ${running?'<button class="primary" data-a="stop">Pause</button>':count===20?'':`<button class="primary" data-a="run">${ic('lab')}${!d.ready?'Set up Groq':count?'Resume tests':'Run 20 tests'}</button>`}</div></div>
   <div class="labhead"><b>4 vs. 12 frames</b> · 10 annotated clips · ${count}/20 model responses</div>
   <p>Coverage checks timestamps locally. Localization scores the earliest model citation. Missing scores stay blank until Groq responds.</p>
   ${stats(4)}${stats(12)}
   <div class="panel table"><table><thead><tr><th>Clip</th><th>Reference</th><th>4 frames</th><th>12 frames</th><th></th></tr></thead><tbody>
   ${Object.values(d.examples).map(x=>`<tr><td><div class="row"><img src="${x.thumbnail}" alt="">${esc(x.title)}</div></td><td>${x.start===null?'Absent':sec(x.start)+' – '+sec(x.end)}</td>
   ${[4,12].map(n=>{let r=d.runs[x.id+'-'+n];return `<td>${r?esc(r.verdict):x.start===null?'Control':x[n].covered?'Covered':'Not sampled'}</td>`}).join('')}
   <td><button class="link" data-a="open" data-id="${x.id}" ${running?'disabled':''}>View ${ic('go',16)}</button></td></tr>`).join('')}</tbody></table></div>
   <p>Tests use the original French notebook questions. Scores reflect completed trials only. Repeated requests reuse their original times and token counts.</p>`
 }
 function benchmark(){
   const row=rows().find(a=>!a.r)
   if(stop||!row){loading();job=null;lab();toast(stop?'Paused. Completed trials are saved.':'All 20 tests completed.');return}
   send({action:'bench',sid:row.x.id,n:row.n},'Testing '+row.x.id+' · '+row.n+' frames…')
 }
 function csv(){
   const content=[['id','clip','frames','question','expected_start','end_exclusive','reference_summary','samples_s','covered','verdict','predicted_s','summary','model','prep_s','api_s','total_s','total_tokens','input_tokens','output_tokens','source']]
   for(const {x,n,r} of rows())content.push([x.id,x.title,n,x.original,x.start,x.end,x.reference,x[n].samples,x[n].covered,r?.verdict,r?.times,r?.summary,r?.model,r?.prep,r?.api,r?.total,r?.tokens,r?.input_tokens,r?.output_tokens,x.source])
   download('instantvideo-experiments.csv','\ufeff'+content.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')
 }
 root.onclick=e=>{
   const b=e.target.closest('button[data-a]');if(!b)return
   const a=b.dataset.a
   if(busy&&!['stop','mute','toggle','play','full','close','jump'].includes(a))return
   switch(a){
    case 'close':dialog.close();break
    case 'setup':setup();break
    case 'demo':
      demo=!demo;dialog.close();results=[];paint();refresh()
      $('#status').innerHTML='<span class="dot '+(demo?'':'green')+'"></span>'+(demo?'Reference mode':'Groq configured');break
    case 'help':help();break
    case 'home':home();break
    case 'lab':lab();break
    case 'library':openLibrary();break
    case 'open':dialog.close();video.pause();send({action:'open',sid:b.dataset.id},'Preparing sample…');break
    case 'upload':$('#file').value='';$('#file').click();break
    case '4':case '12':case 'compare':setMode(+a||a);break
    case 'reset':field.value=ref?.question||'';field.oninput();field.focus();break
    case 'analyze':analyze();break
    case 'toggle':case 'play':play();break
    case 'jump':case 'inspect':
      if(b.dataset.n){active=+b.dataset.n;paint()}
      if(a==='jump'){seek(+b.dataset.t);$('#player').scrollIntoView({behavior:'smooth',block:'nearest'})}
      break
    case 'mute':video.muted=!video.muted;b.innerHTML=ic(video.muted?'mute':'vol');break
    case 'full':
      if(document.fullscreenElement)document.exitFullscreen()
      else if($('#player').requestFullscreen)$('#player').requestFullscreen().catch(()=>toast('Fullscreen unavailable.'))
      else video.webkitEnterFullscreen?.()
      break
    case 'save':download('instantvideo-answer.json',JSON.stringify({clip:clip.name,results},null,2),'application/json');break
    case 'history':
      show('Previous answers',history.length?history.map((h,i)=>`<button class="past" data-a="recall" data-i="${i}">${esc(h[0].question)}<small>${h.map(r=>r.n).join(' + ')} frames</small></button>`).join('')+'<button data-a="clear" class="secondary">Clear session cache</button>':'<p>Answers for the current clip will appear here.</p>');break
    case 'clear':dialog.close();history=[];results=[];paint();send({action:'clear'},'Clearing cache…');break
    case 'recall':{
      const h=history[+b.dataset.i];dialog.close();field.value=h[0].question;setMode(h.length===2?'compare':h[0].n);results=h;paint();break
    }
    case 'csv':csv();break
    case 'run':if(!d.ready)setup();else show('Run the experiment','<p>Run the remaining tests using the ten public clips and their French questions. Each uncached test uses one Groq response. You can pause between requests.</p><button class="primary" data-a="start">Start experiment</button>');break
    case 'start':dialog.close();stop=false;job={kind:'bench'};lab();benchmark();break
    case 'stop':stop=true;b.textContent='Pausing…';break
   }
 }
 field.oninput=()=>{refresh();if(results.length){results=[];paint()}}
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();analyze()}}
 $('#file').onchange=e=>upload(e.target.files[0])
 root.ondragover=e=>{e.preventDefault();if(!busy)$('#drop').hidden=false}
 root.ondragleave=e=>{if(!root.contains(e.relatedTarget))$('#drop').hidden=true}
 root.ondrop=e=>{e.preventDefault();$('#drop').hidden=true;upload(e.dataTransfer.files[0])}
 dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}
 return {update(data,trigger){
   d=data;emit=trigger
   status()
   function status(){ $('#status').innerHTML=`<span class="dot ${d.ready&&!demo?'green':''}"></span>${d.ready&&!demo?'Groq configured':'Reference mode'}`
   }
   if(d.clip){loading();setClip(d.clip);return}
   if(!d.seq||d.seq!==seq)return
   if(d.error){
     loading();pendingFile=null
     if(job?.done?.length){results=job.done;showResults()}
     const wasBench=job?.kind==='bench';job=null;if(wasBench)lab()
     toast(d.error);return
   }
   if(d.cleared){loading();toast('Session cache cleared.');return}
   if(!d.result||!job)return
   if(job.kind==='bench'){
     lab()
     if(stop||!rows().some(a=>!a.r))return benchmark()
     const delay=d.result.cached?100:Math.max(7000,Math.ceil((d.result.tokens||3000)*8))
     loading('Saved · next trial in '+Math.ceil(delay/1000)+' s')
     setTimeout(benchmark,delay);return
   }
   job.done.push(d.result)
   if(job.ns.length){loading('First result saved · preparing comparison…');setTimeout(next,d.result.cached?50:7000);return}
   results=job.done;job=null;loading();showResults()
 }}
}
