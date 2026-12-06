import {openGooglePlaces} from './google-places.mjs';
import {googlePlaceLink} from './google-maps-client.mjs';
import {manualEditorMarkup} from './manual-editor-template.mjs';
import {manualDates,manualSession} from './manual-model.mjs';
import {mountTripReservations} from './manual-reservations.mjs';
import {mountTripBudget} from './manual-budget.mjs';
import {cityPlans} from './city-plan.mjs';
import {cityPoint} from './map-data.mjs';
import {readPlannerSessions,savePlannerSession} from './planner-sessions.mjs';
import {localBuilderIdeas} from './trip-builder-core.mjs';
export function mountManualTripEditor(options){
const root=options.root;root.classList.add('manual-editor-layout');root.innerHTML=manualEditorMarkup;
const events=new AbortController();
const get=id=>root.querySelector('[id="'+id+'"]');
if(options.title)get('manual-editor-title').textContent=options.title;
const form=get('trip-details');
const status=get('status');
const number=new Intl.NumberFormat('fa-IR');
const dateLabel=new Intl.DateTimeFormat('fa-IR',{dateStyle:'full',timeZone:'UTC'});
const dayMs=86400000;
const draftKey=options.draftKey||'hamsafar-manual-draft-v1';
const kinds={visit:'مکان دیدنی',meal:'غذا',rest:'استراحت',stay:'اقامتگاه',drive:'جابه‌جایی'};
let draft=options.initialDraft?structuredClone(options.initialDraft):{id:crypto.randomUUID(),details:{},days:{}};
if(!options.initialDraft&&!options.newDraft)try{const saved=JSON.parse(localStorage.getItem(draftKey));if(saved?.days)draft=saved;}catch{}
if(options.builder)draft.builder=true;
options.configure?.({root,form,draft});
for(const [key,value] of Object.entries(draft.details))if(form.elements[key])form.elements[key].value=value;

function node(tag,text){
 const element=document.createElement(tag);
 if(text)element.textContent=text;
 return element;
}
function button(text,action){
 const element=node('button',text);
 element.type='button';
 element.addEventListener('click',action);
 return element;
}
function dates(){return manualDates(draft.details);}
function saveDraft(){
 try{localStorage.setItem(draftKey,JSON.stringify(draft));options.onChange?.(draft);return true;}
 catch{status.textContent='ذخیرهٔ پیش‌نویس روی این دستگاه ممکن نشد.';return false;}
}

if(!options.deferBudget)mountTripBudget(draft.id,root);
mountTripReservations(draft.id,root);

const map=window.L?.map(get('map')).setView([32.5,54],5);
const markers=map&&L.layerGroup().addTo(map);
let selecting=null;
let mapReturnFocus=null;
function openMap(){
 mapReturnFocus=document.activeElement;
 root.classList.add('manual-editor-map-open');
 requestAnimationFrame(()=>{map?.invalidateSize({pan:false});drawMap(true);});
}
function closeMap(){
 const wasOpen=root.classList.contains('manual-editor-map-open');
 root.classList.remove('manual-editor-map-open');
 if(wasOpen)mapReturnFocus?.focus({preventScroll:true});
 requestAnimationFrame(()=>map?.invalidateSize({pan:false}));
}
get('manual-close-map').addEventListener('click',closeMap);
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMap();},{signal:events.signal});
window.addEventListener('resize',()=>{if(innerWidth>600)closeMap();requestAnimationFrame(()=>map?.invalidateSize({pan:false}));},{signal:events.signal});
if(map){
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
 map.on('click',({latlng})=>{
  if(!selecting)return;
  delete selecting.googlePlaceId;selecting.point=[latlng.lat,latlng.lng];if(selecting.kind==='drive')selecting.toPoint=[...selecting.point];
  selecting=null;
  saveDraft();
  render();
  get('map-status').textContent='نقطه روی نقشه ثبت شد.';
  closeMap();
 });
}
function drawMap(fit=false){
 if(!map)return;
 markers.clearLayers();
 const points=[];
 const seen=new Set();let serial=0;
 for(const date of dates()){
  const dayPoints=[];
  for(const stop of draft.days[date]??[]){
   const targets=stop.kind==='drive'?[{label:stop.from,point:stop.fromGooglePlaceId?null:stop.fromPoint||cityPoint(stop.from)},{label:stop.to,point:stop.googlePlaceId?null:stop.toPoint||stop.point||cityPoint(stop.to)}]:[{label:stop.place,point:stop.googlePlaceId?null:stop.point||cityPoint(stop.place)}];
   for(const target of targets){
    const point=target.point;if(!point)continue;points.push(point);
    if(stop.routeGroup&&dayPoints.at(-1)?.join(',')!==point.join(','))dayPoints.push(point);
    const key=point.join(',');if(seen.has(key))continue;seen.add(key);serial++;
    const icon=L.divIcon({className:'stop-pin',html:number.format(serial),iconSize:[27,27],iconAnchor:[13,13]});
    L.marker(point,{icon,title:target.label||'نقطهٔ انتخاب‌شده'}).bindPopup(node('span',target.label||'نقطهٔ انتخاب‌شده')).addTo(markers);
   }
  }
  if(dayPoints.length>1)L.polyline(dayPoints,{color:'#708b82',weight:2,dashArray:'5 8'}).addTo(markers);
 }
 if(!points.length){
  const point=cityPoint(draft.details.destination??'');
  if(fit&&point)map.setView(point,10);
 }else if(fit)map.fitBounds(points,{padding:[28,28],maxZoom:13});
}
get('fit').addEventListener('click',()=>drawMap(true));

