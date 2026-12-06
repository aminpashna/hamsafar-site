import {cityPoint} from './map-data.mjs';

export function numberedMapStops(days){
 const stops=new Map();
 for(const [dayIndex,{day,entries}] of days.entries()){
  const movements=(entries??[]).filter(e=>e.leg?.length===2);
  const candidates=movements.length?movements.flatMap(e=>[
   {city:e.leg[0],point:e.fromGooglePlaceId?null:e.fromPoint||cityPoint(e.leg[0])},
   {city:e.leg[1],point:e.googlePlaceId?null:e.toPoint||e.point||cityPoint(e.leg[1])}
  ]):[day.from,day.city,day.returnTo].filter(Boolean).map(city=>({city,point:cityPoint(city)}));
  for(const {city,point} of candidates){
   if(!point)continue;
   const key=point.join(',');
   if(!stops.has(key))stops.set(key,{city,point,number:stops.size+1,dayIndex});
  }
 }
 return [...stops.values()];
}

export function dailyMapPlan({day,entries=[]}){
 const legs=entries.filter(entry=>entry.leg?.length===2);
 const cities=legs.length?legs.flatMap(entry=>entry.leg):[day.from,day.city,day.returnTo];
 const points=legs.length?legs.flatMap(e=>[e.fromGooglePlaceId?null:e.fromPoint||cityPoint(e.leg[0]),e.googlePlaceId?null:e.toPoint||e.point||cityPoint(e.leg[1])]).filter((p,i,list)=>p&&(i===0||p.join(',')!==list[i-1]?.join(','))):cities.filter((city,index)=>city&&city!==cities[index-1]).map(cityPoint).filter(Boolean);
 const times=legs.map(entry=>entry.length);
 const minutes=times.filter(Number.isFinite).reduce((sum,time)=>sum+time,0);
 const places=entries.filter(entry=>!entry.leg&&entry.kind!=='arrival'&&
  (entry.googlePlaceId||entry.map||entry.kind==='visit'||entry.name));
 return {legs,points,minutes,hasTime:times.some(Number.isFinite),incompleteTime:times.some(time=>!Number.isFinite(time)),places};
}
