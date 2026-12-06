import {cityPoint} from './map-data.mjs';
import {expandRoadRoute} from './route-stops.mjs';
const routeAlternativeText=(value,max=160)=>typeof value==='string'?value.trim().slice(0,max):'';
const routeAlternativeCity=value=>cityPoint(value)?.join(',')||String(value??'').replace(/[\s‌]/g,'').replaceAll('ي','ی').replaceAll('ك','ک');
export function routeAlternativeFingerprint(outbound,inbound,origin,destination){
 const chain=(legs,start)=>{
  if(!legs.length)return [];
  const names=legs.map(leg=>typeof leg==='string'?leg:leg.to);
  const first=typeof legs[0]==='string'?start:legs[0].from;
  return expandRoadRoute(first?[first,...names]:names).slice(first?1:0).map(routeAlternativeCity);
 };
 return JSON.stringify([chain(outbound,origin),chain(inbound,destination)]);
}
export function routeAlternativeContext(snapshot,days){
 const data={...snapshot.input,...snapshot.data},origin=data.origin||days[0].day.from,destination=data.destination||days[0].day.city;
 const moves=days.flatMap(({day,entries})=>day.legs?.length?[...day.legs,...(day.returnLegs||[])]:entries.filter(e=>e.leg).map(e=>({from:e.leg[0],to:e.leg[1]})));
 const outbound=[],inbound=[];let reached=false;
 for(const leg of moves){(reached?inbound:outbound).push(leg.to);if(routeAlternativeCity(leg.to)===routeAlternativeCity(destination))reached=true;}
 const round=['round','one','oneway'].includes(data.tripType)?data.tripType==='round':routeAlternativeCity(moves.at(-1)?.to)===routeAlternativeCity(origin);
 const transport=data.transport||snapshot.transport?.out||'road';
 const preferences=Object.fromEntries(['hours','departure','destinationDays','travelers','party','vehicle','food','lodging','pace','budget','notes','priorityNotes','prompt'].map(key=>[key,String(data[key]??snapshot[key]??'').slice(0,650)]));
 preferences.hours=preferences.hours||String(snapshot.request?.timing?.maxDrivingHours||5);preferences.departure=preferences.departure||'08:00';
 preferences.destinationDays=preferences.destinationDays||String(Math.max(1,days.filter(({day})=>routeAlternativeCity(day.city)===routeAlternativeCity(destination)&&!day.transitOnly).length));
 const start=snapshot.input?.start||data.start||days[0].day.date,end=snapshot.input?.end||data.end||days.at(-1).day.date;
 return {origin,destination,round,transport,preferences,start,end,currentRoute:{outbound,inbound:round?inbound:[]}};
}
export function normalizeRouteAlternative(proposal,context){
 if(!proposal?.daily||!context?.preferences)throw Error('اطلاعات مسیر جایگزین کامل نیست.');
 const cap=Number(context.preferences.hours)*60,available=(Date.parse(context.end)-Date.parse(context.start))/86400000+1,stay=Number(context.preferences.destinationDays);
 if(!Number.isInteger(available)||available<1||available>30||!Number.isInteger(cap)||cap<60||cap>720||!Number.isInteger(stay)||stay<1||stay>30)throw Error('تاریخ‌ها، روزهای مقصد و سقف رانندگی را بررسی کن.');
 const parse=(rows,start,end,required)=>{
  if(!Array.isArray(rows)||rows.length>30||required&&!rows.length||!required&&rows.length)throw Error('روزهای رفت و برگشت معتبر نیست.');
  let cursor=start;const output=[],visited=new Set([routeAlternativeCity(start)]);
  for(const row of rows){
   if(!Array.isArray(row?.legs)||!row.legs.length||row.legs.length>30)throw Error('بخش‌های مسیر معتبر نیست.');
   const legs=[];let driving=0,elapsed=0;
   for(const leg of row.legs){
    const from=routeAlternativeText(leg?.from,100),to=routeAlternativeText(leg?.to,100),type=leg?.type;
    if(routeAlternativeCity(from)!==routeAlternativeCity(cursor)||!from||!to||visited.has(routeAlternativeCity(to))||!cityPoint(from)||!cityPoint(to)||!['drive','border','vehicle_ferry','passenger_ferry'].includes(type)||!Number.isInteger(leg.minutes)||leg.minutes<1||leg.minutes>1440)throw Error('پیوستگی یا زمان مسیر معتبر نیست.');
    visited.add(routeAlternativeCity(to));legs.push({from,to,type,minutes:leg.minutes,...(Number.isFinite(leg.km)&&leg.km>=0?{km:leg.km}:{}),note:routeAlternativeText(leg.note,450)});cursor=to;elapsed+=leg.minutes;if(type==='drive')driving+=leg.minutes;
   }
   if(driving>cap||elapsed>1440)throw Error('مسیر با سقف رانندگی روزانه سازگار نیست.');
   if(routeAlternativeCity(row.from)!==routeAlternativeCity(legs[0].from)||routeAlternativeCity(row.city)!==routeAlternativeCity(cursor))throw Error('شهر شب‌مانی با مسیر سازگار نیست.');
   output.push({from:legs[0].from,city:cursor,legs});
  }
  if(required&&routeAlternativeCity(cursor)!==routeAlternativeCity(end))throw Error('مقصد مسیر معتبر نیست.');
  return output;
 };
 const outbound=parse(proposal.daily.outbound,context.origin,context.destination,true),inbound=parse(proposal.daily.inbound,context.destination,context.origin,context.round);
 const all=[...outbound,...inbound].flatMap(d=>d.legs),sameDay=available===1&&stay===1&&outbound.length===1&&inbound.length===1&&all.reduce((n,l)=>n+(l.type==='drive'?l.minutes:0),0)<=cap;
 if(!sameDay&&outbound.length+inbound.length+stay-1>available)throw Error('این مسیر در بازهٔ زمانی سفر و روزهای مقصد جا نمی‌شود.');
 const signature=routeAlternativeFingerprint(outbound.flatMap(d=>d.legs),inbound.flatMap(d=>d.legs));
 if(signature===routeAlternativeFingerprint(context.currentRoute?.outbound||[],context.currentRoute?.inbound||[],context.origin,context.destination))throw Error('این پیشنهاد همان مسیر فعلی است.');
 const places={};for(const [city,value] of Object.entries(proposal.places||{}).slice(0,30))if(value&&typeof value==='object')places[city]=Object.fromEntries(['sights','meals','stays'].map(key=>[key,Array.isArray(value[key])?value[key].slice(0,6).map(v=>routeAlternativeText(v)).filter(Boolean):[]]));
 const comparison={};
 for(const direction of ['outbound','inbound','previousOutbound','previousInbound']){
  const value=proposal.comparison?.[direction];
  if(value&&Number.isInteger(value.km)&&value.km>=0&&value.km<=50000&&Number.isInteger(value.minutes)&&value.minutes>=0&&value.minutes<=50000)comparison[direction]={km:value.km,minutes:value.minutes};
 }
 for(const key of ['addedOutbound','addedInbound'])comparison[key]=Array.isArray(proposal.comparison?.[key])?proposal.comparison[key].slice(0,30).map(city=>routeAlternativeText(city,100)).filter(Boolean):[];
 return {comparison,mode:'route',source:proposal.source==='openai'?'openai':'internal',title:routeAlternativeText(proposal.title,100)||'مسیر جایگزین',summary:routeAlternativeText(proposal.summary,700),daily:{outbound,inbound},places,signature};
}
export function normalizeRouteAlternatives(proposals,context){
 const result=[],seen=new Set();for(const proposal of Array.isArray(proposals)?proposals:[]){try{const next=normalizeRouteAlternative(proposal,context);if(seen.has(next.signature))continue;seen.add(next.signature);result.push(next);if(result.length===3)break;}catch{}}
 return result;
}
