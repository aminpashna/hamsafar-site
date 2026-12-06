import {cityPoint} from './map-data.mjs';
export const conditionPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
const coord=p=>p.map(v=>Number(v.toFixed(2)));
export function conditionContext({days=[],selectedDay=-1,stage=null,route=null,plan={}}={}){
 const dayIndex=stage?.dayIndex??(selectedDay>=0?selectedDay:0),day=days[dayIndex];
 const entry=stage?day?.entries?.[stage.stepIndex]:null;
 const legs=(entry?[entry]:selectedDay>=0?day?.entries??[]:days.flatMap(d=>d.entries??[])).filter(e=>e.leg?.length===2);
 const overview=selectedDay<0&&!stage;
 const from=(overview?plan.origin:null)??legs[0]?.leg[0]??day?.day.from??day?.day.city;
 const to=(overview?plan.destination:null)??legs.at(-1)?.leg[1]??(overview?days.at(-1)?.day.city:day?.day.city);
 const path=(route?.points??[]).filter(conditionPoint);
 const origin=cityPoint(from)??path[0],destination=cityPoint(to)??path.at(-1);
 const samples=[];
 if(origin)samples.push({role:'origin',label:from||'موقعیت مبدأ',point:coord(origin)});
 if(destination)samples.push({role:'destination',label:to||'مقصد مسیر',point:coord(destination)});
 // Interior samples come only from an actual returned road polyline, never a straight line.
 if(path.length>3)for(const fraction of [1/3,2/3]){
  const point=coord(path[Math.floor((path.length-1)*fraction)]);
  if(!samples.some(s=>s.point.join(',')===point.join(',')))samples.push({role:'route',label:'در مسیر',point});
 }
 return {samples,scope:stage?'مرحلهٔ جاری':selectedDay>=0?'روز انتخاب‌شده':'برنامهٔ سفر',route};
}
export function weatherLabel(symbol=''){
 const code=String(symbol).replace(/_(day|night|polartwilight)$/,'');
 if(/thunder/.test(code))return {text:'رعدوبرق',icon:'⛈️'};
 if(/sleet/.test(code))return {text:'باران و برف',icon:'🌨️'};
 if(/snow/.test(code))return {text:'برف',icon:'🌨️'};
 if(/heavyrain/.test(code))return {text:'باران شدید',icon:'🌧️'};
 if(/rain/.test(code))return {text:/light/.test(code)?'باران خفیف':'باران',icon:'🌧️'};
 if(code==='fog')return {text:'مه',icon:'🌫️'};
 if(code==='cloudy')return {text:'ابری',icon:'☁️'};
 if(code==='partlycloudy')return {text:'نیمه‌ابری',icon:'⛅'};
 if(code==='fair')return {text:'کمی ابری',icon:'🌤️'};
 if(code==='clearsky')return {text:'صاف',icon:symbol.endsWith('_night')?'🌙':'☀️'};
 return {text:'وضعیت هوا نامشخص',icon:'—'};
}
export function weatherAdvice(items=[],expected=items.length){
 const available=items.filter(x=>x?.state==='ready'&&/^(clearsky|fair|partlycloudy|cloudy|fog|.*rain.*|.*snow.*|.*sleet.*|.*thunder.*)(?:_(day|night|polartwilight))?$/.test(x.symbol??'')),notes=new Set();
 for(const x of available){
  if(/thunder/.test(x.symbol))notes.add('رعدوبرق در نقاط بررسی‌شده پیش‌بینی می‌شود.');
  if(/snow|sleet/.test(x.symbol))notes.add('بارش برف یا باران‌وبرف پیش‌بینی می‌شود؛ تجهیزات زمستانی را بررسی کن.');
  if(/rain/.test(x.symbol))notes.add('بارندگی پیش‌بینی می‌شود؛ فاصلهٔ ایمن را بیشتر کن.');
  if(/fog/.test(x.symbol))notes.add('مه پیش‌بینی می‌شود؛ احتمال کاهش دید وجود دارد.');
  if(Number.isFinite(x.windKmh)&&x.windKmh>=40)notes.add('وزش باد نسبتاً شدید پیش‌بینی می‌شود.');
  if(Number.isFinite(x.temperature)&&x.temperature<=2&&(/rain|snow|sleet/.test(x.symbol)||x.precipitation>0))notes.add('سرما و بارش هم‌زمان است؛ احتمال لغزندگی را در نظر بگیر.');
 }
 if(!available.length)return {text:'اطلاعات هوا فعلاً دریافت نشد؛ برای تلاش دوباره به‌روزرسانی را بزن.',level:'unknown'};
 const text=[...notes].join(' ')||'در نقاط بررسی‌شده، بارش یا مه در پیش‌بینی ساعت نزدیک دیده نمی‌شود.';
 return {text:text+(available.length<expected?' اطلاعات بعضی نقاط در دسترس نیست.':''),level:notes.size?'caution':'info'};
}
export function trafficSummary(route,{live=false,now=Date.now()}={}){
 if(!live)return {text:'ترافیک زنده فقط برای مرحلهٔ در حال اجرا بررسی می‌شود.',level:'unknown'};
 if(route?.source!=='google'||!route.traffic||!Number.isFinite(route.updatedAt)||now-route.updatedAt>300000||route.updatedAt>now+60000)return {text:'اطلاعات تازهٔ ترافیک این مرحله در دسترس نیست.',level:'unknown'};
 const intervals=route.intervals??[];
 if(intervals.some(i=>i.speed==='TRAFFIC_JAM'))return {text:'گوگل در بخشی از مسیر جاری ترافیک سنگین گزارش می‌کند.',level:'caution',updatedAt:route.updatedAt};
 if(intervals.some(i=>i.speed==='SLOW'))return {text:'گوگل در بخشی از مسیر جاری کندی حرکت گزارش می‌کند.',level:'caution',updatedAt:route.updatedAt};
 if(intervals.some(i=>i.speed==='NORMAL'))return {text:'در بخش‌های دارای داده، گوگل حرکت عادی گزارش می‌کند.',level:'info',updatedAt:route.updatedAt};
 return {text:'زمان مسیر با دادهٔ ترافیک گوگل محاسبه شده؛ جزئیات تراکم در دسترس نیست.',level:'unknown',updatedAt:route.updatedAt};
}
