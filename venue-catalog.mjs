import {cityPoint,locationKey} from './map-data.mjs';
import {venueIdentities} from './venue-identities.mjs';
import {venueImages} from './venue-images.mjs';

// Restaurant trials only. Fictional accommodation samples have been retired.
const cities=[['tehran','تهران'],['qazvin','قزوین'],['zanjan','زنجان'],['semnan','سمنان'],['shahroud','شاهرود'],['sabzevar','سبزوار'],['mashhad','مشهد'],['kashan','کاشان'],['isfahan','اصفهان'],['yazd','یزد'],['shiraz','شیراز'],['rasht','رشت'],['tabriz','تبریز']];
export const hamsafarVenues=cities.flatMap(([slug,city],cityIndex)=>[1,2].map(variant=>{
 const center=cityPoint(city),kind='food',stay=false,index=cityIndex*2+variant-1,identity=venueIdentities.food[index],visual=venueImages.food[index];
 return {
  id:`hf-${slug}-${kind}-${variant}`,city,kind,demo:true,registered:true,
  name:identity+' · '+city,
  subtitle:stay?'یک خانهٔ آرام، برای بخشی از خاطرهٔ سفرت':'طعم غذاهای ایرانی، در حیاطی دلنشین',
  point:[Number((center[0]+(variant===1?.004:-.006)+(stay?0:.003)).toFixed(6)),Number((center[1]+(variant===1?.005:-.004)+(stay?0:.004)).toFixed(6))],
  address:city+' · محدودهٔ نمونه نزدیک مرکز شهر',locationNote:'این نشانی و نشانگر برای نمایش دمو در محدودهٔ شهر تعیین شده‌اند و آدرس یک کسب‌وکار واقعی نیستند.',
  photos:visual.photos,photoSources:visual.sources,
  photoNote:'تصاویر برای دمو از منابع الهام انتخاب شده‌اند؛ عکس مکان واقعیِ طرف قرارداد همسفر نیستند. نام و نشانی این نمونه ساختگی است.',
  description:stay?identity+' در سناریوی سفر به '+city+'، نمونه‌ای از اقامت آرام در یک خانهٔ محلی است. '+(variant===1?'حیاط دنج و اتاق‌هایی برای یک جمع کوچک، با فرصت استراحت میان گشت‌های شهر.':'فضای بزرگ‌تر و چند اتاق برای خانواده یا گروه دوستان، با محلی برای دورهمی و صبحانه.'):identity+' در سناریوی سفر به '+city+'، توقفی برای چشیدن غذاهای ایرانی و محلی است. '+(variant===1?'فضای صمیمی و سفره‌ای برای یک وعدهٔ آرام در طول مسیر.':'میزهایی برای جمع‌های خانوادگی، با امکان انتخاب غذا و هماهنگی زمان حضور.'),
  host:stay?'میزبان نمونهٔ همسفر':'مدیر نمونهٔ رستوران',
  capacity:stay?(variant===1?6:12):24,rooms:stay?(variant===1?2:4):0,beds:stay?(variant===1?3:6):0,baths:stay?(variant===1?1:2):2,
  area:stay?(variant===1?160:240):300,
  price:stay?(2400000+cityIndex*70000+(variant-1)*500000):(420000+cityIndex*9000+(variant-1)*85000),
  unit:stay?'هر شب برای واحد':'میانگین هر نفر',
  amenities:stay?['پارکینگ','اینترنت','صبحانه','گرمایش و سرمایش','سرویس اختصاصی','آشپزخانه','حیاط و فضای نشستن']:['پارکینگ','سالن سرپوشیده','فضای باز','غذای گیاهی','صندلی کودک','پرداخت در محل'],
  checkIn:stay?'۱۴:۰۰':'۰۸:۰۰',checkOut:stay?'۱۲:۰۰':'۲۳:۰۰',
  rules:stay?['ورود پس از ساعت ۱۴ و خروج تا ساعت ۱۲','همراه داشتن مدرک شناسایی برای همهٔ مهمانان','سکوت و احترام به همسایگان از ساعت ۲۳','سیگار در اتاق‌ها و برگزاری مهمانی مجاز نیست']:['زمان حضور میز حداکثر دو ساعت','تعداد مهمانان پیش از ورود مشخص شود','حساسیت غذایی هنگام هماهنگی اعلام شود'],
  cancellation:'در سناریوی نمایشی، لغو تا ۴۸ ساعت پیش از تاریخ انتخابی بدون هزینه است. در این نسخه هیچ وجهی دریافت یا بازپرداخت نمی‌شود.',
  nearby:stay?['بافت تاریخی شهر','بازار محلی','رستوران‌های پیشنهادی همسفر']:['مکان‌های دیدنی شهر','بازار محلی','اقامتگاه‌های همسفر'],
  menu:stay?[]:[{name:'چلوکباب ایرانی',price:480000},{name:'خوراک روز محلی',price:390000},{name:'خوراک گیاهی',price:290000},{name:'نوشیدنی و دسر',price:120000}]
 };
}));
export const venueById=id=>hamsafarVenues.find(v=>v.id===id)??null;
export function venuesInCity(city,kind,guests=1){return hamsafarVenues.filter(v=>locationKey(v.city)===locationKey(city||'')&&(!kind||v.kind===kind)&&v.capacity>=Number(guests));}
export function venueURL(id,context={}){
 const params=new URLSearchParams({id});
 for(const key of ['date','guests','nights','planId','dayIndex','stepIndex'])if(context[key]!=null&&String(context[key]).length<=200)params.set(key,String(context[key]));
 return './venue.html?'+params;
}
export function withVenue(entry,venue,choices=[venue.id]){
 const {googlePlaceId,map,point,choices:googleChoices,venueUnavailable,venueFallback,...rest}=entry;
 const label=entry.kind==='stay'?'اقامت شب':/صبحانه/.test(entry.title)?'صبحانه':/شام/.test(entry.title)?'شام':'ناهار';
 return {...rest,venueId:venue.id,venueChoices:choices,point:venue.point,map:venue.point.join(','),placeCity:venue.city,title:label+' · '+venue.name+(entry.manualNote?' · '+entry.manualNote:'')};
}
export function selectHamsafarVenues(entries,day,{guests=1,enabled=false}={}){
 return entries.map(entry=>{
  if(venueById(entry.venueId))return withVenue(entry,venueById(entry.venueId),entry.venueChoices);
  if(entry.choices?.some(c=>c.stayGuideId)||!enabled||entry.leg||!['meal','stay'].includes(entry.kind))return entry;
  const city=entry.placeCity||entry.choices?.[0]?.query?.split('،').at(-1)?.trim()||day.city;
  const choices=venuesInCity(city,entry.kind==='stay'?'stay':'food',guests);
  // Keep the traveler's chosen Google stop when reopening an internal-first plan.
  if(entry.googlePlaceId)return externalVenueEntry(entry,city);
  if(choices.length)return withVenue(entry,choices[0],choices.map(v=>v.id));
  return externalVenueEntry(entry,city);
 });
}
function externalVenueEntry(entry,city){
 const {venueUnavailable,venueId,venueChoices,...rest}=entry;
 const label=entry.kind==='stay'?'اقامت شب':/صبحانه/.test(entry.title)?'صبحانه':/شام/.test(entry.title)?'شام':'ناهار';
 const category=entry.kind==='stay'?'اقامتگاه':'رستوران';
 return {...rest,venueFallback:true,placeCity:city,title:venueUnavailable?label+' · پیشنهادهای گوگل در '+city:entry.title,
  ...(!entry.googlePlaceId?{map:entry.map||entry.choices?.[0]?.query||category+' در '+city}:{})};
}
export function itineraryVenues(days){
 const records=new Map();
 for(const [dayIndex,{day,entries=[]}] of (days??[]).entries())for(const [stepIndex,entry] of entries.entries()){
  const v=venueById(entry.venueId);if(v&&!records.has(v.id))records.set(v.id,{...v,date:day.date,dayIndex,stepIndex});
 }
 return [...records.values()];
}
