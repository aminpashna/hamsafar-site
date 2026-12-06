import {radioLibrary as library} from './radio-library.mjs';
import {radioQueue,cleanRadioPlaylist,radioTime,stageStopsRadio} from './radio-core.mjs';
import {readRadioChoice,saveRadioChoice} from './radio-preferences.mjs';
import {RadioStartTimer,defaultRadioQueues} from './radio-autoplay.mjs';

const make=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
if(!document.querySelector('link[href="./radio.css"]')){const css=make('link');css.rel='stylesheet';css.href='./radio.css';document.head.append(css);}
const nf=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1});
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="3"/><path d="m5 8 13-5M6 12h6M6 16h3"/><circle cx="16" cy="15" r="2.5"/></svg>';
let shell,dialog,mini,audio,titleNode,stateNode,toggle,seek,clock,autoNotice,view='home',tab='',tracks=[],playlists=[],catalog=null,catalogTask=null;
let selectionScope=null,playScope=null,currentStep=null,queue=[],queueIndex=-1,current=null,objectURL=null,loadToken=0;
let positions={},savedAt=0,suppressed=new Set(),resumeAfterSpeech=false,editing=null,loaded=false,lastFocus;
let playSession=0,speechSession=0;
const startTimer=new RadioStartTimer({onStart:scope=>void startAutomaticRadio(scope,autoRevision)});
let autoActive=false,autoRevision=0,priming=false,automaticPlayback=false,automaticFallbacks=[],automaticStarting=false,automaticRepeat=false;
function cancelAutomatic(){autoRevision++;loadToken++;startTimer.cancel();automaticPlayback=false;automaticFallbacks=[];automaticRepeat=false;if(autoNotice)autoNotice.hidden=true;}
function choiceName(choice){return choice?.type==='playlist'?playlists.find(p=>p.id===choice.playlistId)?.name||choice.name:choice?.type==='track'?tracks.find(t=>t.id===choice.trackId)?.title||choice.name:choice?.name;}
function refreshRouteButtons(){
 for(const b of document.querySelectorAll('[data-radio-memory]')){
  const saved=readRadioChoice(b.dataset.radioMemory),text=saved?'رادیو همراه: '+choiceName(saved):'انتخاب رادیو همراه';
  const label=b.querySelector('.radio-stage-label');if(label)label.textContent=text;else b.textContent='◉ '+text;
  b.setAttribute('aria-label',text+' برای '+b.dataset.radioTitle);
 }
}
const statusNode=make('p','','radio-status');statusNode.setAttribute('role','status');statusNode.setAttribute('aria-live','polite');
const tell=text=>{statusNode.textContent=text;};
function button(text,action,cls=''){
 const b=make('button',text,cls);b.type='button';b.addEventListener('click',()=>{try{Promise.resolve(action()).catch(e=>tell(e.message||'این کار انجام نشد؛ دوباره تلاش کن.'));}catch(e){tell(e.message||'این کار انجام نشد؛ دوباره تلاش کن.');}});return b;
}
function label(text,control){const l=make('label',text);l.append(control);return l;}
function select(options,value){const s=make('select');for(const [v,t] of options)s.add(new Option(t,v));s.value=value;return s;}
function input(type,value=''){return Object.assign(make('input'),{type,value});}
const empty=(title,text)=>{const box=make('div','','radio-empty');box.append(make('strong',title),make('p',text));return box;};
function card(title,description,action){const b=button('',action,'radio-choice');const art=make('span','','radio-choice-icon');art.innerHTML=icon;b.append(art,make('strong',title),make('span',description));return b;}
function tabs(options){const bar=make('div','','radio-tabs');bar.setAttribute('aria-label','نوع پخش');for(const [value,text] of options){const b=button(text,()=>{tab=value;editing=null;render();});b.setAttribute('aria-pressed',String(tab===value));bar.append(b);}return bar;}
function heading(text,hint){const h=make('div','','radio-section-heading');h.append(make('h3',text));if(hint)h.append(make('p',hint));return h;}

