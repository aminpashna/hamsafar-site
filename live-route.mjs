import {cityPoint} from './map-data.mjs';
import {validNarrationFix} from './narration-core.mjs';
import {routeProgress} from './navigation-progress.mjs';

export function validLiveFix(fix,now=Date.now()){
 return !!fix&&Array.isArray(fix.point)&&fix.point.length===2&&validNarrationFix({latitude:fix.point[0],longitude:fix.point[1],accuracy:fix.accuracy},fix.timestamp,now);
}
export function liveWaypoints(point,entries,stepIndex=0){
 const current=entries[stepIndex];
 if(!current)return [];
 const explicit=Array.isArray(current.point)?current.point:typeof current.map==='string'&&/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(current.map)?current.map.split(',').map(Number):null;
 const target=explicit??(!current.leg&&cityPoint(current.map));
 if(target?.length===2&&target.every(Number.isFinite)&&Math.abs(target[0])<=90&&Math.abs(target[1])<=180)return [point,target];
 if(!current.leg||current.transport&&current.transport!=='road')return [];
 const destination=cityPoint(current.leg[1]);
 return destination&&destination.join(',')!==point.join(',')?[point,destination]:[];
}
export function liveMapLink(day,entry,fix,now=Date.now()){
 const destination=entry.point?.join(',')??(entry.leg&&(!entry.transport||entry.transport==='road')?entry.leg[1]:entry.map??day.city);
 const params=new URLSearchParams({api:'1',destination,travelmode:entry.transport==='walking'?'walking':'driving'});
 if(entry.googlePlaceId){params.set('destination_place_id',entry.googlePlaceId);params.set('destination','مکان انتخاب‌شده');}
 if(validLiveFix(fix,now))params.set('origin',fix.point.join(','));
 // Without a fix Google Maps asks for the device location; never substitute the origin city.
 return 'https://www.google.com/maps/dir/?'+params;
}
export function googleNavigationLink(day,entry,fix,now=Date.now()){
 const url=new URL(liveMapLink(day,entry,fix,now));
 url.searchParams.set('dir_action','navigate');
 return url.href;
}
function movedKM(a,b){
 const r=n=>n*Math.PI/180;
 const h=Math.sin(r(a[0]-b[0])/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(r(a[1]-b[1])/2)**2;
 return 12742*Math.asin(Math.min(1,Math.sqrt(h)));
}

export class LiveRoadRoute{
 constructor({route,changed=()=>{},now=Date.now,minInterval=15000,refreshAfter=0}){Object.assign(this,{route,changed,now,minInterval,refreshAfter});this.revision=0;this.active=false;}
 start(entries,stepIndex=0,city=''){
  this.stop();this.active=true;this.entries=entries;this.stepIndex=stepIndex;this.city=city;
  this.changed({state:'waiting'});
 }
 stop(){this.active=false;this.fix=null;this.lastRoute=null;this.pending=null;this.lastPoint=null;this.lastAt=0;this.retryAt=0;this.revision++;}
 pause(){this.fix=null;this.pending=null;this.lastRoute=null;this.lastPoint=null;this.retryAt=0;this.revision++;if(this.active)this.changed({state:'waiting'});}
 stage(entries,stepIndex,city=''){
  if(!this.active||this.entries===entries&&this.stepIndex===stepIndex)return;
  this.entries=entries;this.stepIndex=stepIndex;this.city=city;this.revision++;this.pending=null;this.lastRoute=null;this.lastPoint=null;this.retryAt=0;
  this.changed({state:'waiting'});
  if(validLiveFix(this.fix,this.now()))this.update(this.fix);
 }
 update(fix){
  if(!this.active||!validLiveFix(fix,this.now()))return false;
  this.fix={...fix,point:[...fix.point]};
  if(this.now()<this.retryAt)return true;
  if(this.pending)return true;
  if(this.lastPoint&&this.now()-this.lastAt<this.minInterval)return true;
  const progress=routeProgress(this.lastRoute,fix.point),offRoute=progress&&progress.offRoadMeters>Math.max(70,fix.accuracy*2);
  if(this.lastPoint&&!offRoute&&movedKM(this.lastPoint,fix.point)<.2&&(!this.refreshAfter||this.now()-this.lastAt<this.refreshAfter))return true;
  const points=liveWaypoints(fix.point,this.entries,this.stepIndex);
  const target=this.entries[this.stepIndex]?.map;
  const placeId=this.entries[this.stepIndex]?.googlePlaceId;
  const destination=placeId?{placeId}:points.length<2&&typeof target==='string'&&target.trim()?{query:target,city:this.city}:null;
  if(points.length<2&&!destination){this.changed({state:'position',point:fix.point});return true;}
  const revision=++this.revision;
  this.lastPoint=[...fix.point];this.lastAt=this.now();this.pending=revision;
  this.changed({state:'routing',origin:fix.point});
  const routePoints=points.length?points:[fix.point];
  Promise.resolve().then(()=>this.route(routePoints,{destination,...(this.entries[this.stepIndex]?.transport==='walking'?{travelMode:'WALK'}:{})})).catch(()=>null).then(route=>{
   if(!this.active||revision!==this.revision)return;
   this.pending=null;this.lastRoute=route;
   this.changed(route?{state:'ready',route,origin:routePoints[0]}:{state:'unavailable',origin:routePoints[0]});
   if(!route){this.lastPoint=null;this.retryAt=this.now()+15000;}
  });
  return true;
 }
}