function field(label,control,stop,key){
 const wrapper=node('label',label);
 control.value=stop[key]??'';
 control.addEventListener('input',()=>{
  stop[key]=control.value;if(key==='from'){delete stop.fromPoint;delete stop.fromGooglePlaceId;}if(key==='to'){delete stop.toPoint;delete stop.point;delete stop.googlePlaceId;}if(key==='place')for(const linked of ['googlePlaceId','venueId','venueChoices','reservationId','reservationCode','point'])delete stop[linked];
  saveDraft();
  if(key==='place')drawMap();
  if(key==='kind'&&options.builder)render();
 });
 wrapper.append(control);
 return wrapper;
}
function stopEditor(stop,stops,index){
 const card=node('fieldset');
 card.className='stop';
 card.dataset.stopIndex=index;
 card.append(node('legend','مرحلهٔ '+number.format(index+1)));
 const grid=node('div');grid.className='fields';
 const place=node('input');place.maxLength=120;place.placeholder='نام شهر یا مکان';
 const time=node('input');time.type='time';
 const kind=node('select');
 for(const [value,label] of Object.entries(kinds))kind.add(new Option(label,value));
 const duration=node('input');duration.type='number';duration.min=1;duration.max=1440;
 grid.append(field('مکان',place,stop,'place'),field('نوع مرحله',kind,stop,'kind'),field('ساعت',time,stop,'time'),
  field('مدت (دقیقه)',duration,stop,'duration'));
 const notes=node('textarea');notes.maxLength=options.notesMax||200;notes.rows=2;
 const actions=node('div');actions.className='stop-actions';
 if(stop.googlePlaceId){const a=node('a','مکان انتخابی در گوگل');a.href=googlePlaceLink(stop.googlePlaceId);a.target='_blank';a.rel='noopener';actions.append(a);}
 if(!options.builder)actions.append(button('انتخاب مکان واقعی از گوگل',()=>{const date=dates().find(d=>(draft.days[d]??[]).includes(stop));openGooglePlaces({city:draft.daySettings?.[date]?.city||draft.details.destination,query:stop.googlePlaceId?'':stop.place,onChoose:reference=>{Object.assign(stop,{googlePlaceId:reference.googlePlaceId,place:reference.title,kind:reference.kind,duration:String(reference.length)});delete stop.point;saveDraft();render();}});}));
 function move(offset){
  [stops[index],stops[index+offset]]=[stops[index+offset],stop];
  saveDraft();render();
 }
 const up=button('بالاتر',()=>move(-1));up.disabled=index===0;
 const down=button('پایین‌تر',()=>move(1));down.disabled=index===stops.length-1;
 const pin=button(stop.point?'تغییر نقطه روی نقشه':'انتخاب روی نقشه',()=>{
  if(!map)return;
  selecting=stop;
  get('map-status').textContent='روی محل این مرحله در نقشه بزن.';
  if(innerWidth<=600)openMap();else get('map').scrollIntoView({block:'nearest'});
 });pin.disabled=!map;
 actions.append(up,down,pin,button('حذف',()=>{
  if(selecting===stop)selecting=null;
  stops.splice(index,1);saveDraft();render();
 }));
 card.append(grid,field('یادداشت',notes,stop,'notes'));
 const extras=options.stopFields?.({stop,field,node,button,saveDraft});if(extras)card.append(extras);
 const date=dates().find(d=>(draft.days[d]??[]).includes(stop));
 const assistance=options.stopActions?.({date,stop,stops,index,draft,root,node,button,field,saveDraft,render,openPlan});if(assistance)card.append(assistance);
 card.append(actions);
 return card;
}

