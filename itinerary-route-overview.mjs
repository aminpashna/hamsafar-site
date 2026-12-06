import {alternativeRoadBatches} from './alternative-map-model.mjs';
import {roadGeometry} from './road-geometry.mjs';
// A generation guard keeps delayed geometry out of a different plan, day or live map.
export function createItineraryRouteOverview({route=roadGeometry,changed=()=>{}}={}){
 let generation=0;
 return {
  clear(){generation++;},
  show(model){
   const current=++generation,batches=alternativeRoadBatches(model.legs);
   const routes=[...batches.map(batch=>({...batch,sketch:true})),...model.legs.filter(leg=>leg.type!=='drive'&&leg.fromPoint&&leg.toPoint).map(leg=>({direction:leg.direction,points:[leg.fromPoint,leg.toPoint],nonRoad:true}))];
   let finished=0,complete=0;
   const publish=()=>changed({model,routes:routes.map(row=>({...row})),state:finished<batches.length?'loading':!batches.length?'overview':complete===batches.length?'ready':complete?'partial':'unavailable'});
   publish();
   batches.forEach((batch,index)=>{
    void Promise.resolve().then(()=>{if(current===generation)return route(batch.points);}).catch(()=>null).then(result=>{
     if(current!==generation)return;
     finished++;if(result?.points?.length>1){complete++;routes[index]={...batch,points:result.points,sketch:false};}
     publish();
    });
   });
  }
 };
}
