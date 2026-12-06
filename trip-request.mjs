import {destinations,normalize,parsePrompt} from './planner.mjs';
import {priorityOptions} from './plan-chat.mjs';

const text=value=>typeof value==='string'?value.trim():'';
function positive(value){
 const number=Number(normalize(String(value??'').trim()));
 return Number.isFinite(number)&&number>0?number:null;
}
const list=value=>text(value).split(/[,،\n]/u).map(item=>item.trim()).filter(Boolean);
const matches=(a,b)=>normalize(a).trim()===normalize(b).trim();

export function tripRequest(fields,profile={}){
 const original={...fields};
 const priority=text(fields.priorityNotes);
 const description=text(fields.prompt);
 const notes=text(fields.notes);
 const written=parsePrompt(description+' '+notes);
 const preferred=parsePrompt(priority);
 const overrides=priorityOptions(priority);
 const period=(Date.parse(fields.end)-Date.parse(fields.start))/86400000+1;
 const writtenDays=normalize(priority+' '+description+' '+notes).match(/(?:^|\s)(\d{1,2})\s*روز/u)?.[1];
 const days=Number.isInteger(period)&&period>0?period:Number(preferred.options.days??writtenDays??written.options.days??profile.days)||1;
 const party=overrides.party||text(fields.party)||text(profile.party)||'بزرگسال';
 return {
  original,
  route:{origin:text(fields.origin),destination:text(fields.destination),tripType:fields.tripType,
   transport:fields.transport,transportOut:fields.transportOut,transportBack:fields.transportBack,transportVia:text(fields.transportVia),
   vehicle:fields.vehicle,stopMode:fields.stopMode,returnMode:fields.returnMode,
   stopCount:fields.stopCount,autoRoute:fields.autoRoute,outbound:list(fields.outbound),inbound:list(fields.inbound)},
  timing:{start:fields.start,end:fields.end,days,departure:fields.departure,maxDrivingHours:positive(fields.hours)??positive(profile.hours)},
  group:{travelers:positive(fields.travelers)??positive(profile.travelers)??2,party,
   style:preferred.options.group??written.options.group??(party!=='بزرگسال'?'family':profile.group)},
  budget:positive(overrides.budget??(text(fields.budget)||written.options.budget||profile.budget)),
  preferences:{pace:overrides.pace||fields.pace||profile.pace,lodging:overrides.lodging||fields.lodging||profile.lodging,
   food:overrides.food||fields.food||profile.food,mood:preferred.options.mood??written.options.mood??profile.mood,
   near:preferred.near||written.near||profile.near==='yes',description,notes,priority},
  services:{requestAll:fields.bookAll==='yes',hamsafarSelect:fields.hamsafarSelect==='yes',package:fields.readyPackage||null,selected:text(fields.readyServices).split(',').filter(Boolean)}
 };
}

export function suggestTrips(request,feedback=[]){
 const {route,timing,group,budget,preferences}=request;
 if(!matches(route.origin,'تهران')||route.transport!=='road')
  return {status:'coverage',items:[]};
 if(timing.days>2)return {status:'duration',items:[]};
 const returnToday=timing.days===1&&route.tripType==='round';
 const accessible=group.party==='خانواده با کودک'||group.party==='همراه سالمند';
 const familyPreferred=accessible||group.style==='family';
 const matchesTime=destinations.filter(place=>{
  const driving=place.minutes*(returnToday?2:1);
  return (!timing.maxDrivingHours||driving<=timing.maxDrivingHours*60)&&
   (timing.days===1||place.nightCost>0)&&(!accessible||place.family);
 });
 const candidates=matchesTime.map(place=>{
  const drive=place.minutes*(returnToday?2:1);
  const typical=timing.days===1?place.dayCost:place.nightCost;
  const cost=Math.round(typical*Math.max(.65,.55+.225*group.travelers)*10)/10;
  const vote=feedback.findLast(item=>matches(item.name,place.name))?.value??0;
  const reasons=[preferences.mood===place.mood&&'هم‌خوان با حال‌وهوای درخواستی',
   accessible&&'گشت مناسب‌تر برای همراهان',preferences.pace==='light'&&place.family&&'مناسب ریتم سبک'].filter(Boolean);
  const score=vote*28+(preferences.mood===place.mood?65:0)+(preferences.pace==='light'&&place.family?12:0)+(familyPreferred&&place.family?10:0)-
   drive*(preferences.near ? .26 : .085)-cost*.8;
  return {...place,cost,drive,vote,score,reasons};
 }).filter(place=>place.vote!==-1);
 const items=candidates.filter(place=>budget===null||place.cost<=budget)
  .sort((a,b)=>b.score-a.score||a.drive-b.drive).slice(0,3);
 return {status:items.length?'ready':candidates.length?'budget':'driving',items};
}
