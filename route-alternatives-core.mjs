import {assignMappedOvernights} from './planner-stays.mjs';
import {routeAlternativeContext,normalizeRouteAlternative} from './route-alternatives-model.mjs';
import {buildTrip} from './roadtrip-data.mjs';
import {schedule,cityGuide} from './travel-guide.mjs';
import {isMajorRoadCity} from './map-data.mjs';
import {beginItineraryEdit,finishItineraryEdit} from './itinerary-editor-core.mjs';
export function applyRouteAlternative(snapshot,days,proposal,mappedRoster=[]){
 const context=routeAlternativeContext(snapshot,days),checked=normalizeRouteAlternative(proposal,context),source=structuredClone(snapshot),prefs=context.preferences;
 if(context.transport!=='road')throw Error('بازطراحی مسیر برای سفرهای جاده‌ای فعال است.');
 const outbound=checked.daily.outbound.flatMap(d=>d.legs).slice(0,-1).map(l=>l.to),inbound=checked.daily.inbound.flatMap(d=>d.legs).slice(0,-1).map(l=>l.to),daily=structuredClone(checked.daily),count=(Date.parse(context.end)-Date.parse(context.start))/86400000+1;
 // Spend extra travel days in cities along the measured path before extending existing stays.
 while(daily.outbound.length+daily.inbound.length+Number(prefs.destinationDays)-1<count){
  const nightCounts=new Map();for(const row of [...daily.outbound,...daily.inbound])nightCounts.set(row.city,(nightCounts.get(row.city)||0)+1);
  const boundaries=[];for(const direction of ['outbound','inbound'])for(const [di,row] of daily[direction].entries())for(let at=1;at<row.legs.length;at++){
   const before=row.legs[at-1],after=row.legs[at],city=before.to;if(before.type!=='drive'||after.type!=='drive'||[context.origin,context.destination].includes(city))continue;
   const score=Number(isMajorRoadCity(city))*100+Number(!!cityGuide(city))*50-(nightCounts.get(city)||0)*80-Math.abs(row.legs.length/2-at);
   boundaries.push({direction,di,at,score});
  }
  boundaries.sort((a,b)=>b.score-a.score);const best=boundaries[0];if(!best)break;
  const rows=daily[best.direction],row=rows[best.di],left=row.legs.slice(0,best.at),right=row.legs.slice(best.at);
  rows.splice(best.di,1,{from:left[0].from,city:left.at(-1).to,legs:left},{from:right[0].from,city:right.at(-1).to,legs:right});
 }
 const data={...source.input,...source.data,...prefs,origin:context.origin,destination:context.destination,start:context.start,end:context.end,tripType:context.round?'round':'oneway',transport:'road',outbound,inbound,routeDays:daily,routeStages:[],readyPackage:'',autoRoute:'',stopMode:'auto',returnMode:context.round&&JSON.stringify(inbound)!==JSON.stringify([...outbound].reverse())?'different':'same'};
 let plan=buildTrip(data);
 // Extra available days extend an intermediate stay, preserving all destination days and both dates.
 while(plan.length<count){const counts=new Map();for(const day of plan)counts.set(day.city,(counts.get(day.city)||0)+1);const candidates=plan.map((d,i)=>({day:d,index:i})).filter(({day:d})=>d.city!==context.origin&&d.city!==context.destination&&!d.finishing&&!d.reserve).sort((a,b)=>counts.get(a.day.city)-counts.get(b.day.city));const at=candidates[0]?.index??-1;if(at<0){plan.unshift({from:context.origin,city:context.origin,reserve:true,title:'زمان آزاد پیش از حرکت'});}else{const city=plan[at].city;plan.splice(at+1,0,{from:city,city,night:true,title:'گشت و اقامت در '+city});}}
 const departureMinutes=prefs.departure.split(':').reduce((n,v,i)=>n+Number(v)*(i?1:60),0),seen=new Map();
 plan=plan.map((day,i)=>({...day,...(day.transitOnly&&!day.finishing&&(day.legs||[]).reduce((n,l)=>n+l.minutes,0)<=Math.min(420,1440-departureMinutes-180)?{transitOnly:false}:{}),date:new Date(Date.parse(context.start)+i*86400000).toISOString().slice(0,10),night:i<plan.length-1,places:checked.places[day.city]}));
 assignMappedOvernights(plan,mappedRoster,prefs.lodging);
 const canonical=plan.map(day=>{const index=seen.get(day.city)||0;seen.set(day.city,index+1);const entries=schedule(day,prefs.departure,index,prefs.pace||'balanced',{...source.request?.preferences,...prefs},{...source.request?.group,party:prefs.party});
  if(entries.some(e=>Number.isFinite(e.minute)&&e.minute+(e.length||0)>1440))throw Error('زمان فعالیت‌های این مسیر از پایان روز می‌گذرد؛ مسیر دیگری انتخاب کن.');
  return {day,entries};});
 source.plan=plan;source.data=data;source.input={...source.input,...prefs,origin:context.origin,destination:context.destination,start:context.start,end:context.end,transport:'road',tripType:data.tripType,stopMode:'auto',readyPackage:'',outbound:outbound.join('، '),inbound:inbound.join('، '),returnMode:data.returnMode};
 source.request={...source.request,route:{...source.request?.route,origin:context.origin,destination:context.destination,tripType:data.tripType,transport:'road',outbound,inbound,returnMode:data.returnMode},timing:{...source.request?.timing,start:context.start,end:context.end,days:count,maxDrivingHours:Number(prefs.hours)}};
 source.transport={out:'road',back:'road',via:''};source.road=true;source.selectedStops='مسیر تازه · رفت: '+outbound.join('، ')+(context.round?' · برگشت: '+inbound.join('، '):'');
 const draft=beginItineraryEdit(source,canonical),next=finishItineraryEdit(draft);next.editMethod='ai-route';next.routeRevision={title:checked.title,summary:checked.summary};
 if(next.manualDraft)next.manualDraft.details={...next.manualDraft.details,origin:context.origin,destination:context.destination,transport:'road',hours:prefs.hours,tripType:data.tripType};
 return next;
}
