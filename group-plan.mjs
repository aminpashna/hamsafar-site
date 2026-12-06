import {drawInviteQR} from './invite-qr.mjs';
const live = 'https://hamsafar.mohsen31439.chatgpt.site';
const inAndroid = location.hostname==='appassets.androidplatform.net';
const online = inAndroid ? live : location.origin;
const start = document.getElementById('group-start');
const get=id=>document.getElementById('group-preview'+(id?'-'+id:''));
let generation=0, current=null, onLinked=null, sharedId=null, scope=null, pending=new Map();
const recordsKey='hamsafar-group-plans';
let records=[];
try { const saved=JSON.parse(sessionStorage.getItem(recordsKey)); if(Array.isArray(saved)) records=saved; } catch {}
function remember() { try {sessionStorage.setItem(recordsKey,JSON.stringify(records.slice(-20)));} catch {} }
if (inAndroid) {
 for (const link of document.querySelectorAll('a[href="./group-trip.html"]')) link.href=online+'/group-trip.html';
}
export function groupDraft(title,days,name='') {
 return {title,name:name.trim()||'برگزارکننده',plan:days.flatMap(({day,entries})=>entries.map(entry=>({
  title:entry.title, city:day.city, date:day.date,
  ...(entry.venueId?{venueId:entry.venueId,venueChoices:entry.venueChoices}:{}),
  ...(entry.placeCity?{placeCity:entry.placeCity}:{}),...(entry.choices?.length?{choices:entry.choices}:{}),
  kind:entry.kind??null,leg:entry.leg??null,point:entry.point??null,length:entry.length??null,breakMinutes:entry.breakMinutes??null,
  time:entry.minute==null?'':String(Math.floor(entry.minute/60)).padStart(2,'0')+':'+String(entry.minute%60).padStart(2,'0'),
  ...(entry.googlePlaceId?{googlePlaceId:entry.googlePlaceId}:{}),map:entry.googlePlaceId?'':entry.map??day.city,transport:entry.transport??null
 })))};
}
async function api(path,body) {
 const response=await fetch('/api/groups'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const data=await response.json().catch(()=>null);
 if(!response.ok || !data) throw Object.assign(Error(data?.error??'اتصال به سفر گروهی ممکن نشد. دوباره تلاش کن.'),{status:response.status});
 return data;
}
async function savedTrip(draft,sessionScope) {
 const fingerprint=JSON.stringify(sessionScope?[sessionScope,draft]:draft);
 if(pending.has(fingerprint)) return pending.get(fingerprint);
 const task=(async()=>{
  let record=records.find(item=>item.fingerprint===fingerprint);
  if(!record) {record={fingerprint,requestKey:crypto.randomUUID().replaceAll('-','')};records.push(record);remember();}
  if(record.id) {
   try {
    const trip=await api('/'+record.id);
    if(trip.invite && !trip.closed) return trip;
   } catch(error) {
    // Retain the known plan on connection errors; never replace it with a second trip.
    if(!/در دسترس نیست/.test(error.message)) throw error;
   }
   record.id=null;
   record.requestKey=crypto.randomUUID().replaceAll('-','');
  }
  const result=await api('',{...draft,requestKey:record.requestKey});
  record.id=result.id;remember();
  return api('/'+result.id);
 })();
 pending.set(fingerprint,task);
 try {return await task;} finally {pending.delete(fingerprint);}
}
async function createInvite() {
 if(!current || inAndroid) return;
 const version=generation,draft=current;
 get('retry').hidden=true;
 get('ready').hidden=true;
 get('status').textContent='در حال ساخت لینک و QR مخصوص این سفر…';
 try {
  const trip=sharedId?await api('/'+sharedId):await savedTrip(draft,scope);
  if(version!==generation) return;
  sharedId=trip.id;
  onLinked?.(trip.id);
  const url=online+'/group-trip.html?join='+trip.invite;
  get('link').value=url;
  drawInviteQR(get('qr'),url);
  start.href=get('open').href=online+'/group-trip.html?trip='+trip.id;
  start.textContent='برنامه و همسفرهای این سفر';
  get('ready').hidden=false;
  get('status').textContent='دعوت آماده است؛ با هر همسفر همین QR یا لینک را به اشتراک بگذار.';
 } catch(error) {
  if(version!==generation) return;
  get('status').textContent=error.message;
  get('retry').hidden=false;
 }
}
export function setGroupPlan(title,days,name='',linked=null,existingId=null, sessionScope=null) {
 scope=sessionScope;
 sharedId=existingId;
 onLinked=linked;
 generation++;
 current=null;
 get('').hidden=true;
 get('ready').hidden=true;
 start.href=online+'/group-trip.html';
 start.textContent='همسفر شویم';
 if(!title || !days.length) return;
 current=groupDraft(title,days,name);
 const draft=JSON.stringify(current);
 try {sessionStorage.setItem('hamsafar-group-draft',draft);start.href=online+'/group-trip.html?create=1';}
 catch {start.href=online+'/group-trip.html#create='+encodeURIComponent(draft);}
 get('').hidden=false;
 if(inAndroid) {
  start.href=online+'/group-trip.html#create='+encodeURIComponent(draft);
  get('status').textContent='برای ساخت QR و دعوت همسفرها، «همسفر شویم» را در نسخهٔ آنلاین باز کن.';
  return;
 }
 void createInvite();
}
get('retry').addEventListener('click',()=>void createInvite());
get('copy').addEventListener('click',async()=>{
 try {await navigator.clipboard.writeText(get('link').value);get('status').textContent='لینک دعوت کپی شد.';}
 catch {get('link').select();get('status').textContent='لینک انتخاب شد؛ از منوی دستگاه کپی کن.';}
});
get('share').hidden=typeof navigator.share!=='function';
get('share').addEventListener('click',async()=>{
 try {await navigator.share({title:current?.title??'همسفر شویم',url:get('link').value});}
 catch(error) {if(error.name!=='AbortError') get('status').textContent='اشتراک‌گذاری ممکن نشد؛ لینک دعوت را کپی کن.';}
});


export async function publishPlanner(planner,enable){
 if(inAndroid||!current)return null;
 const version=generation;
 if(!sharedId&&!enable)return null;
 const id=sharedId??(await savedTrip(current,scope)).id;
 if(version!==generation)return null;
 sharedId=id;
 onLinked?.(id);
 const result=await api('/'+id,{action:'share-planner',enable,planner});
 return result.token?online+'/?viewPlan='+id+'.'+result.token:null;
}
