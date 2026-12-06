import {manualDates,manualDayMs} from './manual-model.mjs';
import {venueById,venuesInCity} from './venue-catalog.mjs';
import {reserveVenueDemo,cancelVenueDemo,venueQuote,venueReservationStorageKey} from './venue-reservations.mjs';
import {cityPlans} from './city-plan.mjs';
import {cityGuide} from './travel-guide.mjs';
export const builderKinds={drive:'حرکت و مسیر',visit:'دیدنی و فعالیت',meal:'وعدهٔ غذا',rest:'استراحت',stay:'اقامت'};
export const stopCity=(draft,date)=>draft.daySettings?.[date]?.city||draft.details.destination;
export function localBuilderIdeas(city,{time='09:00',duration=180}={}){
 const match=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);if(!match)return [];
 const start=Number(match[1])*60+Number(match[2]),available=Math.max(0,Math.min(Number(duration)||0,1440-start));
 const existing=available>=30?cityPlans({city,time,duration:available,liked:[]})[0]?.items??[]:[];
 if(existing.length)return existing.filter(x=>x.category!=='جابه‌جایی');
 let cursor=start;return (cityGuide(city)?.stops??[]).slice(0,Math.min(6,Math.floor(available/45))).map(([name])=>{const from=cursor;cursor+=45;return {name,category:'دیدنی‌ها',start:from,end:cursor,note:'پیشنهاد راهنمای محلی همسفر؛ زمان بازدید و ساعت فعالیت را بررسی کن.'};});
}
export function builderDatesAfter(draft){
 const days=manualDates(draft.details);if(!days.length||days.length>=30)throw Error('برنامه باید بین یک تا ۳۰ روز باشد.');
 return new Date(Date.parse(days.at(-1))+manualDayMs).toISOString().slice(0,10);
}
export function newBuilderStop(draft,date,kind='visit'){
 if(!Object.hasOwn(builderKinds,kind))throw Error('نوع مرحله معتبر نیست.');
 const stops=draft.days[date]??[],last=stops.at(-1),match=/^(\d{2}):(\d{2})$/.exec(last?.time??'');
 const end=match?Number(match[1])*60+Number(match[2])+(Number(last.duration)||45):540;
 const stop={id:crypto.randomUUID(),kind,time:end<1440?[Math.floor(end/60),end%60].map(n=>String(n).padStart(2,'0')).join(':'):'',duration:kind==='stay'?'':kind==='meal'?'60':'45',place:'',notes:''};
 if(kind==='drive')Object.assign(stop,{from:stops.length?'':draft.daySettings?.[date]?.from||draft.details.origin,to:stopCity(draft,date),transport:draft.details.transport||'road'});
 return stop;
}
export function replaceBuilderPlace(stop,reference){
 const next={...stop,place:reference.title,googlePlaceId:reference.googlePlaceId};
 for(const key of ['point','venueId','venueChoices','reservationId','reservationCode'])delete next[key];
 if(!next.kind||next.kind==='drive')next.kind=reference.kind||'visit';
 if(!next.duration&&reference.length)next.duration=String(reference.length);
 return next;
}
export function applyBuilderSuggestion(stop,suggestion){
 const next={...stop,place:String(suggestion.name||suggestion.place||'').trim().slice(0,120)};
 if(!next.place)throw Error('پیشنهاد نام معتبر ندارد.');
 for(const key of ['googlePlaceId','venueId','venueChoices','reservationId','reservationCode','point'])delete next[key];
 if(!next.notes)next.notes=String(suggestion.note||'').slice(0,200);
 return next;
}
export function builderVenueChoices(draft,date,stop){
 return ['meal','stay'].includes(stop.kind)?venuesInCity(stop.placeCity||stopCity(draft,date),stop.kind==='stay'?'stay':'food',Number(draft.details.travelers)||1):[];
}
// Only explicitly reviewed rows are changed. Reserve individual venues, never reconcile a subset of a trip.
export function bookBuilderChoices(draft,date,choices,storage=globalThis.localStorage){
 if(!manualDates(draft.details).includes(date)||!choices.length)throw Error('روز و مرحله‌های رزرو را انتخاب کن.');
 const next=structuredClone(draft),seen=new Set(),guests=Number(draft.details.travelers)||1;
 for(const {index,venueId} of choices){
  const stop=next.days[date]?.[index],venue=venueById(venueId);
  if(!Number.isInteger(index)||seen.has(index)||!stop||!venue||!['meal','stay'].includes(stop.kind)||venue.kind!==(stop.kind==='stay'?'stay':'food'))throw Error('انتخاب رزرو معتبر نیست.');
  seen.add(index);venueQuote(venue,{date,guests,nights:1});
  if(!builderVenueChoices(next,date,stop).some(v=>v.id===venueId))throw Error('این مکان با شهر یا تعداد مسافر هماهنگ نیست.');
 }
 const previous=storage.getItem(venueReservationStorageKey),records=[];
 try{
  for(const {index,venueId} of choices){
   const stop=next.days[date][index],venue=venueById(venueId),record=reserveVenueDemo(venueId,{date,guests,nights:1,planId:next.id},storage),old=stop.reservationId;
   for(const key of ['googlePlaceId','venueFallback'])delete stop[key];
   Object.assign(stop,{place:venue.name,point:[...venue.point],placeCity:venue.city,venueId,venueChoices:builderVenueChoices(next,date,stop).map(v=>v.id),reservationId:record.id,reservationCode:record.code});
   if(old&&old!==record.id&&!Object.values(next.days).flat().some(s=>s!==stop&&s.reservationId===old))cancelVenueDemo(old,storage);
   records.push(record);
  }
 }catch(error){try{if(previous===null)storage.removeItem(venueReservationStorageKey);else storage.setItem(venueReservationStorageKey,previous);}catch{}throw error;}
 return {draft:next,records};
}
export function builderScheduleIssues(stops){
 const slots=stops.map((s,index)=>{const m=/^(\d{2}):(\d{2})$/.exec(s.time??''),duration=Number(s.duration);return m&&duration>0?{index,start:Number(m[1])*60+Number(m[2]),duration}:null;}).filter(Boolean).sort((a,b)=>a.start-b.start);
 return slots.filter((s,i)=>s.start+s.duration>1440||slots.slice(0,i).some(p=>p.start+p.duration>s.start)).map(s=>s.index);
}
