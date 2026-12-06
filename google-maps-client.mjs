import {cityPoint} from './map-data.mjs';
let configuration;
export async function mapsConfig(){
 if(!configuration)configuration=fetch('/api/maps/config',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error('تنظیمات گوگل در دسترس نیست.');return r.json();}).catch(error=>{configuration=null;throw error;});
 return configuration;
}
export async function mapsAPI(path,body,{signal}={}){
 const response=await fetch('/api/maps/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:signal??AbortSignal.timeout(20000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok){const error=Error(data.error||'سرویس گوگل پاسخ نداد.');error.status=response.status;error.code=data.code;throw error;}
 return data;
}
export function googlePlaceLink(id){return 'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:'مکان انتخاب‌شده',query_place_id:id});}
export function googleSearchFallback({category='',query='',city='',center}={}){
 const point=Array.isArray(center)&&center.length===2&&center.every(Number.isFinite)&&Math.abs(center[0])<=90&&Math.abs(center[1])<=180?center.join(','):'';
 const text=[category,query||city,point?'نزدیک '+point:''].filter(Boolean).join(' ').slice(0,500);
 return 'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:text});
}
export function googlePlaceReference({id,label='توقف انتخاب‌شده',kind='visit',duration=45}){
 if(typeof id!=='string'||!/^[A-Za-z0-9_-]{8,256}$/.test(id))throw Error('مکان معتبر نیست.');
 return {googlePlaceId:id,title:String(label).trim().slice(0,120)||'توقف انتخاب‌شده',kind:['meal','stay','rest','visit'].includes(kind)?kind:'visit',length:Math.min(1440,Math.max(5,Number(duration)||45)),minute:null};
}
// Store only the exempt Place ID and the traveler's own label, never Places details/photos.
export function addGoogleStop(snapshot,days,dayIndex,reference,afterIndex){
 if(!snapshot||!Number.isInteger(dayIndex)||!days[dayIndex])throw Error('روز سفر معتبر نیست.');
 const next=structuredClone(snapshot),entries=days.map(day=>structuredClone(day.entries));
 const row=entries[dayIndex],at=Number.isInteger(afterIndex)?Math.min(row.length,Math.max(0,afterIndex+1)):row.length;
 if(row.some(e=>e.googlePlaceId===reference.googlePlaceId))throw Error('این مکان قبلاً در همین روز اضافه شده است.');
 const before=row[at-1],minute=Number.isFinite(before?.minute)&&Number.isFinite(before?.length)?before.minute+before.length:null;
 row.splice(at,0,{...reference,minute});
 for(let i=at+1;i<row.length;i++)if(Number.isFinite(row[i].minute))row[i].minute+=reference.length;
 if(next.manualDraft){const date=next.plan?.[dayIndex]?.date;if(date){const draft=next.manualDraft;draft.days??={};const list=draft.days[date]??=[];list.splice(Math.min(at,list.length),0,{place:reference.title,googlePlaceId:reference.googlePlaceId,kind:reference.kind,duration:String(reference.length),time:minute===null?'':[Math.floor(minute/60)%24,minute%60].map(v=>String(v).padStart(2,'0')).join(':')});for(let i=at+1;i<list.length;i++)if(Number.isFinite(row[i]?.minute))list[i].time=[Math.floor(row[i].minute/60)%24,row[i].minute%60].map(v=>String(v).padStart(2,'0')).join(':');}}
 next.sharedEntries=entries;return next;
}
// Replacing a suggestion keeps the original time slot and subsequent schedule.
export function replaceGoogleStop(snapshot,days,dayIndex,stepIndex,reference){
 if(!snapshot||!days[dayIndex]?.entries?.[stepIndex])throw Error('این توقف برای ویرایش در دسترس نیست.');
 const next=structuredClone(snapshot),entries=days.map(day=>structuredClone(day.entries));
 const original=entries[dayIndex][stepIndex];
 if(original.leg)throw Error('برای بخش حرکت، یک توقف جدا اضافه کن.');
 const {choices,map,point,googlePlaceId,...rest}=original;
 entries[dayIndex][stepIndex]={...rest,googlePlaceId:reference.googlePlaceId,title:reference.title};
 if(next.manualDraft){const date=next.plan?.[dayIndex]?.date,stop=next.manualDraft.days?.[date]?.[stepIndex];if(stop){delete stop.point;delete stop.map;delete stop.choices;stop.googlePlaceId=reference.googlePlaceId;stop.place=reference.title;}}
 next.sharedEntries=entries;return next;
}

export function googleDayRequest({day,entries=[]}){
 const first=entries.find(e=>e.leg),origin=first?.fromPoint||cityPoint(day.from)||cityPoint(day.city),originId=first?.fromGooglePlaceId;if(!origin&&!originId)return null;
 const stops=[];
 for(const entry of entries){
  if(entry.transport&&entry.transport!=='road'&&entry.transport!=='walking')continue;
  if(entry.googlePlaceId)stops.push({placeId:entry.googlePlaceId});
  else if(entry.toPoint||entry.leg&&entry.point)stops.push({point:entry.toPoint||entry.point});
  else if(entry.leg?.[1])stops.push(cityPoint(entry.leg[1])?{point:cityPoint(entry.leg[1])}:{query:entry.leg[1]});
  else if(entry.map&&entry.kind!=='arrival'){
   const point=/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(entry.map)?entry.map.split(',').map(Number):null;
   stops.push(point?{point}:{query:entry.map.slice(0,200),city:day.city});
  }
 }
 const unique=stops.filter((s,i)=>i===0||JSON.stringify(s)!==JSON.stringify(stops[i-1]));
 return unique.length&&unique.length<=24?{points:originId?[]:[origin],...(originId?{origin:{placeId:originId}}:{}),stops:unique,travelMode:entries.length&&entries.every(e=>e.transport==='walking')?'WALK':'DRIVE'}:null;
}
