import {cityPoint} from './map-data.mjs';

const cache=new Map();
let queue=Promise.resolve();
let startedAt=0;

export function roadWaypoints(legs){
 const points=[];
 for(const {leg,transport,fromPoint,toPoint,point,fromGooglePlaceId,googlePlaceId} of legs){
  if(transport&&transport!=='road'||fromGooglePlaceId||googlePlaceId)return [];
  for(const [index,city] of leg.entries()){
   const target=index===0?fromPoint||cityPoint(city):toPoint||point||cityPoint(city);
   if(!target)return [];
   if(target.join(',')!==points.at(-1)?.join(','))points.push(target);
  }
 }
 return points;
}
export function roadGeometry(points,{destination}={}){
 if(points.length<(destination?1:2)||points.length>25)return Promise.resolve(null);
 const coordinates=JSON.stringify({points,destination});
 if(cache.has(coordinates))return cache.get(coordinates);
 const request=queue.then(async()=>{
  const delay=1050-(Date.now()-startedAt);
  if(delay>0)await new Promise(resolve=>setTimeout(resolve,delay));
  startedAt=Date.now();
  const response=await fetch('/api/road-geometry',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({points,destination}),signal:AbortSignal.timeout(24000)
  });
  if(!response.ok)throw new Error('Routing unavailable');
  const route=await response.json();
  if(!Array.isArray(route.points)||route.points.length<2||!route.points.every(point=>Array.isArray(point)&&point.length===2&&point.every(Number.isFinite)))throw new Error('No route');
  return route;
 }).catch(()=>{cache.delete(coordinates);return null;});
 queue=request;
 if(cache.size>=32)cache.delete(cache.keys().next().value);
 cache.set(coordinates,request);
 return request;
}
