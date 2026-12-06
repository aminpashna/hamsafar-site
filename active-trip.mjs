import {isRadioTravel,radioStageKey} from './radio-core.mjs';
import {androidDevice} from './android-runtime.mjs';
import {locationProblem} from './location-help.mjs';
import {radioRouteKey} from './radio-preferences.mjs';
import {openGooglePlaces,setGoogleLiveContext} from './google-places.mjs';
import {arrival,unlockNarration,narrationStage,endLiveNarration,previewCityNarration,isNarrationPlaying} from './city-narration.mjs';
import {validNarrationFix} from './narration-core.mjs';
import {liveMapLink,googleNavigationLink} from './live-route.mjs';
import {legLink} from './transport.mjs';
import {setMemorySteps,selectMemoryStep} from './stage-memories.mjs';
import {cityPoint} from './map-data.mjs';
import {cityGuide,clockLabel,mapSearch,musicLink} from './travel-guide.mjs';
import {normalize} from './planner.mjs';
import {speak,listenForTravelCommand} from './travel-voice.mjs';

export function delayMinutes(value) {
 const text = normalize(value);
 if (/(یه|یک)\s*ساعت\s*و\s*نیم/.test(text)) return 90;
 const hour = text.match(/(\d+|یک|یه|دو|سه)\s*ساعت/)?.[1];
 const minute = text.match(/(\d+)\s*دقیقه/)?.[1];
 return ({یک:1,یه:1,دو:2,سه:3}[hour] ?? Number(hour ?? 0))*60+Number(minute ?? 0);
}

export function distanceFromCity({latitude,longitude,accuracy},point) {
 if(!point||![latitude,longitude,accuracy].every(Number.isFinite)||accuracy<0||accuracy>3000)return Infinity;
 const rad=value=>value*Math.PI/180;
 const [lat,lng]=point;
 const distance=Math.sin(rad(latitude-lat)/2)**2+
  Math.cos(rad(latitude))*Math.cos(rad(lat))*Math.sin(rad(longitude-lng)/2)**2;
 return 6371*2*Math.asin(Math.min(1,Math.sqrt(distance)));
}

const get = id => document.getElementById(id);
const number = new Intl.NumberFormat('fa-IR');
let steps = [];
let current = 0;
let until=0;
let dayStarts=[];
let itinerary=[];
let radioPlanId='';
let fullRoute=[];
let departure=null;
let movementStart=null;
let moving=false;
let savingMovement=false;
const timeFormat=new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'});
let delayed = 0;
let watch = null;
let locationGeneration=0;
let active = false;
let lastPosition=null;
let lastFix=null;
let route=[];
const guidance=(type,detail)=>document.dispatchEvent(new CustomEvent('hamsafar-guidance-'+type,{detail}));
let referenceKey = '';

const gpsMessage='موقعیت مکانی (GPS) گوشی را روشن کن و در پیام مرورگر اجازهٔ دسترسی بده.';
const gpsNotice=document.createElement('div');
gpsNotice.className='trip-gps-notice';
gpsNotice.hidden=true;
const gpsNoticeText=document.createElement('span');
gpsNoticeText.setAttribute('role','status');
const dismissGps=document.createElement('button');
dismissGps.type='button';
dismissGps.textContent='بستن';
dismissGps.setAttribute('aria-label','بستن پیام موقعیت مکانی');
dismissGps.addEventListener('click',()=>{gpsNotice.hidden=true;});
gpsNotice.append(gpsNoticeText,dismissGps);
const fixGps=document.createElement('button');fixGps.type='button';fixGps.hidden=true;gpsNotice.append(fixGps);
const nativeLocationState=()=>{try{return JSON.parse(androidDevice()?.locationState?.()??'null');}catch{return null;}};
function offerLocationHelp(errorCode){
 const state=nativeLocationState(),help=locationProblem(state,errorCode);gpsNoticeText.textContent=help.message;
 fixGps.hidden=typeof androidDevice()?.ensureLocation!=='function';
 fixGps.textContent=help.action==='enable'?'روشن‌کردن لوکیشن':help.action==='permission'||help.action==='precision'?'تنظیمات دسترسی':'تلاش دوباره';
 gpsNotice.hidden=false;return help.message;
}
fixGps.addEventListener('click',()=>{const state=nativeLocationState();if(state?.permitted&&state?.enabled&&!state?.precise)androidDevice()?.openAppLocationSettings?.();else androidDevice()?.ensureLocation?.();});
document.body.append(gpsNotice);

