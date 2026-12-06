import {venueById} from './venue-catalog.mjs';
export const venueReservationStorageKey='hamsafar-demo-reservations-v1';
const key=venueReservationStorageKey;
export function readVenueReservations(storage=globalThis.localStorage){try{const data=JSON.parse(storage.getItem(key));return Array.isArray(data)?data.filter(r=>r?.demo===true&&venueById(r.venueId)):[];}catch{return [];}}
export function venueQuote(venue,{date,guests=1,nights=1}={}){
 const people=Number(guests),count=venue.kind==='stay'?Number(nights):1;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date??'')||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)throw Error('تاریخ معتبر انتخاب کن.');
 if(!Number.isInteger(people)||people<1||people>venue.capacity)throw Error('تعداد مهمانان با ظرفیت این مکان هماهنگ نیست.');
 if(!Number.isInteger(count)||count<1||count>30)throw Error('تعداد شب‌ها باید بین ۱ تا ۳۰ باشد.');
 return {date,guests:people,nights:count,total:venue.price*(venue.kind==='stay'?count:people),currency:'تومان',demo:true};
}
export function reserveVenueDemo(venueId,details,storage=globalThis.localStorage){
 const venue=venueById(venueId);if(!venue)throw Error('مکان در فهرست همسفر پیدا نشد.');
 const quote=venueQuote(venue,details),records=readVenueReservations(storage),planId=String(details.planId||'personal');
 const existing=records.find(r=>r.venueId===venueId&&r.date===quote.date&&r.planId===planId&&r.status!=='cancelled');
 if(existing&&existing.guests===quote.guests&&existing.nights===quote.nights)return existing;
 const record={...quote,id:existing?.id??crypto.randomUUID(),code:existing?.code??'HS-DEMO-'+crypto.randomUUID().slice(0,6).toUpperCase(),venueId,planId,status:'demo-confirmed',created:Date.now()};
 const next=records.filter(r=>r.id!==record.id);next.push(record);storage.setItem(key,JSON.stringify(next.slice(-200)));return record;
}
export function cancelVenueDemo(id,storage=globalThis.localStorage){const records=readVenueReservations(storage),record=records.find(r=>r.id===id);if(!record)return;record.status='cancelled';storage.setItem(key,JSON.stringify(records));}
export function reserveItineraryDemo(days,{planId,guests=1}={},storage=globalThis.localStorage){
 const desired=[];
 for(const {day,entries=[]} of days)for(const entry of entries)if(venueById(entry.venueId))desired.push({venueId:entry.venueId,date:day.date,guests,planId});
 const keys=new Set(desired.map(r=>r.venueId+'|'+r.date));
 const records=readVenueReservations(storage);for(const r of records)if(r.planId===planId&&!keys.has(r.venueId+'|'+r.date))r.status='cancelled';
 storage.setItem(key,JSON.stringify(records));return desired.map(r=>records.find(existing=>existing.planId===r.planId&&existing.venueId===r.venueId&&existing.date===r.date&&existing.status==='cancelled')??reserveVenueDemo(r.venueId,r,storage));
}
