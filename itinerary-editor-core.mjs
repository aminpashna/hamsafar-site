// A lossless editing layer over the displayed itinerary. No AI or reservation writes here.
import {manualDates} from './manual-model.mjs';
export const editKinds={drive:'حرکت و مسیر',visit:'بازدید و فعالیت',meal:'وعدهٔ غذا',rest:'استراحت',stay:'اقامت',arrival:'رسیدن',border:'عبور مرزی'};
const clone=value=>structuredClone(value);
const dayMs=86400000;
export const validEditDate=date=>manualDates({start:date,end:date}).length===1;
export const editDate=(start,offset)=>{if(!validEditDate(start))throw Error('تاریخ معتبر وارد کن.');return new Date(Date.parse(start)+offset*dayMs).toISOString().slice(0,10);};
export function editClock(minute){if(!Number.isInteger(minute)||minute<0)return '';return [Math.floor(minute%1440/60),minute%60].map(n=>String(n).padStart(2,'0')).join(':');}
export function parseEditClock(value,offset=0){if(value==='')return null;const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);if(!m||!Number.isInteger(Number(offset))||Number(offset)<0||Number(offset)>6)throw Error('ساعت و روزِ زمان را بررسی کن.');return Number(m[1])*60+Number(m[2])+Number(offset)*1440;}
export function beginItineraryEdit(snapshot,days){
 if(!snapshot?.id||!days?.length)throw Error('ابتدا برنامهٔ سفر را باز کن.');
 return {source:clone(snapshot),title:snapshot.title||('برنامهٔ '+snapshot.data.origin+' تا '+snapshot.data.destination),days:days.map(({day,entries})=>({id:crypto.randomUUID(),originalDate:day.date,day:clone(day),entries:clone(entries).map(e=>({...e,title:e.manualNote&&e.title?.endsWith(' · '+e.manualNote)?e.title.slice(0,-(' · '+e.manualNote).length):e.title,kind:e.leg?'drive':e.kind||'visit',minute:e.minute??null,length:e.length??null})),routeChanged:false})),changed:false};
}
function rowAt(draft,index){const row=draft.days[index];if(!row)throw Error('روز سفر پیدا نشد.');return row;}
function alignDates(draft,start){draft.days.forEach((row,i)=>{row.day.date=editDate(start,i);});draft.changed=true;}
export function changeEditDate(draft,index,date){
 if(!validEditDate(date))throw Error('تاریخ معتبر وارد کن.');
 const row=rowAt(draft,index);if(index&&date<=draft.days[index-1].day.date)throw Error('تاریخ این روز باید بعد از روز قبلی باشد.');
 const delta=(Date.parse(date)-Date.parse(row.day.date))/dayMs;
 const dates=draft.days.slice(index).map(r=>editDate(r.day.date,delta));
 dates.forEach((date,i)=>draft.days[index+i].day.date=date);draft.changed=true;
}
export function insertEditDay(draft,index){
 if(!Number.isInteger(index)||index<0||index>draft.days.length||draft.days.length>=30)throw Error('برنامه می‌تواند بین یک تا ۳۰ روز داشته باشد.');
 const start=draft.days[0].day.date,neighbor=draft.days[Math.max(0,index-1)]?.day;
 draft.days.splice(index,0,{id:crypto.randomUUID(),day:{date:start,from:index?neighbor.city:neighbor.from,city:neighbor.city,night:false,title:''},entries:[],routeChanged:true});
 alignDates(draft,start);return index;
}
export function deleteEditDay(draft,index){if(draft.days.length<=1)throw Error('دست‌کم یک روز باید باقی بماند.');rowAt(draft,index);const start=draft.days[0].day.date;draft.days.splice(index,1);alignDates(draft,start);return Math.min(index,draft.days.length-1);}
export function addEditEntry(draft,index,kind='visit'){
 const row=rowAt(draft,index);if(!editKinds[kind])throw Error('نوع بخش معتبر نیست.');const last=row.entries.at(-1),after=Number.isFinite(last?.minute)&&Number.isFinite(last?.length)?last.minute+last.length:540;
 const entry={kind,title:'',minute:after<10080?after:null,length:kind==='stay'?null:45,placeCity:row.day.city};
 if(kind==='drive')Object.assign(entry,{leg:[row.day.from||draft.source.data.origin,row.day.city],transport:draft.source.data.transport==='mixed'?'road':draft.source.data.transport||'road'});
 row.entries.push(entry);row.routeChanged=true;draft.changed=true;return row.entries.length-1;
}
export function updateEditTime(draft,dayIndex,index,minute,length,shift=false){
 const row=rowAt(draft,dayIndex),entry=row.entries[index];if(!entry)throw Error('بخش سفر پیدا نشد.');
 if(minute!==null&&(!Number.isInteger(minute)||minute<0||minute>=10080))throw Error('ساعت معتبر نیست.');
 if(length!==null&&(!Number.isInteger(length)||length<1||length>10080))throw Error('مدت باید عددی بین ۱ تا ۱۰۰۸۰ دقیقه باشد.');
 let shifted=[];
 if(shift){
  if(![entry.minute,minute].every(Number.isFinite)||length===null&&entry.length!==null||entry.length===null&&length!==null)throw Error('برای جابه‌جایی خودکار، ساعت و مدت قبلی و جدید باید مشخص باشند.');
  const delta=minute+(length??0)-entry.minute-(entry.length??0);
  shifted=row.entries.slice(index+1).map(e=>Number.isFinite(e.minute)?e.minute+delta:null);
  if(shifted.some(m=>m!==null&&(m<0||m>=10080)))throw Error('جابه‌جایی ساعت از محدودهٔ مجاز خارج می‌شود.');
 }
 entry.minute=minute;entry.length=length;if(shift)shifted.forEach((m,i)=>row.entries[index+i+1].minute=m);draft.changed=true;
}
export function moveEditEntry(draft,dayIndex,index,toDay,toIndex){
 const from=rowAt(draft,dayIndex),to=rowAt(draft,toDay);if(!from.entries[index]||!Number.isInteger(toIndex)||toIndex<0||toIndex>to.entries.length)throw Error('جای بخش معتبر نیست.');
 const [entry]=from.entries.splice(index,1);if(from.day.date!==to.day.date){delete entry.reservationCode;delete entry.reservationId;}to.entries.splice(Math.min(toIndex,to.entries.length),0,entry);from.routeChanged=to.routeChanged=true;draft.changed=true;
}
export function removeEditEntry(draft,dayIndex,index){const row=rowAt(draft,dayIndex);if(!row.entries[index])return;row.entries.splice(index,1);row.routeChanged=true;draft.changed=true;}
const placeKeys=['map','point','googlePlaceId','choices','venueId','venueChoices','venueFallback','venueUnavailable','reservationId','reservationCode','toPoint'];
export function setEditPlace(entry,place){for(const key of placeKeys)delete entry[key];Object.assign(entry,clone(place));return entry;}
export function changeEditKind(entry,kind){
 if(!editKinds[kind])throw Error('نوع بخش معتبر نیست.');if(kind===entry.kind)return;
 const from=entry.leg?.[0],to=entry.leg?.[1];delete entry.leg;delete entry.transport;delete entry.breakMinutes;delete entry.fromPoint;delete entry.fromGooglePlaceId;delete entry.toPoint;for(const key of placeKeys)delete entry[key];entry.kind=kind;
 if(kind==='drive')Object.assign(entry,{leg:[from||'',to||''],transport:'road'});
}
export function itineraryEditWarnings(draft){
 const warnings=[];
 for(const [di,row] of draft.days.entries()){
  const slots=row.entries.map((entry,i)=>({entry,i})).filter(s=>Number.isFinite(s.entry.minute)&&Number.isFinite(s.entry.length));
  if(slots.some((s,i)=>s.entry.minute+s.entry.length>1440||slots.slice(0,i).some(p=>s.entry.minute<p.entry.minute+p.entry.length)))warnings.push('روز '+(di+1)+': ساعت بعضی بخش‌ها هم‌پوشانی دارد یا وارد روز بعد می‌شود.');
  if(row.routeChanged)warnings.push('روز '+(di+1)+': مسیر نقشه با مکان‌های تازه به‌روز می‌شود؛ مدت‌های دستی را بررسی کن.');
 }
 const original=draft.source.plan||[];
 if(draft.days.length!==original.length||draft.days.some((r,i)=>r.day.date!==original[i]?.date))warnings.push('تعداد یا تاریخ روزها تغییر کرده است؛ پایان سفر: '+draft.days.at(-1).day.date+'؛ تاریخ رزروها را جداگانه بررسی کن.');
 if(draft.days.some(r=>r.entries.some(e=>e.venueId))||draft.source.sharedEntries?.flat().some(e=>e.venueId)||draft.source.days?.some(r=>r.entries?.some(e=>e.venueId)))warnings.push('این ویرایش فقط برنامه را تغییر می‌دهد؛ رزرو قبلی خودکار تغییر یا لغو نمی‌شود.');
 return warnings;
}
function syncManualDraft(next,rows){
 const old=next.manualDraft;if(!old)return;
 const draft=clone(old),sourcePlan=next.plan;
 draft.details={...draft.details,title:next.title,start:sourcePlan[0].date,end:sourcePlan.at(-1).date};draft.days={};draft.daySettings={};
 rows.forEach((row,i)=>{
  draft.daySettings[row.day.date]={city:row.day.city,from:row.day.from,title:row.day.title||''};
  draft.days[row.day.date]=row.entries.map(e=>({id:e.editId||crypto.randomUUID(),kind:e.leg?'drive':e.kind,place:e.title,time:editClock(e.minute),dayOffset:Number.isFinite(e.minute)?Math.floor(e.minute/1440):0,...Object.fromEntries(['routeGroup','routeNodeId','fromNodeId','toNodeId','originNotes','destinationNotes','fromPoint','toPoint','fromGooglePlaceId'].filter(key=>e[key]!=null).map(key=>[key,clone(e[key])])),duration:e.length===null?'':String(e.length??''),notes:e.manualNote||'',placeCity:e.placeCity||row.day.city,...(e.point?{point:clone(e.point)}:{}),...(e.googlePlaceId?{googlePlaceId:e.googlePlaceId}:{}),...(e.venueId?{venueId:e.venueId,venueChoices:e.venueChoices,reservationId:e.reservationId,reservationCode:e.reservationCode}:{}),...(e.leg?{from:e.leg[0],to:e.leg[1],transport:e.transport||'road'}:{})}));
 });next.manualDraft=draft;
}
export function finishItineraryEdit(draft){
 if(!draft.days.length||draft.days.length>30)throw Error('تعداد روزها معتبر نیست.');
 if(!draft.title.trim())throw Error('نام سفر را وارد کن.');
 const dates=draft.days.map(r=>r.day.date);if(dates.some((date,i)=>!validEditDate(date)||i&&date<=dates[i-1]))throw Error('ترتیب تاریخ روزها را بررسی کن.');
 if(!draft.days.some(r=>r.entries.length))throw Error('دست‌کم یک بخش در برنامه باقی بگذار.');
 for(const row of draft.days){
  if(!row.day.city?.trim()||!row.day.from?.trim())throw Error('شهر و مبدأ هر روز را وارد کن.');
  for(const entry of row.entries){
   if(!entry.title?.trim())throw Error('عنوان همهٔ بخش‌ها را وارد کن.');
   if(entry.kind==='drive'&&(!entry.leg?.every(v=>typeof v==='string'&&v.trim())||entry.leg.length!==2))throw Error('مبدأ و مقصد همهٔ بخش‌های حرکت را وارد کن.');
   if(entry.minute!==null&&(!Number.isInteger(entry.minute)||entry.minute<0||entry.minute>=10080))throw Error('ساعت بخش‌ها معتبر نیست.');
   if(entry.length!==null&&(!Number.isInteger(entry.length)||entry.length<1||entry.length>10080))throw Error('مدت بخش‌ها معتبر نیست.');
  }
 }
 const next=clone(draft.source);next.title=draft.title.trim();next.itineraryEdited=true;next.sharedEntries=draft.days.map(r=>clone(r.entries));
 next.plan=draft.days.map((row,index)=>{
  const day=clone(row.day);day.night=row.entries.some(e=>e.kind==='stay')||index<draft.days.length-1;
  if(row.routeChanged){for(const key of ['legs','returnLegs','minutes','km','via','sight','places','enRoutePlaces','returnTo','returnMinutes'])delete day[key];day.legs=row.entries.filter(e=>e.leg).map(e=>({from:e.leg[0],to:e.leg[1],minutes:e.length===null?null:Math.max(0,e.length-(e.breakMinutes||0))}));}
  return day;
 });
 next.input={...next.input,start:dates[0],end:dates.at(-1)};next.data={...next.data,start:dates[0],end:dates.at(-1)};
 next.request={...next.request,timing:{...next.request?.timing,start:dates[0],end:dates.at(-1),days:dates.length}};
 if(draft.days.some(r=>r.routeChanged)){next.data.routeStages=[];next.selectedStops='';}
 // A code must never appear to confirm a different date after an edit.
 next.sharedEntries.forEach((entries,i)=>{const sameDate=draft.days[i].originalDate===next.plan[i].date;for(const e of entries){if(e.reservationCode&&!sameDate){delete e.reservationCode;delete e.reservationId;}}});
 syncManualDraft(next,draft.days.map((r,i)=>({...r,entries:next.sharedEntries[i]})));
 delete next.days;return next;
}