const toTime=minute=>[Math.floor(minute/60),minute%60].map(value=>String(value).padStart(2,'0')).join(':');

async function suggestDay(date,stops,panel,trigger,interest=''){
 const city=draft.daySettings?.[date]?.city||draft.details.destination;
 const start=stops.reduce((latest,stop)=>{
  if(!stop.time)return latest;
  const [hour,minute]=stop.time.split(':').map(Number);
  return Math.max(latest,hour*60+minute+(Number(stop.duration)||45));
 },540);
 const duration=Math.min(360,1320-start);
 if(duration<30){panel.textContent='برای تکمیل خودکار این روز زمان کافی باقی نمانده است.';return;}
 const time=toTime(start);
 const local=cityPlans({city,time,duration,liked:[]});
 let items=options.builder?localBuilderIdeas(city,{time,duration}):local[0]?.items??[];
 trigger.disabled=true;
 const requestToken=crypto.randomUUID();
 panel.dataset.request=requestToken;
 panel.textContent='در حال پیدا کردن پیشنهادها…';
 try{
  const response=await fetch('/api/city-plan',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({city,time,date,duration,
    prompt:'برای تکمیل این روز، چند توقف واقعی نزدیک هم در شهر '+city+' پیشنهاد بده. '+(interest?'علاقهٔ مسافر: '+interest+'. ':'')+'از مکان‌های ثبت‌شده تکرار نکن: '+stops.map(stop=>stop.place).filter(Boolean).join('، ').slice(0,350),
    knownPlaces:items.filter(item=>item.category!=='جابه‌جایی').map(item=>item.name)}),
   signal:AbortSignal.timeout(28000)});
  if(response.ok){
   const data=await response.json();
   items=data.plans?.[0]?.items??items;
  }
 }catch{}finally{trigger.disabled=false;}
 if(!panel.isConnected||panel.dataset.request!==requestToken)return;
 panel.replaceChildren();
 const choices=[];
 const used=new Set(stops.map(stop=>stop.place?.trim()));
 for(const item of items){
  if(item.category==='جابه‌جایی'||!item.name||used.has(item.name))continue;
  used.add(item.name);
  const checkbox=node('input');checkbox.type='checkbox';checkbox.checked=true;
  const label=node('label');label.className='suggestion';
  label.append(checkbox,node('span',toTime(item.start)+' · '+item.name));
  const kind=/غذا|ناهار|رستوران|خوراک/u.test(item.category)?'meal':'visit';
  choices.push({checkbox,stop:{place:item.name.slice(0,120),time:toTime(item.start),duration:String(item.end-item.start),kind,notes:item.note?.slice(0,200)??''}});
  const mapLink=node('a','نقشه');
  mapLink.href='https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:item.name+'، '+city});
  mapLink.target='_blank';mapLink.rel='noopener';
  const row=node('div');row.className='explore-option';row.append(label,mapLink);panel.append(row);
 }
 if(!choices.length){panel.textContent='برای این زمان و شهر پیشنهاد قابل استفاده‌ای پیدا نشد.';return;}
 panel.append(button('افزودن انتخاب‌ها',()=>{
  const existing=new Set(stops.map(stop=>stop.place?.trim()));
  const chosen=choices.filter(({checkbox,stop})=>checkbox.checked&&!existing.has(stop.place)).map(({stop})=>stop);
  if(!chosen.length)return;
  stops.push(...chosen);
  saveDraft();render();
  panel.replaceChildren();
  get('manual-day-'+date)?.scrollIntoView({block:'start'});
  status.textContent=number.format(chosen.length)+' مرحله به روز انتخابی اضافه شد.';
 }));
}

