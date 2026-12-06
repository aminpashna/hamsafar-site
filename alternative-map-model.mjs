import {cityPoint} from './map-data.mjs';
const validPoint=point=>Array.isArray(point)&&point.length===2&&point.every(Number.isFinite)&&Math.abs(point[0])<=90&&Math.abs(point[1])<=180;
export const itineraryRouteColors={outbound:'#176b60',inbound:'#ce6f28'};
export function itineraryMapPlan(days,context={}){
 return alternativeMapPlan({data:context,plan:days.map(row=>row.day),sharedEntries:days.map(row=>row.entries)});
}
export function alternativeMapPlan(snapshot){
 const data={...snapshot.input,...snapshot.data},plan=snapshot.plan||[];
 const origin=data.origin||plan[0]?.from,destination=data.destination||plan.find(day=>day.city!==origin)?.city;
 const destinationPoint=cityPoint(destination),same=(a,b)=>a===b||!!cityPoint(a)&&cityPoint(a)?.join(',')===cityPoint(b)?.join(',');
 const legs=[],stops=new Map(),unmapped=new Set();let reached=false;
 const addStop=(city,point,day)=>{
  if(!validPoint(point)){if(city)unmapped.add(city);return;}
  const key=point.join(',');if(!stops.has(key))stops.set(key,{city,point:[...point],number:stops.size+1,days:[],origin:same(city,origin),destination:same(city,destination)});
  const stop=stops.get(key);if(!stop.days.includes(day+1))stop.days.push(day+1);
 };
 for(const [index,day] of plan.entries()){
  const entries=snapshot.sharedEntries?.[index]||[];
  const movements=entries.filter(entry=>entry.leg?.length===2),used=new Set();
  const movementLeg=entry=>({from:entry.leg[0],to:entry.leg[1],type:!entry.transport||entry.transport==='road'?'drive':entry.transport,fromPoint:entry.fromPoint,toPoint:entry.toPoint||entry.point,fromGooglePlaceId:entry.fromGooglePlaceId,googlePlaceId:entry.googlePlaceId});
  const raw=day.legs?.length?[...day.legs,...(day.returnLegs||[])].map(leg=>{
   const match=movements.findIndex((entry,i)=>!used.has(i)&&entry.leg[0]===leg.from&&entry.leg[1]===leg.to);
   if(match<0)return leg;used.add(match);
   const movement=movementLeg(movements[match]);return {...leg,...Object.fromEntries(Object.entries(movement).filter(([,value])=>value!==undefined)),type:leg.type&&leg.type!=='drive'?leg.type:movement.type};
  }):movements.map(movementLeg);
  if(!raw.length){for(const city of [day.from,day.city].filter(Boolean))addStop(city,cityPoint(city),index);continue;}
  for(const leg of raw){
   const from=validPoint(leg.fromPoint)?leg.fromPoint:leg.fromGooglePlaceId?null:cityPoint(leg.from),to=validPoint(leg.toPoint)?leg.toPoint:leg.googlePlaceId?null:cityPoint(leg.to);
   addStop(leg.from,from,index);addStop(leg.to,to,index);
   legs.push({from:leg.from,to:leg.to,fromPoint:from,toPoint:to,type:leg.type||'drive',direction:reached?'inbound':'outbound'});
   if(same(leg.to,destination)||destinationPoint&&validPoint(to)&&to.join(',')===destinationPoint.join(','))reached=true;
  }
 }
 return {origin,destination,stops:[...stops.values()],legs,unmapped:[...unmapped]};
}
// Requests keep direction, transport boundaries, missing points and the 25-waypoint provider limit.
export function alternativeRoadBatches(legs){
 const batches=[];let current=null;
 for(const leg of legs){
  if(leg.type!=='drive'||!validPoint(leg.fromPoint)||!validPoint(leg.toPoint)){current=null;continue;}
  if(!current||current.direction!==leg.direction||current.points.at(-1).join(',')!==leg.fromPoint.join(',')){
   current={direction:leg.direction,points:[[...leg.fromPoint]]};batches.push(current);
  }
  if(current.points.length===25){current={direction:leg.direction,points:[[...current.points.at(-1)]]};batches.push(current);}
  if(current.points.at(-1).join(',')!==leg.toPoint.join(','))current.points.push([...leg.toPoint]);
 }
 return batches.filter(batch=>batch.points.length>1);
}