function ensure(){
 if(shell)return;
 shell=make('section','','radio-shell');shell.setAttribute('aria-label','رادیو همراه');
 audio=make('audio');audio.preload='metadata';audio.dataset.hamsafarRadio='true';document.body.append(audio);
 mini=make('section','','radio-mini');mini.dataset.radioPlayer='';mini.hidden=true;mini.setAttribute('aria-label','کنترل پخش رادیو');
 const info=button('',()=>openRadio({stage:playScope}),'radio-mini-info');titleNode=make('strong','');stateNode=make('span','');info.append(titleNode,stateNode);
 const prev=button('قبلی',()=>move(-1),'radio-mini-skip');prev.setAttribute('aria-label','ترک قبلی');
 toggle=button('پخش',()=>togglePlayback(),'radio-toggle');
 const next=button('بعدی',()=>move(1),'radio-mini-skip');next.setAttribute('aria-label','ترک بعدی');
 const collapse=button('⌄',()=>setPlayerCollapsed(!mini.classList.contains('is-collapsed')),'radio-mini-collapse');collapse.setAttribute('aria-label','کوچک کردن پخش‌کنندهٔ رادیو');collapse.setAttribute('aria-expanded','true');collapse.title='کوچک کردن پخش‌کنندهٔ رادیو';
 const close=button('×',()=>{pause();mini.hidden=true;},'radio-mini-close');close.setAttribute('aria-label','توقف و بستن پخش رادیو');
 seek=input('range');seek.min=0;seek.max=100;seek.step=.1;seek.value=0;seek.setAttribute('aria-label','جابه‌جایی در فایل صوتی');
 clock=make('span','','radio-clock');const timeline=make('div','','radio-mini-timeline');timeline.append(seek,clock);
 mini.append(info,prev,toggle,next,collapse,close,timeline);document.body.append(mini);
 try{setPlayerCollapsed(localStorage.getItem('hamsafar-radio-player-collapsed')==='true',false);}catch{}
 autoNotice=make('section','','radio-auto-notice');autoNotice.hidden=true;autoNotice.setAttribute('role','status');document.body.append(autoNotice);
 document.dispatchEvent(new Event('hamsafar-radio-player-ready'));
 seek.addEventListener('change',()=>{if(Number.isFinite(audio.duration)&&audio.duration>0){audio.currentTime=audio.duration*Number(seek.value)/100;remember(true);}});
 audio.addEventListener('timeupdate',()=>{sync();remember();});
 audio.addEventListener('loadedmetadata',()=>{if(current&&positions[current.id]>0&&Number.isFinite(audio.duration)&&positions[current.id]<audio.duration-2)audio.currentTime=positions[current.id];sync();});
 audio.addEventListener('play',()=>{if(current&&!priming){mini.hidden=false;sync();}});audio.addEventListener('pause',()=>{if(!priming){sync();remember(true);}});
 audio.addEventListener('waiting',()=>{stateNode.textContent='در حال دریافت صدا…';});
 audio.addEventListener('playing',sync);
 audio.addEventListener('error',()=>{if(priming)return;resumeAfterSpeech=false;stateNode.textContent='پخش ممکن نشد؛ اتصال یا قالب فایل را بررسی کن.';tell('این صدا پخش نشد. برای پخش زنده، لینک مستقیم و اینترنت را بررسی کن؛ برای فایل گوشی، قالب صوتی دیگری را امتحان کن.');sync(false);if(automaticPlayback&&!automaticStarting&&automaticFallbacks.length)void playAutomaticQueues(automaticFallbacks,playScope,autoRevision);});
 audio.addEventListener('ended',()=>{if(priming)return;if(current){positions[current.id]=0;remember(true);}if(queueIndex+1<queue.length)void playAt(queueIndex+1,{automatic:automaticPlayback}).catch(e=>tell(e.message));else if(automaticPlayback&&automaticFallbacks.length)void playAutomaticQueues(automaticFallbacks,playScope,autoRevision);else if(automaticPlayback&&automaticRepeat&&queue.length&&queue.every(item=>item.local))void playAt(0,{automatic:true}).catch(e=>tell(e.message));else{resumeAfterSpeech=false;sync();}});
 try{
  if(navigator.mediaSession){for(const [name,fn] of Object.entries({play:()=>togglePlayback(true),pause:()=>pause(),previoustrack:()=>move(-1),nexttrack:()=>move(1),seekbackward:()=>{if(!current?.live)audio.currentTime=Math.max(0,audio.currentTime-15);},seekforward:()=>{if(!current?.live&&Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,audio.currentTime+15);}}))navigator.mediaSession.setActionHandler(name,fn);}
 }catch{}
 void library.playback().then(value=>{positions=value?.positions??{};}).catch(()=>{});
 const host=document.getElementById('radio-page');if(host)host.append(shell);
 render();void loadLibrary();
}
function setPlayerCollapsed(collapsed,persist=true){
 mini.classList.toggle('is-collapsed',collapsed);const control=mini.querySelector('.radio-mini-collapse');
 const title=collapsed?'باز کردن پخش‌کنندهٔ رادیو':'کوچک کردن پخش‌کنندهٔ رادیو';control.textContent=collapsed?'⌃':'⌄';control.title=title;control.setAttribute('aria-label',title);control.setAttribute('aria-expanded',String(!collapsed));
 if(persist)try{localStorage.setItem('hamsafar-radio-player-collapsed',String(collapsed));}catch{}
}
function sync(updateState=true){
 if(!current)return;
 titleNode.textContent=current.title;toggle.textContent=audio.paused?'پخش':'توقف';toggle.setAttribute('aria-label',(audio.paused?'پخش ':'توقف ')+current.title);
 if(updateState)stateNode.textContent=(suppressed.size?'معرفی و راهنمای صوتی در حال پخش است':audio.paused?'پخش متوقف است':'در حال پخش')+(playScope?' · ویژهٔ این مرحلهٔ حرکت':'')+(current.live?' · زنده':'');
 seek.disabled=current.live||!Number.isFinite(audio.duration);seek.value=seek.disabled?0:audio.currentTime/audio.duration*100;
 clock.textContent=current.live?'پخش زنده':radioTime(audio.currentTime)+' / '+radioTime(audio.duration);
 try{if(navigator.mediaSession)navigator.mediaSession.playbackState=audio.paused?'paused':'playing';}catch{}
}
function remember(force=false){
 if(!current||!force&&Date.now()-savedAt<5000)return;savedAt=Date.now();
 if(!current.live&&!audio.ended&&Number.isFinite(audio.currentTime))positions[current.id]=audio.currentTime;
 void library.savePlayback({positions}).catch(()=>{});
}
function pause(manual=true){if(manual)cancelAutomatic();playSession++;resumeAfterSpeech=false;if(audio)audio.pause();}
async function togglePlayback(force=false){
 if(!current){openRadio();return;}
 if(!audio.paused&&!force){pause();return;}
 cancelAutomatic();
 if(playScope&&currentStep&&stageStopsRadio(playScope,currentStep)){tell('این مرحلهٔ حرکت تمام شده؛ رادیو را از مرحلهٔ فعلی فعال کن.');return;}
 if(suppressed.size){tell('پس از پایان راهنمای صوتی می‌توانی پخش را ادامه بدهی.');return;}
 if(audio.ended)audio.currentTime=0;
 await audio.play().catch(()=>{throw Error('برای شروع صدا یک‌بار دیگر «پخش» را بزن.');});
}
async function playAt(index,{automatic=false}={}){
 if(index<0||index>=queue.length)return;
 ensure();priming=false;remember(true);const token=++loadToken;playSession++;resumeAfterSpeech=false;audio.pause();
 const item=queue[index];current=item;queueIndex=index;audio.removeAttribute('src');audio.load();
 if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}
 let src=item.url;
 if(item.local){const blob=await library.file(item.id);if(token!==loadToken)return;if(!blob)throw Error('این فایل در کتابخانه پیدا نشد؛ دوباره از گوشی اضافه‌اش کن.');src=URL.createObjectURL(blob);objectURL=src;}
 if(token!==loadToken)return;
 if(playScope?.memoryKey){const saved=readRadioChoice(playScope.memoryKey);if(saved){try{saveRadioChoice(playScope.memoryKey,{...saved,resumeId:item.id});}catch{}}}
 audio.src=src;mini.hidden=false;sync();
 try{if(navigator.mediaSession&&globalThis.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:item.title,artist:item.local?'رادیو من':'رادیو همسفر',album:playScope?.title??'رادیو همراه'});}catch{}
 if(suppressed.size){if(automatic){resumeAfterSpeech=true;speechSession=playSession;tell('رادیو بعد از پایان راهنمای صوتی شروع می‌شود.');}else tell('فایل انتخاب شد؛ بعد از راهنمای صوتی روی پخش بزن.');return;}
 let timeout;
 try{await Promise.race([audio.play(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('دریافت صدا طول کشید.')),15000);})]);}
 catch(error){if(token!==loadToken)return;audio.pause();if(error.name==='NotAllowedError'){const blocked=Error('برای شروع رادیو، یک‌بار دکمهٔ «پخش» پایین صفحه را بزن.');blocked.code='autoplay_blocked';throw blocked;}throw error;}
 finally{clearTimeout(timeout);}
 if(token!==loadToken)return;
 tell('در حال پخش «'+item.title+'»'+(playScope?'؛ در پایان این مرحلهٔ حرکت متوقف می‌شود.':'.'));
}
async function choose(items,index=0,choice=null){
 if(!items.length){tell('ابتدا یک فایل یا برنامه انتخاب کن.');return;}
 cancelAutomatic();
 if(selectionScope?.memoryKey&&choice){saveRadioChoice(selectionScope.memoryKey,choice);refreshRouteButtons();view='saved';render();}
 queue=items;playScope=selectionScope;await playAt(index);
}
async function resolveRouteChoice(saved){
 let items=[];
 if(['playlist','track','auto'].includes(saved.type)){
  await loadLibrary();
  let ids=saved.type==='playlist'?playlists.find(p=>p.id===saved.playlistId)?.ids:saved.type==='track'?[saved.trackId]:saved.ids;
  if(!ids)throw Error('این بسته در کتابخانه نیست؛ دوباره بساز یا «تغییر رادیو» را بزن.');
  items=ids.map(id=>tracks.find(t=>t.id===id)).filter(Boolean).map(t=>({...t,local:true}));
  if(!items.length)throw Error('فایل‌های این انتخاب در کتابخانه نیستند؛ دوباره از گوشی اضافه کن یا رادیو را تغییر بده.');
 }else{
  await loadCatalog();
  if(!catalog)throw Error('دریافت رادیو همسفر ممکن نشد؛ انتخابت محفوظ است. دوباره تلاش کن.');
  if(saved.type==='live'){
   if(!catalog.station.enabled||!catalog.station.streamURL)throw Error('پخش زنده فعلاً در دسترس نیست؛ انتخابت برای این مسیر محفوظ است.');
   items=[{id:'hamsafar-live',title:catalog.station.title,url:catalog.station.streamURL,live:true}];
  }else{const episode=catalog.episodes.find(e=>e.id===saved.episodeId);if(!episode)throw Error('این برنامه فعلاً در آرشیو موجود نیست؛ انتخابت محفوظ است.');items=[{...episode,id:'archive:'+episode.id}];}
 }
 return {items,index:Math.max(0,items.findIndex(item=>item.id===saved.resumeId))};
}
async function resumeRouteChoice(){const scope=selectionScope,saved=readRadioChoice(scope?.memoryKey);if(!saved)throw Error('برای این مسیر هنوز رادیویی انتخاب نشده است.');const result=await resolveRouteChoice(saved);if(selectionScope===scope)await choose(result.items,result.index);}
async function move(direction){cancelAutomatic();if(!current)return;if(direction<0&&!current.live&&audio.currentTime>3){audio.currentTime=0;return;}await playAt(queueIndex+direction);}
function interrupt(key,active){
 if(!audio){if(active)suppressed.add(key);else suppressed.delete(key);return;}
 if(active){if(suppressed.has(key))return;if(!suppressed.size){resumeAfterSpeech=!audio.paused;speechSession=playSession;}suppressed.add(key);audio.pause();}
 else {suppressed.delete(key);if(!suppressed.size&&resumeAfterSpeech){resumeAfterSpeech=false;if(speechSession===playSession&&(!playScope||!currentStep||!stageStopsRadio(playScope,currentStep)))void audio.play().catch(()=>tell('برای ادامهٔ رادیو روی پخش بزن.'));}}
 sync();
}
async function loadLibrary(){
 try{[tracks,playlists]=await Promise.all([library.tracks(),library.playlists()]);tracks.sort((a,b)=>b.created-a.created);loaded=true;refreshRouteButtons();if(view==='mine'||view==='saved')render();}
 catch(error){loaded=true;if(view==='mine'){render();tell(error.message);}}
}
async function loadCatalog(){
 if(catalogTask)return catalogTask;
 catalogTask=(async()=>{
 try{const response=await fetch('/api/radio',{signal:AbortSignal.timeout(12000)});const data=await response.json();if(!response.ok)throw Error(data.error||'دریافت رادیو ممکن نشد.');catalog=data;if(view==='hamsafar')render();}
 catch{if(view==='hamsafar')tell('اتصال به رادیو همسفر برقرار نشد. فایل‌های رادیو من همچنان در دسترس‌اند.');}
 finally{catalogTask=null;}
 })();return catalogTask;
}
function primeRadio(){
 ensure();if(current)return;
 // Unlock this media element synchronously in the user's «بزن بریم» gesture.
 const bytes=new Uint8Array(844),view=new DataView(bytes.buffer),write=(at,s)=>[...s].forEach((c,i)=>bytes[at+i]=c.charCodeAt(0));
 write(0,'RIFF');view.setUint32(4,836,true);write(8,'WAVEfmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,8000,true);view.setUint32(28,8000,true);view.setUint16(32,1,true);view.setUint16(34,8,true);write(36,'data');view.setUint32(40,800,true);bytes.fill(128,44);
 const url=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})),token=loadToken;priming=true;audio.src=url;
 audio.play().then(()=>{if(token===loadToken&&priming){audio.pause();priming=false;}}).catch(()=>{if(token===loadToken)priming=false;}).finally(()=>URL.revokeObjectURL(url));
}
const autoScopeValid=(scope,revision)=>autoActive&&revision===autoRevision&&currentStep?.travel&&currentStep.key===scope?.key;
function showAutoNotice(scope,text){
 if(!autoNotice)return;autoNotice.replaceChildren(make('p',text));
 autoNotice.append(button('انتخاب رادیو و افزودن فایل',()=>{openRadio({stage:scope});view='mine';tab='auto';render();}));
 autoNotice.hidden=false;
}
async function playAutomaticQueues(candidates,scope,revision,index=0){
 const remaining=[...candidates];
 while(remaining.length&&autoScopeValid(scope,revision)){
  const items=remaining.shift();if(!items.length)continue;
  automaticStarting=true;automaticPlayback=true;automaticFallbacks=remaining;queue=items;playScope=scope;
  try{await playAt(Math.min(index,items.length-1),{automatic:true});return;}
  catch(error){
   if(!autoScopeValid(scope,revision))return;
   if(error.code==='autoplay_blocked'){stateNode.textContent=error.message;tell(error.message);return;}
  }finally{automaticStarting=false;}
  index=0;
 }
 if(autoScopeValid(scope,revision)){
  automaticPlayback=false;automaticFallbacks=[];pause(false);if(mini)mini.hidden=true;
  showAutoNotice(scope,'رادیو همسفر یا فایل قابل‌پخش در دسترس نیست. برای رادیو من، موسیقی یا پادکست از گوشی اضافه کن.');
 }
}
async function startAutomaticRadio(scope,revision){
 if(!autoScopeValid(scope,revision)||current&&!audio.paused)return;
 const saved=readRadioChoice(scope.memoryKey);
 try{
  if(saved){
   automaticRepeat=['auto','playlist'].includes(saved.type);
   const result=await resolveRouteChoice(saved);if(!autoScopeValid(scope,revision))return;
   await playAutomaticQueues([result.items],scope,revision,result.index);
  }else{
   automaticRepeat=true;
   await Promise.all([loadLibrary(),loadCatalog()]);if(!autoScopeValid(scope,revision))return;
   await playAutomaticQueues(defaultRadioQueues(catalog,tracks),scope,revision);
  }
 }catch(error){if(autoScopeValid(scope,revision))showAutoNotice(scope,error.message+' انتخاب قبلی محفوظ است.');}
}
function render(){
 if(!shell)return;
 shell.replaceChildren();
 const top=make('div','','radio-heading');top.append(make('div','رادیو همراه','radio-eyebrow'),make('h2',view==='saved'?'رادیوی این مسیر':view==='home'?'صدای دلخواهت، همراه مسیر':view==='mine'?'رادیو من':'رادیو همسفر'));
 if(view!=='home'&&view!=='saved')top.append(button('همهٔ رادیوها',()=>{view='home';editing=null;render();},'radio-back'));
 top.append(make('p',selectionScope?'برای «'+selectionScope.title+'» انتخاب کن؛ پخش با پایان این مرحله متوقف می‌شود.':'از برنامه‌های همسفر تا موسیقی‌ها و پادکست‌های خودت.'));shell.append(top,statusNode);
 if(view==='saved'){
  const saved=readRadioChoice(selectionScope?.memoryKey);if(!saved){view='home';render();return;}
  const box=make('article','','radio-track radio-route-saved');const info=make('div');
  info.append(make('span','انتخاب ذخیره‌شدهٔ این مسیر','radio-tag'),make('h3',choiceName(saved)),make('p',(['live','archive'].includes(saved.type)?'رادیو همسفر':'رادیو من')+' · '+({live:'پخش آنلاین',archive:'برنامهٔ آرشیوی',playlist:'بستهٔ آماده',auto:'پخش خودکار',track:'ترک خاص'}[saved.type])));
  const actions=make('div','','radio-track-actions');actions.append(button('پخش انتخاب ذخیره‌شده',resumeRouteChoice,'radio-play'),button('تغییر رادیو',()=>{view='home';render();}));box.append(info,actions);shell.append(box,make('p','این انتخاب برای همین مسیر در این دستگاه می‌ماند تا خودت تغییرش بدهی.','radio-footnote'));return;
 }
 if(view==='home'){
  const choices=make('div','','radio-choices');choices.append(card('رادیو همسفر','پخش آنلاین و برنامه‌های آرشیوی',()=>{view='hamsafar';tab='live';render();if(!catalog)void loadCatalog();}),card('رادیو من','موسیقی و پادکست‌های گوشی، با انتخاب خودت',()=>{view='mine';tab='playlists';render();}));shell.append(choices);
  shell.append(make('p','با «بزن بریم»، رادیوی بخش حرکت پس از ۵ ثانیه شروع می‌شود؛ روشن‌بودن GPS شرط پخش نیست. اگر انتخابی نداشته باشی، اول رادیو همسفر و سپس فایل‌های رادیو من پخش می‌شوند.','radio-footnote'));return;
 }
 if(view==='hamsafar'){
  shell.append(tabs([['live','پخش آنلاین'],['archive','برنامه‌های آرشیوی']]));
  if(!catalog){shell.append(empty('دریافت برنامه‌های رادیو','برای پخش آنلاین و آرشیو به اینترنت وصل باش.'),button('دریافت برنامه‌ها',loadCatalog));return;}
  if(tab==='live'){
   const live=make('article','','radio-live');const badge=make('span','پخش آنلاین','radio-live-label');const art=make('div','','radio-live-icon');art.innerHTML=icon;
   live.append(badge,art,make('h3',catalog.station.title||'رادیو همسفر'));
   if(catalog.station.enabled&&catalog.station.streamURL)live.append(make('p','صدای زندهٔ همسفر را همین‌جا بشنو.'),button('شروع پخش آنلاین',()=>choose([{id:'hamsafar-live',title:catalog.station.title,url:catalog.station.streamURL,live:true}],0,{type:'live',name:catalog.station.title}),'radio-primary'));
   else live.append(make('p','پخش زنده هنوز راه‌اندازی نشده است. پس از انتشار، از همین‌جا می‌توانی گوش بدهی.'));
   shell.append(live);
  }else{
   shell.append(heading('آرشیو رادیو همسفر','یک برنامه را انتخاب کن و از محل قبلی ادامه بده.'));
   if(!catalog.episodes.length)shell.append(empty('آرشیو در انتظار اولین برنامه','برنامه‌های منتشرشدهٔ همسفر در این بخش قرار می‌گیرند.'));
   for(const episode of catalog.episodes){const row=make('article','','radio-track');const info=make('div');info.append(make('span',episode.kind==='music'?'موسیقی':'پادکست','radio-tag'),make('h4',episode.title),make('p',episode.description));row.append(info,button('پخش برنامه',()=>choose([{...episode,id:'archive:'+episode.id}],0,{type:'archive',episodeId:episode.id,name:episode.title}),'radio-play'));shell.append(row);}
  }
  shell.append(button('تازه‌سازی برنامه‌ها',loadCatalog,'radio-back'));return;
 }
 shell.append(tabs([['playlists','بسته‌های من'],['auto','پخش خودکار'],['track','ترک خاص']]));
 const add=make('div','','radio-import');
 const kind=select([['music','موسیقی'],['podcast','پادکست']],'music');kind.setAttribute('aria-label','نوع فایل‌های گوشی');
 // Some Android document providers mislabel audio as application/octet-stream.
 // Browse all user-accessible documents, then validate the selected files during import.
 const picker=input('file');picker.accept='*/*';picker.multiple=true;picker.setAttribute('aria-label','انتخاب موسیقی و پادکست از همهٔ فایل‌های گوشی');
 const addButton=label('＋ انتخاب از فایل‌های گوشی',picker);addButton.className='radio-file-picker';
 picker.addEventListener('change',async()=>{
  picker.disabled=true;addButton.setAttribute('aria-busy','true');let count=0,duplicate=0;const failures=[];
  try{
   for(const file of picker.files??[]){try{const result=await library.add(file,kind.value);result.added?count++:duplicate++;}catch(error){failures.push(file.name+': '+error.message);}}
   await loadLibrary();tell(nf.format(count)+' فایل اضافه شد.'+(duplicate?' '+nf.format(duplicate)+' فایل از قبل در کتابخانه بود.':'')+(failures.length?' '+nf.format(failures.length)+' فایل اضافه نشد. '+failures.slice(0,2).join('؛ ')+(failures.length>2?'؛ …':''):''));
  }finally{picker.disabled=false;picker.value='';addButton.removeAttribute('aria-busy');}
 });
 add.append(label('نوع فایل',kind),addButton);shell.append(add,make('p','در انتخابگر گوشی «فایل‌ها / Files» یا «مرور / Browse» را بزن؛ سپس از منوی آن، حافظهٔ داخلی، Downloads یا کارت حافظه را انتخاب کن. اگر گالری باز شد، از منوی آن «مرور» یا «باز کردن از» را بزن. می‌توانی چند فایل انتخاب کنی؛ فقط موسیقی و پادکست وارد کتابخانه می‌شوند.','radio-footnote'),make('p','فایل‌های انتخاب‌شده در همین مرورگر و دستگاه نگهداری می‌شوند. با پاک‌کردن داده‌های مرورگر، دوباره باید آن‌ها را انتخاب کنی.','radio-footnote'));
 if(!loaded){shell.append(empty('کتابخانه در حال بازشدن است','چند لحظه منتظر بمان.'));return;}
 if(!tracks.length){shell.append(empty('کتابخانه‌ات را همراهت بیاور','موسیقی‌ها یا پادکست‌ها را از گوشی انتخاب کن؛ سپس بسته بساز یا یک ترک پخش کن.'));return;}
 if(tab==='playlists')renderPlaylists();else if(tab==='auto')renderAuto();else renderTracks();
}
function renderAuto(){
 shell.append(heading('انتخاب کن، پشت سر هم بشنو','فایل‌ها تا پایان فهرست یا پایان مرحلهٔ حرکت ادامه پیدا می‌کنند.'));
 const controls=make('div','','radio-auto');const kind=select([['all','موسیقی و پادکست'],['music','فقط موسیقی'],['podcast','فقط پادکست']],'all');
 const order=select([['ordered','به ترتیب فهرست'],['shuffle','تصادفی']],'ordered');
 controls.append(label('چه چیزی پخش شود؟',kind),label('ترتیب پخش',order),button('شروع پخش خودکار',()=>{const ids=radioQueue(tracks,{kind:kind.value,shuffle:order.value==='shuffle'});return choose(ids.map(id=>({...tracks.find(t=>t.id===id),local:true})),0,{type:'auto',name:'پخش خودکار · '+kind.selectedOptions[0].text+' · '+order.selectedOptions[0].text,kind:kind.value,shuffle:order.value==='shuffle',ids});},'radio-primary'));shell.append(controls);
}
function renderTracks(){
 shell.append(heading('یک ترک خاص','از بین فایل‌ها جست‌وجو کن و همان ترک را پخش کن.'));
 const search=input('search');search.placeholder='نام موسیقی یا پادکست';search.setAttribute('aria-label','جست‌وجوی ترک');const list=make('div','','radio-track-list');shell.append(search,list);
 const draw=()=>{list.replaceChildren();const selected=tracks.filter(t=>t.title.toLocaleLowerCase('fa').includes(search.value.trim().toLocaleLowerCase('fa')));if(!selected.length)list.append(empty('ترکی پیدا نشد','نام دیگری جست‌وجو کن.'));for(const track of selected){
  const row=make('article','','radio-track');const info=make('div');info.append(make('span',(track.kind==='podcast'?'پادکست':'موسیقی')+' · '+nf.format(track.size/1048576)+' مگابایت','radio-tag'),make('h4',track.title));
  const controls=make('div','','radio-track-actions');controls.append(button('پخش',()=>choose([{...track,local:true}],0,{type:'track',trackId:track.id,name:track.title}),'radio-play'));
  const details=make('details');details.append(make('summary','مدیریت ترک'));const form=make('form');const name=input('text',track.title);name.required=true;name.maxLength=150;const kind=select([['music','موسیقی'],['podcast','پادکست']],track.kind);const save=make('button','ذخیره');save.type='submit';
  form.append(label('نام ترک',name),label('نوع',kind),save,button('حذف از فهرست رادیو',async()=>{await library.removeTrack(track.id);if(current?.id===track.id){pause();loadToken++;current=null;mini.hidden=true;audio.removeAttribute('src');audio.load();}queue=queue.filter(item=>item.id!==track.id);queueIndex=current?queue.findIndex(item=>item.id===current.id):-1;await loadLibrary();tell('ترک از کتابخانهٔ رادیو حذف شد؛ فایل اصلی گوشی باقی است.');},'radio-remove'));
  form.addEventListener('submit',async e=>{e.preventDefault();save.disabled=true;try{await library.updateTrack({...track,title:name.value.trim(),kind:kind.value});await loadLibrary();tell('ترک به‌روز شد.');}catch(error){tell(error.message);save.disabled=false;}});
  details.append(form);row.append(info,controls,details);list.append(row);
 }};search.addEventListener('input',draw);draw();
}
function renderPlaylists(){
 if(editing){renderPlaylistEditor();return;}
 shell.append(heading('بسته‌های آمادهٔ خودت','موسیقی و پادکست‌ها را با ترتیب دلخواه در یک بسته قرار بده.'),button('＋ ساخت بستهٔ جدید',()=>{editing={id:crypto.randomUUID(),name:'',ids:[]};render();},'radio-primary'));
 if(!playlists.length)shell.append(empty('اولین بسته‌ات را بساز','مثلاً موسیقی جاده، پادکست‌های سفر یا ترکیبی از هر دو.'));
 for(const p of playlists){const cleaned=cleanRadioPlaylist(p,tracks),row=make('article','','radio-track radio-playlist');row.dataset.radioPlaylist=p.id;const info=make('div');const title=make('h4',p.name);title.tabIndex=-1;info.append(title,make('span',nf.format(cleaned.ids.length)+' ترک','radio-tag'));
  const preview=cleaned.ids.slice(0,3).map(id=>tracks.find(t=>t.id===id)?.title).filter(Boolean);if(preview.length)info.append(make('p',preview.join(' · ')+(cleaned.ids.length>3?' · …':'')));
  const controls=make('div','','radio-track-actions');const play=button('پخش بسته',()=>choose(cleaned.ids.map(id=>({...tracks.find(t=>t.id===id),local:true})),0,{type:'playlist',playlistId:p.id,name:p.name}),'radio-play');play.disabled=!cleaned.ids.length;
  const edit=button('ویرایش بسته',()=>{editing=structuredClone(cleaned);render();shell.querySelector('.radio-playlist-form input[type=text]')?.focus({preventScroll:true});shell.querySelector('.radio-playlist-form')?.scrollIntoView({block:'center'});});edit.setAttribute('aria-label','ویرایش بستهٔ '+p.name);
  controls.append(play,edit,button('حذف بسته',async()=>{await library.removePlaylist(p.id);await loadLibrary();tell('بسته حذف شد؛ ترک‌ها در کتابخانه باقی‌اند.');},'radio-remove'));row.append(info,controls);shell.append(row);
 }
}
function renderPlaylistEditor(){
 const existing=playlists.some(p=>p.id===editing.id);
 const form=make('form','','radio-playlist-form');const name=input('text',editing.name);name.required=true;name.maxLength=80;name.placeholder='مثلاً موسیقی جاده';name.addEventListener('input',()=>{editing.name=name.value;});form.append(heading(existing?'ویرایش بستهٔ «'+editing.name+'»':'بستهٔ جدید'),label('نام بسته',name),make('p','نام، ترک‌ها و ترتیب پخش بسته را می‌توانی تغییر بدهی.'));
 const choices=make('div','','radio-playlist-choices'),ordered=make('ol','','radio-playlist-order');
 const drawOrder=()=>{ordered.replaceChildren();for(const [i,id] of editing.ids.entries()){const track=tracks.find(t=>t.id===id);if(!track)continue;const row=make('li');row.append(make('span',track.title));const up=button('بالا',()=>{[editing.ids[i-1],editing.ids[i]]=[editing.ids[i],editing.ids[i-1]];drawOrder();}),down=button('پایین',()=>{[editing.ids[i+1],editing.ids[i]]=[editing.ids[i],editing.ids[i+1]];drawOrder();});up.disabled=i===0;down.disabled=i===editing.ids.length-1;up.setAttribute('aria-label','بالا بردن '+track.title);down.setAttribute('aria-label','پایین بردن '+track.title);row.append(up,down);ordered.append(row);}};
 for(const t of tracks){const check=input('checkbox');check.checked=editing.ids.includes(t.id);check.addEventListener('change',()=>{editing.ids=check.checked?[...editing.ids,t.id]:editing.ids.filter(id=>id!==t.id);drawOrder();});const l=make('label','','radio-track-check');l.append(check,make('span',t.title));choices.append(l);}
 const save=make('button',existing?'ذخیرهٔ تغییرات بسته':'ذخیرهٔ بسته','radio-primary');save.type='submit';form.append(choices,heading('ترتیب پخش'),ordered,save,button('انصراف',()=>{editing=null;render();}));
 form.addEventListener('submit',async e=>{e.preventDefault();save.disabled=true;try{const value=cleanRadioPlaylist({...editing,name:name.value},tracks);if(!value.name||!value.ids.length)throw Error('نام بسته و دست‌کم یک ترک را انتخاب کن.');await library.savePlaylist(value);editing=null;await loadLibrary();tell('بستهٔ «'+value.name+'» ذخیره شد؛ برای تغییر نام، ترک‌ها یا ترتیب پخش، «ویرایش بسته» را بزن.');const card=[...shell.querySelectorAll('[data-radio-playlist]')].find(row=>row.dataset.radioPlaylist===value.id);card?.scrollIntoView({block:'center'});card?.querySelector('h4')?.focus({preventScroll:true});}catch(error){tell(error.message);save.disabled=false;}});drawOrder();shell.append(form);
}
export function openRadio({stage=null}={}){
 ensure();lastFocus=document.activeElement;selectionScope=stage;view=readRadioChoice(stage?.memoryKey)?'saved':'home';tab='';editing=null;tell('');
 if(!document.getElementById('radio-page')){
  if(!dialog){dialog=make('dialog','','radio-dialog');dialog.setAttribute('aria-label','رادیو همراه');const close=button('×',()=>dialog.close(),'radio-dialog-close');close.setAttribute('aria-label','بستن انتخاب رادیو');dialog.append(close,shell);dialog.addEventListener('close',()=>lastFocus?.focus({preventScroll:true}));document.body.append(dialog);}
  if(!dialog.open)dialog.showModal();
 }
 render();
}
document.addEventListener('click',event=>{const b=event.target.closest('[data-radio-stage]');if(b){const stage={key:b.dataset.radioStage,title:b.dataset.radioTitle,memoryKey:b.dataset.radioMemory};openRadio({stage});}});
document.addEventListener('hamsafar-open-radio',()=>openRadio({stage:currentStep?.travel?currentStep:null}));
document.addEventListener('hamsafar-guidance-step',event=>{
 const step=event.detail;if(currentStep?.key!==step.key||currentStep?.travel!==step.travel){autoRevision++;automaticPlayback=false;automaticFallbacks=[];if(autoNotice)autoNotice.hidden=true;}
 currentStep=step;startTimer.stage(step);queueMicrotask(refreshRouteButtons);
 if(playScope&&stageStopsRadio(playScope,currentStep)){loadToken++;pause(false);tell('مرحلهٔ حرکت تمام شد؛ رادیو متوقف و محل ادامه نگه داشته شد.');}
});
document.addEventListener('hamsafar-guidance-start',()=>{autoActive=true;autoRevision++;startTimer.start(currentStep);primeRadio();setPlayerCollapsed(true,false);void loadLibrary();void loadCatalog();});
for(const name of ['hamsafar-guidance-stop','hamsafar-plan-cleared','hamsafar-plan-ready'])document.addEventListener(name,()=>{autoActive=false;autoRevision++;startTimer.stop();automaticPlayback=false;automaticFallbacks=[];currentStep=null;refreshRouteButtons();if(autoNotice)autoNotice.hidden=true;if(playScope||priming){loadToken++;priming=false;pause(false);playScope=null;}});
window.addEventListener('storage',event=>{if(event.key?.startsWith('hamsafar-radio-route-v1:')){refreshRouteButtons();if(view==='saved')render();}});
document.addEventListener('hamsafar-narration-audio',e=>interrupt('city',e.detail.active));
document.addEventListener('hamsafar-guidance-audio',e=>interrupt('guidance',e.detail.active));
document.addEventListener('hamsafar-assistant-audio',e=>interrupt('assistant',e.detail.active));
window.addEventListener('pagehide',()=>{autoActive=false;autoRevision++;startTimer.stop();loadToken++;if(audio){remember(true);audio.pause();}if(objectURL)URL.revokeObjectURL(objectURL);});
if(document.getElementById('radio-page'))ensure();
refreshRouteButtons();