function render(){
 const list=get('days'),nav=get('days-nav');
 list.replaceChildren();nav.replaceChildren();
 const selectedDates=dates();
 get('actions').hidden=!selectedDates.length;
 for(const id of ['budget','explore','reservations'])get(id).hidden=!selectedDates.length||id==='budget'&&!!options.deferBudget;
 const daySelect=get('explore-day'),previousDay=daySelect.value;
 const exploreResults=get('explore-results');
 if(!selectedDates.includes(previousDay))exploreResults.replaceChildren();
 daySelect.replaceChildren(...selectedDates.map(date=>new Option(dateLabel.format(new Date(date)),date)));
 if(selectedDates.includes(previousDay))daySelect.value=previousDay;
 for(const [index,date] of selectedDates.entries()){
  const link=node('a','روز '+number.format(index+1));link.href='#manual-day-'+date;nav.append(link);
  const section=node('section');section.className='day';section.id='manual-day-'+date;
  const heading=node('div');heading.className='day-heading';
  const stops=draft.days[date]??=[];
  heading.append(node('h2','روز '+number.format(index+1)+' · '+dateLabel.format(new Date(date))),button('افزودن مرحله',()=>{
   stops.push({...options.makeStop?.({draft,date})??{kind:'visit'},...options.defaultStop});saveDraft();render();
   get(section.id).querySelector('.stop:last-child input')?.focus();
  }));
  const suggestions=node('div');suggestions.className='suggestions';suggestions.setAttribute('aria-live','polite');
  heading.append(button('مکان‌های گوگل',()=>openGooglePlaces({city:draft.daySettings?.[date]?.city||draft.details.destination,category:options.builder?'sights':undefined,onChoose:reference=>{stops.push({...options.makeStop?.({draft,date,kind:reference.kind}),place:reference.title,googlePlaceId:reference.googlePlaceId,kind:reference.kind,duration:String(reference.length),...options.defaultStop});saveDraft();render();}})),button('تکمیل خودکار روز',event=>suggestDay(date,stops,suggestions,event.currentTarget)),button('بزن بریم',()=>openPlan('go',index)));
  section.append(heading);
 const dayFields=options.dayFields?.({date,draft,saveDraft,node});if(dayFields)section.append(dayFields);
 const dayActions=options.dayActions?.({date,draft,stops,root,node,button,saveDraft,render,openPlan});if(dayActions)section.append(dayActions);
 section.append(suggestions,...stops.map((stop,i)=>stopEditor(stop,stops,i)));
  list.append(section);
 }
 if(selectedDates.length){
  for(const [id,label] of [['explore','کاوش'],['reservations','رزروها و پیوست‌ها'],['budget','بودجه']]){
   if(id==='budget'&&options.deferBudget)continue;
   const anchor=node('a',label);anchor.href='#'+id;nav.append(anchor);
  }
 }
 drawMap();
}
function commitDetails(){
 if(!form.reportValidity())return false;
 const previous=draft.details;
 draft.details=Object.fromEntries(new FormData(form));
 for(const key of ['origin','destination','title'])draft.details[key]=draft.details[key].trim();
 if(!draft.details.origin||!draft.details.destination||!dates().length){draft.details=previous;status.textContent='مبدأ، مقصد و بازه‌ای بین یک تا ۳۰ روز وارد کن.';return false;}
 status.textContent='';saveDraft();render();drawMap(true);return true;
}
form.addEventListener('submit',event=>{event.preventDefault();commitDetails();});

function openPlan(action,index){
 if(Object.entries(draft.details).some(([key,value])=>form.elements[key]?.value.trim()!==value)){
  status.textContent='برای ثبت تغییر مشخصات، اول «تنظیم روزهای سفر» را بزن.';
  return;
 }
 let session;
 try{
  const old=readPlannerSessions().plans.find(item=>item.id===draft.id);
  session=manualSession(draft,old);
  if(action==='go'&&!session.sharedEntries[index]?.length)throw Error('برای اجرای این روز، دست‌کم یک مرحله اضافه کن.');
  if(options.onAction){options.onAction({action,index,draft:structuredClone(draft),session});return;}
  savePlannerSession(session);
 }catch(error){status.textContent=error.message||'ذخیرهٔ برنامه ممکن نشد.';return;}
 if(action==='save'){status.textContent='سفر در «سفرهای من» ذخیره شد؛ هر وقت خواستی می‌توانی ادامه‌اش بدهی.';return;}
 const query=new URLSearchParams({resume:draft.id,manualAction:action});
 if(action==='go')query.set('day',String(index));
 location.href='./index.html?'+query;
}
get('explore-day').addEventListener('change',()=>{
 const panel=get('explore-results');delete panel.dataset.request;panel.replaceChildren();
});
get('explore-search').addEventListener('click',event=>{
 const date=get('explore-day').value;
 if(!dates().includes(date))return;
 const interest=get('explore-interest');
 void suggestDay(date,draft.days[date]??=[],get('explore-results'),event.currentTarget,interest.selectedIndex?interest.value:'');
});
get('preview').addEventListener('click',()=>openPlan('preview'));
get('share').addEventListener('click',()=>openPlan('share'));
render();drawMap(true);
requestAnimationFrame(()=>{map?.invalidateSize({pan:false});drawMap(true);});

return {getDraft:()=>structuredClone(draft),commitDetails,saveDraft,openPlan,openMap,closeMap,isMapOpen:()=>root.classList.contains('manual-editor-map-open'),destroy:()=>{events.abort();map?.remove();}};
}