function showGpsNotice(){
 gpsNotice.hidden=false;
 gpsNoticeText.textContent=gpsMessage;
 fixGps.hidden=true;
}

function stopLocation() {
 locationGeneration++;
 if (watch !== null) navigator.geolocation?.clearWatch(watch);
 watch = null;
}

function finish(message = '') {
 stopLocation();
 lastPosition=null;lastFix=null;setGoogleLiveContext({fix:null,encodedPolyline:''});
 departure=null;movementStart=null;moving=false;
 if(active)guidance('stop');
 endLiveNarration();
 if (active) {
  window.speechSynthesis?.cancel();
  androidDevice()?.stopSpeech?.();
 }
 active = false;
 get('go-active').hidden = true;
 get('go-start').hidden = false;
 get('go-status').textContent = message;
}

export function setActivePlan(days,planId='') {
 finish();
 itinerary=days;
 radioPlanId=planId;
 dayStarts=[];
 let offset=0;
 for(const {entries} of days){dayStarts.push(offset);offset+=entries.length;}
 fullRoute=routeFor(days);
 steps=days.flatMap(({day,entries})=>entries.map(entry=>({day,entry})));
 setMemorySteps(steps);
}

function routeFor(days){
 return days.flatMap(({day,entries})=>{
  const legs=entries.flatMap(entry=>entry.leg??[]);
  return legs.length?legs:[day.city];
 }).filter((city,index,list)=>city&&city!==list[index-1]);
}

function mapFor(day,entry) {
 if(active)return liveMapLink(day,entry,lastFix);
 if (entry.leg) return legLink(entry).url;
 return mapSearch(entry.map ?? day.city);
}

function show() {
 const {day,entry} = steps[current];
 narrationStage(day.date+':'+current,entry.leg?.[1]??null);
 selectMemoryStep(current);
 document.dispatchEvent(new CustomEvent('hamsafar-active-day',{detail:day}));
 const dayIndex=dayStarts.findLastIndex(first=>first<=current);
 const stepIndex=current-dayStarts[dayIndex];
 guidance('step',{dayIndex,stepIndex,title:entry.title,travel:isRadioTravel(entry),key:radioStageKey(day.date,dayIndex,stepIndex),memoryKey:radioRouteKey(radioPlanId,day.date,itinerary[dayIndex]?.entries??[],stepIndex)});
 let radio=get('go-radio');
 if(!radio){radio=document.createElement('button');radio.id='go-radio';radio.type='button';radio.textContent='◉ انتخاب رادیو همراه';get('go-next').after(radio);}
 radio.hidden=!isRadioTravel(entry);radio.dataset.radioStage=radioStageKey(day.date,dayIndex,stepIndex);radio.dataset.radioTitle=entry.title;
 radio.dataset.radioMemory=radioRouteKey(radioPlanId,day.date,itinerary[dayIndex]?.entries??[],stepIndex);
 const timing = entry.minute === null ? 'زمان وابسته به رسیدن' : 'ساعت '+clockLabel(entry.minute+delayed);
 get('go-next').textContent = entry.title+' · '+timing+
  (entry.length === null ? '' : ' · '+number.format(entry.length)+' دقیقه');
 get('go-map').href = mapFor(day,entry);
 get('go-google-map').href=googleNavigationLink(day,entry,lastFix);
 get('go-map').textContent = active?'مسیریابی از موقعیت فعلی':entry.leg ? legLink(entry).label : 'مسیر توقف بعدی';
 get('go-demo').hidden = !nextCities().length;
 get('go-location').textContent=watch===null?'فعال‌کردن GPS':'توقف موقعیت زنده';
 const city = cityGuide(day.city);
 get('go-hotel').href = city?.stay?.[2] ?? mapSearch('اقامتگاه در '+day.city);
 get('go-food').href = mapSearch('رستوران در '+day.city);
 const key = 'hamsafar-booking:'+day.date+':'+day.city;
 if (key !== referenceKey) {
  referenceKey = key;
  try { get('go-reference').value = localStorage.getItem(key) ?? ''; }
  catch { get('go-reference').value = ''; }
 }
}

function nextCities(){
 return [...new Set(steps.slice(current,until).map(({day})=>day.city).filter(Boolean))];
}

function applyDelay(text, announce) {
 const minutes = delayMinutes(text);
 if (!Number.isInteger(minutes) || minutes < 1 || minutes > 720) return false;
 delayed += minutes;
 show();
 const message = number.format(minutes)+' دقیقه به ساعت مرحلهٔ فعلی و مرحله‌های بعد اضافه شد.';
 get('go-status').textContent = message;
 if (announce) speak(message);
 return true;
}

