import {manualDates,manualDayMs} from './manual-model.mjs';
export const programTypes={route:'سفر چندروزه',city:'گردش در شهر',experience:'تجربهٔ محلی',opportunity:'فرصت گردشگری',mixed:'برنامهٔ ترکیبی',package:'پکیج سفر'};
export const programDayTypes={route:'مسیر و جابه‌جایی',city:'گردش در شهر',experience:'تجربهٔ محلی',opportunity:'فعالیت گردشگری'};
export const programModes=['خودگردان','پشتیبانی از راه دور','همراهی حضوری'];
const isoToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const clock=value=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value??'');
export function partnerToManual(model={},today=isoToday()){
 const hasStops=Array.isArray(model.stops)&&model.stops.length;
 const start=model.start||(hasStops?today:'');
 const last=hasStops?Math.max(1,...model.stops.map(stop=>Number(stop.day)||1)):1;
 if(last>30)throw Error('این برنامه بیش از ۳۰ روز دارد؛ بازهٔ ویرایشگر مشترک یک تا ۳۰ روز است.');
 const end=model.end||(hasStops?new Date(Date.parse(start)+(last-1)*manualDayMs).toISOString().slice(0,10):'');
 const draft={id:model.manualId||crypto.randomUUID(),details:{title:model.title||'',origin:model.origin||'',destination:model.destination||'',start,end},days:{},daySettings:{}};
 const dates=manualDates(draft.details);
 for(const date of dates)draft.days[date]=[];
 for(const stop of model.stops??[]){
  const date=dates[(Number(stop.day)||1)-1];if(!date)continue;
  draft.days[date].push({place:stop.name,time:stop.time,duration:String(stop.minutes??''),kind:stop.kind||'visit',notes:stop.note||'',point:stop.point||undefined,...(stop.googlePlaceId?{googlePlaceId:stop.googlePlaceId}:{}),cost:stop.cost||'',actual:stop.actual||'',executionNote:stop.executionNote||''});
 }
 dates.forEach((date,index)=>{const day=model.days?.find(day=>day.day===index+1);draft.daySettings[date]={kind:day?.kind||(Object.hasOwn(programDayTypes,model.kind)?model.kind:'city'),city:day?.city||model.destination||'',title:day?.title||''};});
 return draft;
}
export function manualToPartner(draft,metadata,{strict=true}={}){
 const dates=manualDates(draft.details);if(!dates.length)throw Error('ابتدا مبدأ، مقصد و روزهای سفر را تنظیم کن.');
 const stops=dates.flatMap((date,index)=>(draft.days[date]??[]).map(stop=>({name:stop.place?.trim()||'',day:index+1,time:stop.time||'',minutes:Number(stop.duration)||0,kind:stop.kind||'visit',cost:stop.cost||'',note:stop.notes||'',actual:stop.actual||'',executionNote:stop.executionNote||'',point:stop.point||null,...(stop.googlePlaceId?{googlePlaceId:stop.googlePlaceId}:{})})));
 const kind=Object.hasOwn(programTypes,metadata.kind)?metadata.kind:'route';
 const result={...metadata,...draft.details,manualId:draft.id,kind,capacity:Number(metadata.capacity)||1,days:dates.map((date,index)=>{const day=draft.daySettings?.[date];return {day:index+1,city:day?.city?.trim()||draft.details.destination,kind:day?.kind||(Object.hasOwn(programDayTypes,kind)?kind:'city'),title:day?.title?.trim()||''};}),stops};
 if(strict){
  if(!result.title?.trim()||!result.name?.trim()||!result.origin?.trim()||!result.destination?.trim()||!result.contact?.trim()||!result.support?.trim()||!Number.isInteger(result.capacity)||result.capacity<1||result.capacity>999)throw Error('عنوان، اطلاعات همیار، ظرفیت، راه تماس و شرایط پشتیبانی را کامل کن.');
  if(!stops.length||stops.length>60)throw Error('برنامه باید بین یک تا ۶۰ مرحله داشته باشد.');
  const invalid=stops.find(stop=>!stop.name||stop.name.length>100||!clock(stop.time)||!Number.isInteger(stop.minutes)||stop.minutes<1||stop.minutes>1440||(stop.actual&&!clock(stop.actual)));
  if(invalid)throw Error('نام، ساعت و مدت مراحل روز '+invalid.day+' را بررسی کن.');
 }
 if(result.package){
  const pack=result.package;
  const amount=Number(pack.amount),minimum=Number(pack.minimum)||1;
  if(strict&&(!Number.isFinite(amount)||amount<=0||amount>1e12||!Number.isInteger(minimum)||minimum<1||minimum>result.capacity||!['IRT','USD','EUR','AED','TRY'].includes(pack.currency)||!['person','group'].includes(pack.basis)))throw Error('قیمت پکیج، واحد پول، مبنای قیمت و حداقل نفرات را بررسی کن.');
  result.package={amount,currency:pack.currency,basis:pack.basis,minimum,conditions:String(pack.conditions||'').slice(0,600)};
  result.price=String(amount)+' '+({IRT:'تومان',USD:'دلار',EUR:'یورو',AED:'درهم',TRY:'لیر'}[pack.currency]||'')+' / '+(pack.basis==='person'?'هر نفر':'کل گروه');
 }
 return result;
}
