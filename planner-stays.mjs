import {cityPoint,locationKey} from './map-data.mjs';

const guideId=/^HS-[0-9]{5}$/;
const retiredId=/^hf-[a-z]+-stay-[12]$/;
const localityKey=value=>locationKey(String(value||'').replace(/^(?:شهرستان|شهر|روستای|روستا|دهستان)\s+/u,''));
const parts=value=>String(value||'').split(/[،,؛]/u).map(v=>v.trim()).filter(Boolean);
const goodPoint=value=>Array.isArray(value)&&value.length===2&&value.every(Number.isFinite)&&value[0]>=24&&value[0]<=41&&value[1]>=44&&value[1]<=64;
const labels=new Intl.Collator('fa');
const RADIANS=Math.PI/180;
function airDistance(a,b){
 const lat=(b[0]-a[0])*RADIANS,lon=(b[1]-a[1])*RADIANS;
 const h=Math.sin(lat/2)**2+Math.cos(a[0]*RADIANS)*Math.cos(b[0]*RADIANS)*Math.sin(lon/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}
function suitsKind(kind,preference){
 const clean=localityKey(preference);
 if(!clean||['هرنوعاقامتگاه','هتلواقامتگاه','اقامتگاه'].includes(clean))return true;
 if(clean==='هتل')return ['هتل','بوتیک‌هتل','اتاق هتل'].includes(kind);
 if(clean==='بومگردی')return String(kind).startsWith('بوم‌گردی');
 // Respect the selected kind without assuming availability or prices.
 return localityKey(kind)===clean;
}
export function rankMappedStays(rows,city,preference,{point,limit=3}={}){
 const [first,...extra]=parts(city), key=localityKey(first);
 if(!key)return [];
 const regionKeys=new Set(rows.map(r=>localityKey(r.province)).filter(Boolean));
 const province=extra.map(localityKey).find(p=>regionKeys.has(p));
 const foreignHint=extra.some(p=>/^(?:دبی|امارات|ترکیه|ارمنستان|آذربایجان|گرجستان|عراق|پاکستان|افغانستان|ترکمنستان|Oman|UAE|Turkey|Armenia|Iraq|Azerbaijan|Pakistan|Afghanistan|Georgia|Turkmenistan)$/iu.test(p));
 if(foreignHint)return [];
 const candidateCenter=point??cityPoint(city)??cityPoint(first);
 if(candidateCenter&&!goodPoint(candidateCenter))return [];
 const useCity=r=>parts(r.locality).some(s=>localityKey(s)===key);
 const validated=rows.filter(r=>guideId.test(r.id)&&r.title&&goodPoint([r.latitude,r.longitude])&&(!province||localityKey(r.province)===province));
 // For an unmapped town, don't resolve a homonym across multiple provinces.
 if(!candidateCenter&&!province&&new Set(validated.filter(useCity).map(r=>localityKey(r.province)).filter(Boolean)).size!==1)return [];
 const ranked=validated.filter(r=>suitsKind(r.kind,preference)).flatMap(r=>{
  const exact=useCity(r), point=[r.latitude,r.longitude],km=candidateCenter?airDistance(candidateCenter,point):null;
  if((km===null&&!exact)||(km!==null&&km>(exact?24:12)))return [];
  return [{id:r.id,name:r.title,point,approximate:!!r.approximate,locality:r.locality||'',kind:r.kind,exact,km:km===null?null:Math.round(km*10)/10}];
 }).sort((a,b)=>Number(b.exact)-Number(a.exact)||Number(a.approximate)-Number(b.approximate)||(a.km??0)-(b.km??0)||labels.compare(a.name,b.name)||a.id.localeCompare(b.id));
 const seen=new Set();
 return ranked.filter(r=>{const key=locationKey(r.name);if(seen.has(key))return false;seen.add(key);return true;}).slice(0,limit);
}
let pendingRoster,cachedRoster;
export async function fetchPlannerStayRoster(){
 if(cachedRoster)return cachedRoster;
 if(!pendingRoster)pendingRoster=(async()=>{
  try{
   const inAndroid=typeof location!=='undefined'&&location.hostname==='appassets.androidplatform.net';
   // Wrapped offline Android keeps its existing fallback when the map cannot be reached.
   const response=await fetch(inAndroid?'https://hamsafar.mohsen31439.chatgpt.site/api/accommodations/catalog/planner':'./api/accommodations/catalog/planner',{signal:AbortSignal.timeout(3500)});
   if(!response.ok)return [];
   const {stays}=await response.json();
   if(!Array.isArray(stays))return [];
   if(stays.length)cachedRoster=stays;
   return stays;
  }catch{return [];}finally{pendingRoster=null;}
 })();
 return pendingRoster;
}

export function assignMappedOvernights(plan,roster,preference){
 const perDestination=new Map();
 for(const day of plan){
  if(day.reserve||day.finishing||!day.night)continue;
  if(!perDestination.has(day.city))perDestination.set(day.city,rankMappedStays(roster,day.city,preference));
  const options=perDestination.get(day.city);
  if(options.length)day.guideStays=options;
 }
 return plan;
}

export const mappedStayURL=id=>guideId.test(String(id||''))?'./accommodation.html?'+new URLSearchParams({catalog:id}):'';
export function mappedStayChoices(entry){
 if(entry?.kind!=='stay'||!Array.isArray(entry.choices))return [];
 return entry.choices.slice(0,4).filter(c=>c?.name&&mappedStayURL(c.stayGuideId)&&goodPoint(c.point));
}

export function prioritizeMappedStay(entry,day){
 if(entry.kind!=='stay'||entry.leg||entry.googlePlaceId||entry.manualNote||!day.night||day.finishing||day.reserve)return entry;
 const choices=(day.guideStays??[]).slice(0,3).filter(c=>c?.name&&mappedStayURL(c.id)&&goodPoint(c.point)).map(c=>({
  name:c.name,query:c.point.join(','),point:c.point,stayGuideId:c.id,approximate:!!c.approximate
 }));
 if(!choices.length)return entry;
 const {venueId,venueChoices,venueFallback,venueUnavailable,reservationId,reservationCode,...rest}=entry;
 return {...rest,title:'اقامت شب · '+choices[0].name,choices,point:choices[0].point,map:choices[0].query,placeCity:day.city};
}
export function discardDemoStay(entry,day={}){
 if(!entry||!retiredId.test(String(entry.venueId||'')))return entry;
 if(entry.googlePlaceId){
  const {venueId,venueChoices,reservationId,reservationCode,...rest}=entry;return rest;
 }
 const {venueId,venueChoices,point,map,choices,reservationId,reservationCode,venueUnavailable,...rest}=entry;
 const placeCity=day.city||entry.placeCity||entry.city||'';
 return {...rest,kind:'stay',title:'اقامت شب · بررسی گزینه‌های '+(placeCity||'این توقف'),placeCity,map:placeCity?'اقامتگاه در '+placeCity:'اقامتگاه',venueFallback:true};
}