async function recordDeparture(body){
 const response=await fetch('/api/day-departures',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
  signal:AbortSignal.timeout(12000)
 });
 const result=await response.json().catch(()=>null);
 if(!response.ok||!result)throw new Error(result?.error??'ثبت حرکت ممکن نشد.');
 return result;
}

export async function startTravelDay(index,button,status){
 const plan=itinerary,selected=plan[index];
 if(!selected?.entries.length||button.disabled)return;
 unlockNarration();
 showGpsNotice();
 startTrip(dayStarts[index],dayStarts[index+1]??steps.length,routeFor([selected]),index);
 const {day}=selected;
 status.textContent='سفر زنده فعال است؛ در حال ثبت شروع حرکت…';
 try{
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(plan)));
  const key=Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
  const payload={key,date:day.date,origin:day.from??day.city,destination:day.city};
  const result=await recordDeparture({...payload,action:'start'});
  if(plan!==itinerary||!active||dayStarts[index]>current||(dayStarts[index+1]??steps.length)<=current)return;
  status.textContent='شروع حرکت ثبت شد · '+timeFormat.format(result.startedAt)+' به وقت تهران';
  departure={...payload,confirmed:!!result.movedAt,status,startedAt:result.startedAt};
 }catch{status.textContent='سفر زنده فعال است؛ ثبت آنلاین شروع حرکت ممکن نشد.';}
}

function startTrip(first,last,cities,index){
 if(!steps.length)return;
 if(active)finish();
 current=first;until=last;route=cities;
 delayed=0;active=true;referenceKey='';
 get('go-gps').textContent='';
 get('go-local-music').hidden=true;
 get('go-active').hidden=false;
 get('go-start').hidden=true;
 get('stage-memories').open=true;
 get('go-status').textContent='';
 show();
 guidance('start',{route,dayIndex:index,stepIndex:current-(dayStarts[index]??0)});
 startLocation();
}

get('go-start').addEventListener('click',()=>{
 if(!active&&steps.length){unlockNarration();showGpsNotice();startTrip(0,steps.length,fullRoute);}
});

get('go-end').addEventListener('click',()=>{gpsNotice.hidden=true;finish();});
function advance(city){
 if(!active)return;
 const prefix=city?'به '+city+' رسیدیم. ':'';
 if(current+1>=until){
  finish();
  speak(prefix+'برنامهٔ این روز به پایان رسید.');
  return;
 }
 current++;
 show();
 const {entry}=steps[current];
 const next=entry.kind==='stay'?'به سمت اقامتگاه می‌رویم.':'مرحلهٔ بعد: '+entry.title+'.';
 if(!isNarrationPlaying())speak(prefix+next);
}
for(const [id,category] of [['go-hotel','lodging'],['go-food','restaurant']])get(id)?.addEventListener('click',event=>{
 event.preventDefault();const selected=steps[current];const dayIndex=dayStarts.findLastIndex(first=>first<=current);
 openGooglePlaces({category,scope:active?'gps':'city',city:selected?.day.city,live:active,onChoose:document.getElementById('road-form')&&!new URLSearchParams(location.search).has('viewPlan')?reference=>{const detail={reference,dayIndex:Math.max(0,dayIndex),afterIndex:current-(dayStarts[dayIndex]??0)};document.dispatchEvent(new CustomEvent('hamsafar-add-google-stop',{detail}));if(detail.error)throw Error(detail.error);}:null});
});

