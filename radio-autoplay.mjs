export const radioStartDelay=5000;
// Start from the explicit travel action; GPS availability does not gate audio.
export class RadioStartTimer{
 constructor({delay=radioStartDelay,schedule=(fn,ms)=>setTimeout(fn,ms),clear=id=>clearTimeout(id),onStart=()=>{}}={}){Object.assign(this,{delay,schedule,clear,onStart});this.revision=0;this.stop();}
 cancel(){if(this.timer!=null)this.clear(this.timer);this.timer=null;this.revision++;}
 stop(){this.cancel();this.active=false;this.step=null;}
 start(step){this.stop();this.active=true;this.stage(step);}
 stage(step){
  if(step?.key===this.step?.key&&!!step?.travel===!!this.step?.travel)return;
  this.cancel();this.step=step?{...step}:null;
  if(!this.active||!this.step?.travel||!this.step.key)return;
  const scope=this.step,revision=this.revision;
  this.timer=this.schedule(()=>{if(!this.active||revision!==this.revision||this.step!==scope)return;this.timer=null;this.onStart({...scope});},this.delay);
 }
}
export function defaultRadioQueues(catalog,tracks=[]){
 const queues=[];
 if(catalog?.station?.enabled&&catalog.station.streamURL)queues.push([{id:'hamsafar-live',title:catalog.station.title||'رادیو همسفر',url:catalog.station.streamURL,live:true}]);
 const archive=(catalog?.episodes??[]).filter(e=>e.url).map(e=>({...e,id:'archive:'+e.id}));if(archive.length)queues.push(archive);
 if(tracks.length)queues.push(tracks.map(t=>({...t,local:true})));
 return queues;
}
