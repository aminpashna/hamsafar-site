import {CityArrivalNarrator,CityNarrationQueue,narrationKey,routeCities} from './narration-core.mjs';
import {androidDevice} from './android-runtime.mjs';

const views=new Set(),blobs=new Map();
const cacheName='hamsafar-city-narration-v1';
const metadataKey=city=>'hamsafar-narration:'+narrationKey(city);
let player,playing=false,playToken=0,releaseMusic=()=>{},planVersion=0,planIdentity='',liveCity=null;
let liveView;
const make=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el;};
const queue=new CityNarrationQueue(loadCity,refreshViews);

async function savedAudio(record){
 if(!record?.audio?.match(/^\/api\/city-narration\/audio\/[a-f0-9]{64}\.mp3$/))return null;
 if(blobs.has(record.audio))return blobs.get(record.audio);
 try{
  const cached=await (await caches.open(cacheName)).match(record.audio);
  if(cached){const blob=await cached.blob();blobs.set(record.audio,blob);return blob;}
 }catch{}
 return null;
}
async function cacheAudio(record){
 if(await savedAudio(record))return;
 const response=await fetch(record.audio,{signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('دریافت فایل صوتی ممکن نشد؛ دوباره تلاش کن.');
 const blob=await response.clone().blob();blobs.set(record.audio,blob);
 try{await (await caches.open(cacheName)).put(record.audio,response);}catch{}
}
async function loadCity(city){
 let stored;
 try{stored=JSON.parse(localStorage.getItem(metadataKey(city)));}catch{}
 if(stored?.state==='ready'&&await savedAudio(stored))return stored;
 for(let attempt=0;attempt<35;attempt++){
  const response=await fetch('/api/city-narration',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({city}),signal:AbortSignal.timeout(110000)});
  const record=await response.json();
  if(!response.ok){const error=Error(record.error??'معرفی صوتی موقتاً در دسترس نیست.');error.record=record;throw error;}
  if(record.state==='ready'){
   await cacheAudio(record);
   try{localStorage.setItem(metadataKey(city),JSON.stringify(record));}catch{}
   return record;
  }
  if(record.state!=='preparing')break;
  await new Promise(resolve=>setTimeout(resolve,3500));
 }
 throw Error('آماده‌سازی طول کشید؛ دوباره تلاش کن.');
}
function audioPlayer(){
 if(!player){
  player=make('audio');player.preload='auto';player.controls=true;player.dataset.cityNarration='true';
  player.setAttribute('aria-label','پخش روایت شهر');
  for(const event of ['ended','pause','error'])player.addEventListener(event,()=>{
   playing=false;releaseMusic();refreshViews();
   const status=document.querySelector('#go-city-narration .live-narration-notice');
   if(status)status.textContent=event==='ended'?'معرفی شهر تمام شد.':event==='error'?'پخش صدا ممکن نشد؛ دکمهٔ پخش دوباره در دسترس است.':'پخش متوقف شد.';
  });
  player.addEventListener('play',()=>{playing=true;releaseMusic=duckMusic();});
 }
 return player;
}
function duckMusic(){
 releaseMusic();
 const media=[...document.querySelectorAll('audio,video')].filter(item=>item!==player&&!item.paused);
 const values=media.map(item=>[item,item.volume]);
 for(const [item,volume] of values)item.volume=volume*.2;
 document.dispatchEvent(new CustomEvent('hamsafar-narration-audio',{detail:{active:true}}));
 let restored=false;
 return ()=>{
  if(restored)return;restored=true;
  for(const [item,volume] of values)item.volume=volume;
  document.dispatchEvent(new CustomEvent('hamsafar-narration-audio',{detail:{active:false}}));
 };
}
export function unlockNarration(){
 const audio=audioPlayer();
 if(playing)return;
 // This runs synchronously inside the «بزن بریم» gesture, before network/DB awaits.
 const bytes=new Uint8Array(844),view=new DataView(bytes.buffer);
 const str=(at,s)=>[...s].forEach((c,i)=>bytes[at+i]=c.charCodeAt(0));
 str(0,'RIFF');view.setUint32(4,836,true);str(8,'WAVEfmt ');view.setUint32(16,16,true);
 view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,8000,true);view.setUint32(28,8000,true);
 view.setUint16(32,1,true);view.setUint16(34,8,true);str(36,'data');view.setUint32(40,800,true);bytes.fill(128,44);
 const url=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));audio.src=url;
 delete audio.dataset.narrationCity;
 const token=++playToken;
 audio.play().then(()=>{if(token===playToken){audio.pause();playing=false;releaseMusic();}URL.revokeObjectURL(url);}).catch(()=>URL.revokeObjectURL(url));
}
export const isNarrationPlaying=()=>playing;
export function stopNarration(){++playToken;player?.pause();playing=false;releaseMusic();}
async function playRecord(city,record,container){
 const token=++playToken,audio=audioPlayer();
 audio.pause();
 window.speechSynthesis?.cancel();androidDevice()?.stopSpeech?.();
 // Ready records already have their Blob in memory, preserving click activation.
 const blob=blobs.get(record.audio);
 const src=blob?URL.createObjectURL(blob):record.audio;
 audio.src=src;audio.dataset.narrationCity=city;playing=true;
 container?.append(audio);
 try{await audio.play();if(token!==playToken)return;}
 catch(error){playing=false;releaseMusic();throw error;}
 finally{if(blob)audio.addEventListener('emptied',()=>URL.revokeObjectURL(src),{once:true});}
}
function refreshViews(){
 for(const view of views){
  if(!view.root.isConnected){views.delete(view);continue;}
  const record=queue.peek(view.city),state=record?.state??'waiting';
  view.button.disabled=state==='preparing'||state==='waiting';
  view.button.textContent=state==='error'?'تلاش دوباره برای معرفی '+view.city:'پخش معرفی شهر · '+view.city;
  view.status.textContent=state==='ready'?'آمادهٔ پخش · صدای تولیدشده با هوش مصنوعی':state==='error'?(record.error??'معرفی صوتی آماده نشد؛ مسیر و نقشه فعال است.'):'در حال آماده‌سازی…';
  view.root.dataset.state=state;
  if(record?.text){view.text.textContent=record.text;view.details.hidden=false;}
  view.sources.replaceChildren();
  for(const source of record?.sources??[]){
   if(source.text){view.sources.append(make('p',source.title+' · '+source.text));continue;}
   if(!/^https:\/\/(?:fa|en)\.wikipedia\.org\//.test(source.url))continue;
   const link=make('a',source.title);link.href=source.url;link.target='_blank';link.rel='noopener';view.sources.append(link);
  }
 }
}
export function cityNarrationControl(city){
 const root=make('section');root.className='city-narration';root.setAttribute('aria-label','معرفی صوتی '+city);
 const title=make('strong',city),button=make('button','پخش معرفی شهر · '+city);button.type='button';
 button.disabled=true;
 const status=make('p','در حال آماده‌سازی…');status.className='hint';status.setAttribute('role','status');
 const details=make('details');details.hidden=true;const text=make('p'),sources=make('div');sources.className='narration-sources';
 details.append(make('summary','متن روایت و منابع'),text,sources);
 root.append(title,button,status,details);
 const view={city,root,button,status,details,text,sources};views.add(view);
 button.addEventListener('click',async()=>{
  const ready=queue.peek(city);
  if(ready?.state!=='ready'){
   void queue.ensure(city).catch(()=>{});return;
  }
  try{
   await playRecord(city,ready,root);
   if(liveCity&&narrationKey(liveCity)===narrationKey(city))arrival.manualPlayed();
   status.textContent='در حال پخش معرفی '+city;
  }catch{status.textContent='برای پخش صدا دوباره دکمه را لمس کن؛ صدای رسانهٔ گوشی را بررسی کن.';}
 });
 queueMicrotask(refreshViews);
 return root;
}
export function mountDayNarrations(day){
 const section=make('div');section.className='day-narrations';
 for(const city of routeCities([day]))section.append(cityNarrationControl(city));
 return section;
}
export function setNarrationPlan(days){
 const version=++planVersion;stopNarration();arrival.stop();
 planIdentity=JSON.stringify(days.map(({day,entries})=>[day.date,day.from,day.city,entries.map(entry=>[entry.title,entry.leg])]));
 let consumed=[];
 try{const saved=JSON.parse(sessionStorage.getItem('hamsafar-auto-narrations'));if(saved?.plan===planIdentity)consumed=saved.stages??[];}catch{}
 arrival.reset(consumed);
 const cities=routeCities(days);refreshViews();
 // Two frames guarantee the full itinerary has painted before the first network request.
 requestAnimationFrame(()=>requestAnimationFrame(async()=>{
  for(const city of cities){
   if(version!==planVersion)return;
   try{await queue.ensure(city);}catch{/* Each city reports its own error; continue the route. */}
  }
 }));
}
function liveContainer(){
 let root=document.getElementById('go-city-narration');
 if(!root){root=make('div');root.id='go-city-narration';root.hidden=true;document.body.append(root);}
 return root;
}
function notice(state,city){
 const root=liveContainer();
 if(!root)return;
 if(!liveView||narrationKey(liveView.city)!==narrationKey(city)){
   const message=make('p');message.className='live-narration-notice';message.setAttribute('role','status');
   root.replaceChildren(cityNarrationControl(city),message);liveView={city};
 }
 const status=root.querySelector('.live-narration-notice');
 status.textContent=state==='manual'?'مرورگر پخش خودکار را نپذیرفت؛ برای شنیدن روایت، «پخش معرفی شهر» را لمس کن.':state==='preparing'?'به محدودهٔ ۱۰ کیلومتری '+city+' رسیدی؛ معرفی در حال آماده‌سازی است.':state==='error'?'معرفی صوتی آماده نشد؛ مسیر و نقشه فعال است.':('در حال پخش معرفی '+city);
 root.hidden=false;
}
export const arrival=new CityArrivalNarrator({
 ready:city=>queue.peek(city)?.state==='ready'?queue.peek(city):null,
 prepare:city=>queue.ensure(city),
 play:(city,record)=>{notice('playing',city);return playRecord(city,record,liveContainer().firstElementChild);},notice,
 save:stages=>{try{sessionStorage.setItem('hamsafar-auto-narrations',JSON.stringify({plan:planIdentity,stages}));}catch{}}
});
export function narrationStage(stage,city){
 if(arrival.stage===stage&&arrival.city===city)return;
 liveCity=city;arrival.setStage(stage,city);
 const root=liveContainer();
 if(root){root.replaceChildren();root.hidden=true;liveView=null;}
}
export function endLiveNarration(){liveCity=null;arrival.stop();stopNarration();const root=document.getElementById('go-city-narration');if(root)root.hidden=true;}
export async function previewCityNarration(city){
 if(!city)return;
 notice('preparing',city);
 try{const record=queue.peek(city)?.state==='ready'?queue.peek(city):await queue.ensure(city);await playRecord(city,record,liveContainer().firstElementChild);notice('playing',city);}
 catch{notice('manual',city);}
}
document.addEventListener('hamsafar-plan-cleared',()=>{++planVersion;endLiveNarration();});
window.addEventListener('pagehide',endLiveNarration);
