import {tripRequest} from './trip-request.mjs';
import {normalizeTravelEntry} from './trip-entries.mjs';
import {venueById} from './venue-catalog.mjs';
export const manualDayMs=86400000;
export function manualDates(details,maxDays=30){
 const {start,end}=details??{},valid=date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date+'T00:00:00Z'))&&new Date(Date.parse(date+'T00:00:00Z')).toISOString().slice(0,10)===date;
 if(!valid(start)||!valid(end))return [];
 const count=(Date.parse(end)-Date.parse(start))/manualDayMs+1;
 return Number.isInteger(count)&&count>=1&&count<=maxDays?Array.from({length:count},(_,index)=>new Date(Date.parse(start)+index*manualDayMs).toISOString().slice(0,10)):[];
}
export function manualSession(draft,old){
 const dates=manualDates(draft.details),details=draft.details;
 if(!dates.length||!details.origin?.trim()||!details.destination?.trim())throw Error('مبدأ، مقصد و بازهٔ روزهای سفر را بررسی کن.');
 const title=details.title||'برنامهٔ '+details.origin+' تا '+details.destination;
 const people=Number(details.travelers??1),budget=Number(details.budget||0);
 if(!Number.isInteger(people)||people<1||people>50||!Number.isFinite(budget)||budget<0)throw Error('تعداد مسافران و بودجهٔ سفر را بررسی کن.');
 const input={tripType:'oneway',transport:'road',departure:'09:00',lodging:'هر نوع اقامتگاه',vehicle:'خودرو شخصی',party:'بزرگسال',...details,travelers:String(people)};
 const sharedEntries=dates.map(date=>(draft.days[date]??[]).filter(stop=>stop.place?.trim()||stop.point||stop.kind==='drive'&&(stop.from||stop.to)).map(stop=>{
  const place=stop.place?.trim()||'نقطهٔ انتخاب‌شده',clock=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(stop.time??''),duration=Number(stop.duration);
  const entry={...(stop.googlePlaceId?{googlePlaceId:stop.googlePlaceId}:{}),kind:stop.kind==='drive'?'rest':stop.kind||'visit',title:place+(stop.notes?.trim()?' · '+stop.notes.trim():''),...(stop.notes?.trim()?{manualNote:stop.notes.trim()}:{}),...(!stop.googlePlaceId?{map:stop.point?.join(',')??place,...(stop.point?{point:[...stop.point]}:{})}:{}),minute:clock?Number(clock[1])*60+Number(clock[2])+Math.max(0,Number(stop.dayOffset)||0)*1440:null,length:duration>=1&&duration<=10080?duration:null,placeCity:stop.placeCity||draft.daySettings?.[date]?.city||details.destination};
  for(const key of ['routeGroup','routeNodeId','fromNodeId','toNodeId','originNotes','destinationNotes'])if(stop[key]!=null)entry[key]=structuredClone(stop[key]);
  if(stop.kind==='drive'){
   if(stop.from?.trim()&&stop.to?.trim())Object.assign(entry,{kind:'drive',leg:[stop.from.trim(),stop.to.trim()],transport:stop.transport||details.transport||'road',map:stop.point?.join(',')||stop.to.trim(),...(stop.fromPoint?{fromPoint:structuredClone(stop.fromPoint)}:{}),...(stop.toPoint?{toPoint:structuredClone(stop.toPoint)}:{}),...(stop.fromGooglePlaceId?{fromGooglePlaceId:stop.fromGooglePlaceId}:{}),title:'حرکت از '+stop.from.trim()+' به '+stop.to.trim()+(stop.notes?.trim()?' · '+stop.notes.trim():'')});
   else if(draft.builder){throw Error('مبدأ و مقصد بخش حرکت در روز '+date+' را کامل کن.');}
  }
  const venue=venueById(stop.venueId);
  if(venue&&['meal','stay'].includes(entry.kind))Object.assign(entry,{venueId:venue.id,venueChoices:stop.venueChoices||[venue.id],point:venue.point,map:venue.point.join(','),placeCity:venue.city,...(stop.reservationCode?{reservationCode:stop.reservationCode}:{})});
  else if(draft.builder&&['meal','stay'].includes(entry.kind))entry.venueFallback=true;
  return normalizeTravelEntry(entry);
 }));
 if(!sharedEntries.some(entries=>entries.length))throw Error('دست‌کم یک مرحلهٔ سفر اضافه کن.');
 const plan=dates.map((date,index)=>({date,from:draft.daySettings?.[date]?.from?.trim()||(index===0?input.origin:(draft.daySettings?.[dates[index-1]]?.city||input.destination)),city:draft.daySettings?.[date]?.city||input.destination,...(draft.daySettings?.[date]?.title?{title:draft.daySettings[date].title}:{}),night:index<dates.length-1}));
 return {id:draft.id,title,input,data:input,request:tripRequest(input),plan,sharedEntries,budget,road:input.transport==='road',groupId:old?.groupId,manualDraft:structuredClone(draft),...(draft.builder?{manualBuilder:true}:{})};
}
