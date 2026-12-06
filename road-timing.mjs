export class RoadRoutingError extends Error {
 constructor(message,{field,status=422}={}){
  super(message);
  this.field=field;
  this.status=status;
 }
}
const roadNumber=new Intl.NumberFormat('fa-IR');

export function splitMeasuredRoad(legs,cap,canStay=()=>true,preferStay=()=>false){
 const next=Array(legs.length+1).fill(-1);
 const remaining=Array(legs.length+1).fill(Infinity);
 remaining[legs.length]=0;
 const preferred=Array(legs.length+1).fill(0);
 for(let first=legs.length-1;first>=0;first--){
  let driving=0,elapsed=0;
  for(let last=first;last<legs.length;last++){
   const leg=legs[last];
   if(leg.type==='drive')driving+=leg.minutes;
   elapsed+=leg.minutes;
   if(driving>cap||elapsed>1440)break;
   const boundary=last+1;
   if(boundary<legs.length&&!canStay(leg.to))continue;
   const days=remaining[boundary]+1;
   const score=preferred[boundary]+Number(boundary<legs.length&&preferStay(leg.to));
   if(Number.isFinite(days)&&(days<remaining[first]||days===remaining[first]&&score>=preferred[first])){
    preferred[first]=score;
    remaining[first]=days;
    next[first]=boundary;
   }
  }
 }
 if(!Number.isFinite(remaining[0])){
  const limit=roadNumber.format(cap/60);
  throw new RoadRoutingError('برای مسیر «'+legs[0].from+' تا '+legs.at(-1).to+'» با سقف '+limit+' ساعت رانندگی روزانه، تقسیم مسیر به روزهای سفر ممکن نشد. مسیر یا سقف رانندگی روزانه را تغییر بده.',{field:'hours'});
 }
 const days=[];
 for(let first=0;first<legs.length;first=next[first]){
  const dayLegs=legs.slice(first,next[first]);
  days.push({from:dayLegs[0].from,city:dayLegs.at(-1).to,legs:dayLegs});
 }
 return days;
}