get('go-advance').addEventListener('click',()=>advance());
get('go-google-map').addEventListener('click',()=>{const selected=steps[current];if(selected)get('go-google-map').href=googleNavigationLink(selected.day,selected.entry,lastFix);});
get('go-demo').addEventListener('click',()=>previewCityNarration(steps[current]?.entry.leg?.[1]??nextCities()[0]));
get('go-voice').addEventListener('click',listenForTravelCommand);
function startLocation(){
 if(!active||watch!==null)return;
 const status=get('go-gps');
 if(!navigator.geolocation){gpsNotice.hidden=true;status.textContent='GPS روی این دستگاه در دسترس نیست.';return;}
 status.textContent=gpsMessage;
 const nativeState=nativeLocationState();
 if(nativeState&&(nativeState.permitted===false||nativeState.enabled===false)){offerLocationHelp();androidDevice()?.ensureLocation?.();}
 const generation=++locationGeneration;
 watch=navigator.geolocation.watchPosition(({coords,timestamp})=>{
  if(!active||generation!==locationGeneration)return;
  gpsNotice.hidden=true;
  const goodFix=validNarrationFix(coords,timestamp);
  if(!goodFix){status.textContent=nativeLocationState()?.precise===false?offerLocationHelp():'دقت موقعیت کافی نیست؛ منتظر GPS معتبر هستیم.';return;}
  const point=[coords.latitude,coords.longitude];
  const moved=lastPosition&&point.some((coordinate,index)=>coordinate!==lastPosition[index]);
  lastFix={point,accuracy:coords.accuracy,timestamp,heading:coords.heading,speed:coords.speed};
  setGoogleLiveContext({fix:lastFix});guidance('position',{...lastFix,moved});
  lastPosition=point;
  const selected=steps[current];
  if(selected){get('go-map').href=mapFor(selected.day,selected.entry);get('go-google-map').href=googleNavigationLink(selected.day,selected.entry,lastFix);}
  if(goodFix&&!movementStart)movementStart={point,accuracy:coords.accuracy,timestamp};
  if(goodFix&&!moving&&movementStart&&timestamp-movementStart.timestamp>=5000&&
   distanceFromCity(coords,movementStart.point)>Math.max(.05,(movementStart.accuracy+coords.accuracy)/1000)){
   moving=true;
   guidance('moving');
  }
  const record=departure;
  if(record&&!record.confirmed&&moving){
   if(!savingMovement){
    savingMovement=true;
    const {key,date}=record;
    void recordDeparture({key,date,action:'move'}).then(result=>{
     record.confirmed=true;
     record.status.textContent='شروع: '+timeFormat.format(record.startedAt)+' · حرکت GPS ثبت شد: '+timeFormat.format(result.movedAt)+' به وقت تهران';
    }).catch(()=>{if(departure===record)record.status.textContent='شروع ثبت شد؛ ثبت حرکت GPS دوباره تلاش می‌شود.';})
     .finally(()=>{savingMovement=false;});
   }
  }
  status.textContent='موقعیت زنده · '+new Intl.DateTimeFormat('fa-IR',{timeStyle:'short'}).format(timestamp);
  const approaching=steps[current]?.entry.leg?.[1];
  arrival.update(coords,timestamp);
  if(!goodFix||!moving||!approaching)return;
  const distance=distanceFromCity(coords,cityPoint(approaching));
  if(distance<=1.5&&(!isNarrationPlaying()||current+1<until))advance(approaching);
 },error=>{
  if(!active||generation!==locationGeneration)return;
  if(error.code===1){stopLocation();show();}
  status.textContent=offerLocationHelp(error.code);
 },{enableHighAccuracy:true,maximumAge:0,timeout:15000});
 show();
}
document.addEventListener('hamsafar-location-state',event=>{
 if(!active)return;
 if(event.detail?.recovered&&event.detail.enabled&&event.detail.permitted){stopLocation();showGpsNotice();startLocation();}
 else if(event.detail?.enabled===false||event.detail?.permitted===false)get('go-gps').textContent=offerLocationHelp();
});
get('go-location').addEventListener('click',()=>{
 if(watch===null){startLocation();return;}
 stopLocation();
 lastPosition=null;lastFix=null;movementStart=null;
 guidance('pause');
 get('go-gps').textContent='موقعیت زنده متوقف شد.';
 show();
});
get('go-delay').addEventListener('submit',event=>{
 event.preventDefault();
 const input = get('go-delay-text');
 if (applyDelay(input.value,false)) input.value = '';
 else get('go-status').textContent = 'مثلاً بنویس «یه ساعت» یا «۳۰ دقیقه».';
});
document.addEventListener('hamsafar-trip-command',event=>{
 if (active && /دیر|تأخیر|تاخیر/.test(event.detail) && applyDelay(event.detail,true)) event.preventDefault();
});
get('go-booking').addEventListener('submit',event=>{
 event.preventDefault();
 try {
  const value = get('go-reference').value.trim();
  if (value) localStorage.setItem(referenceKey,value);
  else localStorage.removeItem(referenceKey);
  get('go-status').textContent = value ? 'اطلاعات رزرو روی همین دستگاه ذخیره شد.' : 'اطلاعات ثبت‌شده پاک شد.';
 } catch { get('go-status').textContent = 'ذخیره ممکن نشد.'; }
});
window.addEventListener('pagehide',()=>finish());
