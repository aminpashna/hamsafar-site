import {cityPoint} from './map-data.mjs';
const clone=x=>structuredClone(x);
export const routePoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
export const routeMinute=(clock,day=0)=>{const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(clock||'');return m&&Number.isInteger(Number(day))&&Number(day)>=0&&Number(day)<=6?Number(m[1])*60+Number(m[2])+Number(day)*1440:null;};
export const routeClock=minute=>[Math.floor(minute%1440/60),minute%60].map(x=>String(x).padStart(2,'0')).join(':');
const uid=()=>crypto.randomUUID();
const node=(label,extra={})=>({id:uid(),label:label||'',notes:'',arrival:'',departure:'',arrivalDay:0,departureDay:0,kind:'rest',...extra});
function endpoint(stop,from=false){const key=from?'from':'to',point=stop[key+'Point']||(!from?stop.point:null),id=stop[from?'fromGooglePlaceId':'googlePlaceId'];return {label:stop[key]||'',...(routePoint(point)?{point:clone(point)}:{}),...(id?{googlePlaceId:id}:{}),notes:from?'':stop.destinationNotes||''};}
export function readDailyRoute(draft,date){
 const stops=draft.days[date]||[],drives=stops.filter(s=>s.kind==='drive'&&s.from&&s.to),saved=draft.dayRoutes?.[date];
 const groupId=saved?.id||drives.find(s=>s.routeGroup)?.routeGroup;
 const grouped=groupId&&stops.some(s=>s.routeGroup===groupId)?stops.filter(s=>s.routeGroup===groupId):drives.slice(0,1);
 const movements=grouped.filter(s=>s.kind==='drive'&&s.from&&s.to);
 if(movements.length){
  const warnings=[];const first=movements[0],nodes=[node(first.from,{...endpoint(first,true),departure:first.time||'08:00',departureDay:Number(first.dayOffset)||0,notes:first.originNotes||'',nextNotes:first.notes||'',id:first.fromNodeId||uid()})];
  movements.forEach((s,i)=>{
   const start=routeMinute(s.time,s.dayOffset),end=start===null?null:start+(Number(s.duration)||0),activity=grouped.find(x=>x.kind!=='drive'&&x.routeNodeId===s.toNodeId),next=movements[i+1];
   const pauseStart=activity?routeMinute(activity.time,activity.dayOffset):null,pauseEnd=pauseStart!==null&&Number(activity.duration)>0?pauseStart+Number(activity.duration):null;
   if(activity&&(pauseStart!==end||pauseEnd!==routeMinute(next?.time,next?.dayOffset)))warnings.push('زمان توقف و حرکتِ مجاور در برنامه یکسان نیست؛ ساعت‌های رسیدن و خروج را پیش از اعمال بررسی کن.');
   nodes.push(node(s.to,{...endpoint(s),id:s.toNodeId||uid(),arrival:pauseStart!==null?routeClock(pauseStart):end===null?'':routeClock(end),arrivalDay:pauseStart!==null?Math.floor(pauseStart/1440):end===null?0:Math.floor(end/1440),departure:pauseEnd!==null?routeClock(pauseEnd):next?.time||'',departureDay:pauseEnd!==null?Math.floor(pauseEnd/1440):Number(next?.dayOffset)||0,notes:activity?.notes||s.destinationNotes||'',kind:activity?.kind||'rest',nextNotes:next?.notes||'',...(activity?{activity:clone(activity),label:activity.place||s.to,...(activity.point?{point:clone(activity.point)}:{}),...(activity.googlePlaceId?{googlePlaceId:activity.googlePlaceId}:{})}:{})}));
  });
  return {id:groupId||uid(),date,transport:first.transport||draft.details.transport||'road',nodes,warnings:[...new Set(warnings)],sourceIds:grouped.map(s=>s.id).filter(Boolean),sourceIndices:grouped.map(s=>stops.indexOf(s))};
 }
 const previous=new Date(Date.parse(date)-86400000).toISOString().slice(0,10),from=draft.daySettings?.[date]?.from||draft.daySettings?.[previous]?.city||draft.details.origin||'',to=draft.daySettings?.[date]?.city||draft.details.destination||'';
 return {id:saved?.id||uid(),date,transport:draft.details.transport||'road',nodes:[node(from,{departure:'08:00'}),node(to,{arrival:'12:00'})],sourceIds:[],sourceIndices:[]};
}
export function setDailyRoutePlace(n,choice){
 for(const key of ['point','googlePlaceId'])delete n[key];
 if(n.activity)for(const key of ['point','googlePlaceId','venueId','venueChoices','reservationId','reservationCode'])delete n.activity[key];
 n.label=String(choice.label||'').trim();if(choice.point){if(!routePoint(choice.point))throw Error('مختصات معتبر نیست.');n.point=clone(choice.point);}if(choice.googlePlaceId)n.googlePlaceId=choice.googlePlaceId;
}
export function distributeRouteTimes(route){
 const nodes=route.nodes,start=routeMinute(nodes[0].departure,nodes[0].departureDay),end=routeMinute(nodes.at(-1).arrival,nodes.at(-1).arrivalDay);
 if(start===null||end===null||end<=start)throw Error('ساعت شروع و پایان مسیر را درست وارد کن؛ برای عبور از نیمه‌شب، روز زمان را تغییر بده.');
 const pauses=nodes.slice(1,-1).map(n=>{const a=routeMinute(n.arrival,n.arrivalDay),d=routeMinute(n.departure,n.departureDay);return a!==null&&d!==null&&d>a?d-a:30;}),available=end-start-pauses.reduce((a,b)=>a+b,0),legs=nodes.length-1;
 if(available<legs)throw Error('زمان مسیر برای حرکت و توقف‌ها کافی نیست. پایان را دیرتر یا توقف‌ها را کوتاه‌تر کن.');
 let cursor=start;nodes.forEach((n,i)=>{if(!i)return;const duration=Math.floor(available/legs)+(i<=available%legs?1:0);cursor+=duration;n.arrival=routeClock(cursor);n.arrivalDay=Math.floor(cursor/1440);if(i<nodes.length-1){cursor+=pauses[i-1];n.departure=routeClock(cursor);n.departureDay=Math.floor(cursor/1440);}});return route;
}
export function dailyRouteStages(route){
 const {nodes}=route;if(!nodes||nodes.length<2||nodes.length>24)throw Error('مسیر باید مبدأ، مقصد و حداکثر ۲۲ توقف داشته باشد.');
 if(!['road','walking','plane','train','bus','ferry','ship'].includes(route.transport))throw Error('روش حرکت معتبر نیست.');
 if(nodes.some(n=>!n.label?.trim()))throw Error('نام مبدأ، مقصد و همهٔ توقف‌ها را وارد کن.');
 if(nodes.some(n=>n.point&&!routePoint(n.point)))throw Error('مختصات معتبر نیست.');
 const result=[];
 for(let i=1;i<nodes.length;i++){
  const from=nodes[i-1],to=nodes[i],start=routeMinute(from.departure,from.departureDay),end=routeMinute(to.arrival,to.arrivalDay);
  if(start===null||end===null||end<=start)throw Error('ساعت پایان هر بخش حرکت باید بعد از شروع آن باشد؛ ساعت توقف‌ها را هم کامل کن.');
  result.push({id:route.id+'-drive-'+from.id+'-'+to.id,routeGroup:route.id,fromNodeId:from.id,toNodeId:to.id,kind:'drive',place:'حرکت از '+from.label+' به '+to.label,from:from.label,to:to.label,time:from.departure,dayOffset:Number(from.departureDay)||0,endTime:to.arrival,endDayOffset:Number(to.arrivalDay)||0,duration:String(end-start),notes:from.nextNotes||'',...(i===1?{originNotes:from.notes||''}:{}),destinationNotes:i===nodes.length-1?to.notes||'':'',transport:route.transport==='ship'?'ferry':route.transport,...(from.point?{fromPoint:clone(from.point)}:{}),...(from.googlePlaceId?{fromGooglePlaceId:from.googlePlaceId}:{}),...(to.point?{point:clone(to.point),toPoint:clone(to.point)}:{}),...(to.googlePlaceId?{googlePlaceId:to.googlePlaceId}:{}),placeCity:to.activity?.placeCity||''});
  if(i<nodes.length-1){
   const departure=routeMinute(to.departure,to.departureDay);if(departure===null||departure<=end)throw Error('برای هر توقف، ساعت خروج باید بعد از ساعت رسیدن باشد.');
   result.push({...to.activity,id:to.activity?.id||route.id+'-stop-'+to.id,routeGroup:route.id,routeNodeId:to.id,kind:to.kind||'rest',place:to.label,time:to.arrival,dayOffset:Number(to.arrivalDay)||0,duration:String(departure-end),endTime:to.departure,endDayOffset:Number(to.departureDay)||0,notes:to.notes||'',...(to.point?{point:clone(to.point)}:{}),...(to.googlePlaceId?{googlePlaceId:to.googlePlaceId}:{})});
  }
 }
 return result;
}
export function applyDailyRoute(draft,date,route){
 if(route.date!==date||!draft.days[date])throw Error('روز انتخابی معتبر نیست.');
 const stages=dailyRouteStages(route),next=clone(draft),old=next.days[date],ids=new Set(route.sourceIds),indices=new Set(route.sourceIndices||[]);
 const replace=(s,i)=>s.routeGroup===route.id||s.id&&ids.has(s.id)||!s.id&&indices.has(i);
 const first=old.findIndex(replace),before=old.slice(0,first<0?0:first).filter((s,i)=>!replace(s,i)),after=old.slice(first<0?0:first).filter((s,i)=>!replace(s,(first<0?0:first)+i));
 next.days[date]=[...before,...stages,...after];next.daySettings??={};next.daySettings[date]={...next.daySettings[date],from:cityPoint(route.nodes[0].label)?route.nodes[0].label:next.daySettings[date]?.from||next.details.origin,city:cityPoint(route.nodes.at(-1).label)?route.nodes.at(-1).label:next.daySettings[date]?.city||next.details.destination};next.dayRoutes??={};next.dayRoutes[date]={id:route.id};return next;
}
export function routeMapPoints(route){return route.nodes.map(n=>n.googlePlaceId?null:n.point||cityPoint(n.label));}
export function dailyRouteRequest(route){
 const reference=n=>n.googlePlaceId?{placeId:n.googlePlaceId}:n.point?{point:n.point}:{query:n.label};
 return {points:[],origin:reference(route.nodes[0]),stops:route.nodes.slice(1).map(reference),travelMode:route.transport==='walking'?'WALK':'DRIVE',traffic:false};
}
