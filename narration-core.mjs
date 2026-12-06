import {cityPoint,locationKey} from './map-data.mjs';

export const narrationKey=city=>cityPoint(city)?.join(',')??locationKey(city);
export function routeCities(days){
 const seen=new Set(),result=[];
 for(const {day,entries=[]} of days){
  const cities=[day.from,...entries.flatMap(entry=>entry.leg??[]),day.city];
  for(const city of cities){
   if(!city||entries.some(e=>e.routeGroup)&&!cityPoint(city))continue;
   const key=narrationKey(city);
   if(!seen.has(key)){seen.add(key);result.push(city);}
  }
 }
 return result;
}
export function cityDistance(coords,city){
 const point=cityPoint(city);
 if(!point)return Infinity;
 const r=n=>n*Math.PI/180;
 const h=Math.sin(r(coords.latitude-point[0])/2)**2+Math.cos(r(coords.latitude))*Math.cos(r(point[0]))*Math.sin(r(coords.longitude-point[1])/2)**2;
 return 12742*Math.asin(Math.min(1,Math.sqrt(h)));
}
export function validNarrationFix(coords,timestamp,now=Date.now()){
 return !!coords&&[coords.latitude,coords.longitude,coords.accuracy,timestamp].every(Number.isFinite)&&
  Math.abs(coords.latitude)<=90&&Math.abs(coords.longitude)<=180&&coords.accuracy>=0&&coords.accuracy<=100&&
  timestamp>=now-15000&&timestamp<=now+5000;
}

// Reserving before an async prepare/play protects against GPS jitter and concurrent callbacks.
export class CityArrivalNarrator{
 constructor({ready,prepare,play,notice=()=>{},save=()=>{},now=Date.now}){
  Object.assign(this,{ready,prepare,play,notice,save,now});this.consumed=new Set();this.attempting=new Set();this.stage=null;
 }
 reset(consumed=[]){this.stage=null;this.pending=null;this.fix=null;this.consumed=new Set(consumed);this.attempting.clear();this.failed=new Set();}
 setStage(stage,city){
  if(this.stage!==stage||this.city!==city){this.pending=null;this.fix=null;}
  this.stage=stage;this.city=city;
 }
 stop(){this.setStage(null,null);}
 update(coords,timestamp){
  this.fix={coords,timestamp};
  if(!this.eligible()||this.consumed.has(this.stage)||this.failed?.has(this.stage)||this.attempting.has(this.stage)||this.pending)return;
  const stage=this.stage,city=this.city,ready=this.ready(city);
  if(ready){this.attempt(stage,city,ready);return;}
  const token={stage,city};this.pending=token;
  this.notice('preparing',city);
  Promise.resolve().then(()=>this.prepare(city)).then(result=>{
   if(this.pending!==token)return;
   this.pending=null;
   if(this.stage===stage&&this.eligible())this.attempt(stage,city,result);
  }).catch(()=>{
   if(this.pending===token){this.pending=null;this.failed??=new Set();this.failed.add(stage);this.notice('error',city);}
  });
 }
 eligible(){return !!this.stage&&!!this.city&&!!this.fix&&validNarrationFix(this.fix.coords,this.fix.timestamp,this.now())&&cityDistance(this.fix.coords,this.city)<=10;}
 attempt(stage,city,result){
  if(this.consumed.has(stage)||this.attempting.has(stage))return;
  this.attempting.add(stage);
  // One automatic attempt per stage; a blocked browser gets an explicit manual control.
  this.consumed.add(stage);this.save([...this.consumed]);
  Promise.resolve(this.play(city,result)).then(()=>{
   if(this.stage===stage)this.notice('playing',city);
  }).catch(()=>{
   if(this.stage===stage)this.notice('manual',city);
  }).finally(()=>this.attempting.delete(stage));
 }
 manualPlayed(){if(this.stage){this.consumed.add(this.stage);this.save([...this.consumed]);}}
}

export class CityNarrationQueue{
 constructor(load,changed=()=>{}){this.load=load;this.changed=changed;this.records=new Map();this.tasks=[];this.running=false;}
 peek(city){return this.records.get(narrationKey(city));}
 ensure(city){
  const key=narrationKey(city),existing=this.records.get(key);
  if(existing?.state==='ready')return Promise.resolve(existing);
  if(existing?.promise)return existing.promise;
  const record={city,state:'preparing'};
  record.promise=new Promise((resolve,reject)=>this.tasks.push({key,city,resolve,reject}));
  this.records.set(key,record);this.changed(city,record);
  void this.drain();return record.promise;
 }
 async drain(){
  if(this.running)return;this.running=true;
  try{while(this.tasks.length){
   const {key,city,resolve,reject}=this.tasks.shift();
   try{const result=await this.load(city);this.records.set(key,result);this.changed(city,result);resolve(result);}
   catch(error){const result={city,state:'error',text:error.record?.text??'',sources:error.record?.sources??[],error:error.message};this.records.set(key,result);this.changed(city,result);reject(error);}
  }}finally{this.running=false;}
 }
}
