import {mappedStayURL,prioritizeMappedStay} from './planner-stays.mjs';
import {isMajorRoadCity,locationKey} from './map-data.mjs';
import {legLink,transportNames} from './transport.mjs';
export const cities = {
 ابرکوه:{
  about:'در مسیر یزد و شیراز، برای دیدن سرو کهن و بافت تاریخی ابرکوه زمان بگذار؛ خانهٔ آقازاده و گنبد عالی از توقف‌های این شهرند.',
  stops:[['سرو ابرکوه',60],['خانهٔ آقازاده ابرکوه',75],['گنبد عالی ابرکوه',45]],
  music:'تکنوازی نی ایرانی'
 },
 کرمانشاه:{
  about:'برای گشت شهری، طاق‌بستان و تکیهٔ معاون‌الملک را در دو توقف جدا ببین.',
  stops:[['طاق‌بستان',90],['تکیهٔ معاون‌الملک',60]],
  meals:['رستوران شایلی','رستوران چشم‌انداز هتل پارسیان'],
  stays:['هتل پارسیان کرمانشاه','هتل جمشید کرمانشاه']
 },
 دبی:{
  about:'یک روز را به قدم‌زدن در محلهٔ تاریخی الفهیدی و کنار خور دبی اختصاص بده و روز دیگری را برای دبی مال و سوق‌البحار نگه دار.',
  stops:[['محلهٔ تاریخی الفهیدی (Al Fahidi)',90],['دبی مال و محوطهٔ برج خلیفه',120],['موزهٔ الشندغه (Al Shindagha Museum)',90],['سوق‌البحار (Souk Al Bahar)',75]],
  meals:['Arabian Tea House – Al Fahidi','Time Out Market Dubai – Souk Al Bahar','Arabian Tea House – Al Fahidi','Time Out Market Dubai – Souk Al Bahar'],
  stay:['Rove Downtown','نزدیک دبی مال','https://www.visitdubai.com/en/places-to-visit/rove-hotels'],
  music:'موسیقی محلی امارات'
 },
 کاشان:{
  about:'در کاشان گشت را از بافت قدیمی شروع کن. حیاط‌ها و اتاق‌های رو به حیاط در خانه‌های تاریخی، بخش مهمی از تجربهٔ دیدن این شهرند. برای باغ فین و بازار هم وقت جدا بگذار.',
  stops:[['باغ فین',75],['خانهٔ بروجردی‌ها',60],['بازار سنتی کاشان',60]],
  stay:['خانهٔ منوچهری','بوتیک‌هتل در بافت تاریخی','https://manouchehrihouse.com/'],
  music:'تکنوازی سنتور ایرانی'
 },
 یزد:{
  about:'در یزد برای قدم‌زدن در کوچه‌های خشتی وقت بگذار. بادگیرها را از پایین و از دید عابر نگاه کن. اگر به معماری علاقه داری، باغ دولت‌آباد و مجموعهٔ امیرچخماق را در دو توقف جدا ببین.',
  stops:[['مجموعهٔ امیرچخماق',60],['باغ دولت‌آباد',75],['مسجد جامع یزد',45]],
  stay:['هتل داد یزد','هتل در مرکز تاریخی یزد','https://dadhotel.com/en/'],
  music:'تکنوازی نی ایرانی'
 },
 شیراز:{
  about:'در شیراز می‌شود یک روز را به باغ و شعر اختصاص داد و روز دیگری را به بازار و غذا. در حافظیه برای خواندن یکی از غزل‌ها مکث کن. برای تخت‌جمشید یک نیم‌روز جدا در نظر بگیر.',
  stops:[['حافظیه',75],['باغ ارم',90],['بازار وکیل',90],['سعدیه',60],['تخت جمشید',180]],
  stay:['هتل بزرگ شیراز','نزدیک دروازهٔ قرآن','https://www.toiran.com/fa/hotel/shiraz_grand_hotel/19'],
  music:'بوی جوی مولیان، مرضیه و بنان'
 },
 یاسوج:{
  about:'یاسوج را با چشم‌انداز زاگرس و توقف‌های طبیعت‌گردی تجربه کن. برای گشت کوتاه، محدودهٔ آبشار یا پارک کوهستانی را بررسی کن و با توجه به هوا یکی را انتخاب کن.',
  stops:[['آبشار یاسوج',75],['پارک کوهستانی یاسوج',60]],
  stay:['هتل پارسیان یاسوج','بلوار نماز، روبه‌روی پارک ساحلی','https://www.aitotravel.ir/hotel/parsian-yasuj-hotel/'],
  music:'موسیقی لری بویراحمدی'
 },
 اصفهان:{
  about:'برای نقش‌جهان عجله نکن. یک دور دور میدان بزن و بعد سراغ بخش‌هایی برو که بیشتر به آن‌ها علاقه داری. می‌توانی چهلستون و سی‌وسه‌پل را به‌عنوان توقف‌های جدا در نظر بگیری.',
  stops:[['میدان نقش‌جهان',120],['کاخ چهلستون',75],['سی‌وسه‌پل',45]],
  stay:['هتل عباسی اصفهان','محدودهٔ چهارباغ عباسی، خیابان آمادگاه','https://irangaah.ir/places/hotels/isfahan/htl-basi'],
  music:'آواز بیات اصفهان با صدای محمدرضا شجریان'
 },
 نوشهر:{
  about:'در نوشهر می‌توانی یک روز را برای ساحل و یک روز را برای جنگل نگه داری. سی‌سنگان در مسیر نوشهر به نور است. اگر وقتت محدود است، یکی از ساحل یا جنگل را انتخاب کن و زمان مسیر را روی نقشه ببین.',
  stops:[['ساحل سیترا نوشهر',60],['پارک جنگلی سی‌سنگان',120]],
  stay:['اقامتگاه دلفین نوشهر','گزینه‌ای برای بررسی در نوشهر','https://irangaah.ir/places/hotels/nowshahr/dlfin'],
  music:'موسیقی محلی مازندرانی'
 },
 چالوس:{
  about:'برای چالوس یک گشت آرام کنار ساحل یا بازدید از نمک‌آبرود را در نظر بگیر. برای استفاده از امکانات نمک‌آبرود، وضعیت فعالیت مجموعه را همان روز بررسی کن.',
  stops:[['شهرک گردشگری نمک‌آبرود',120],['ساحل رادیودریا چالوس',60]],
  stay:['هتل ونوس پلاس','شهرک گردشگری نمک‌آبرود','https://www.venushotelgroup.com/'],
  music:'موسیقی محلی مازندران، آواز امیری'
 },
 قزوین:{
  about:'گشت قزوین را از سرای سعدالسلطنه شروع کن. اگر فرصت داشتی چهلستون را هم ببین، به‌خصوص اگر نقاشی دیواری و معماری تاریخی برایت جذاب است.',
  stops:[['سرای سعدالسلطنه قزوین',90],['کاخ چهلستون قزوین',60]],
  stay:['عمارت بهروزی قزوین','خیابان امام خمینی، کوچه اصغری','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('عمارت بهروزی قزوین')],
  music:'تکنوازی تار ایرانی'
 }
};

export function cityGuide(city){
 const key=locationKey(String(city??'').split(/[،,]/u)[0]);
 return ['دبی','دبئی','دوبی','dubai'].some(alias=>locationKey(alias)===key)?cities.دبی:cities[city];
}

const clockNumber = new Intl.NumberFormat('fa-IR',{minimumIntegerDigits:2,useGrouping:false});
const number = new Intl.NumberFormat('fa-IR');

export function clockLabel(minute) {
 if (minute === null) return 'وابسته به زمان رسیدن';
 return clockNumber.format(Math.floor((minute % 1440) / 60))+':'+clockNumber.format(minute % 60)+(minute >= 1440 ? ' روز بعد' : '');
}

export function schedule(day, departure, visitIndex = 0, pace = 'balanced', preferences={}, group={}) {
 const [hour,minute] = departure.split(':').map(Number);
 const traveling = day.from !== day.city;
 const city = cityGuide(day.city);
 const sights = day.places?.sights?.length ? day.places.sights.map(name=>[name,60]) : city?.stops ?? [['گشت آزاد در '+day.city,60]];
 const [spot,duration] = day.sight?[day.sight,60]:sights[visitIndex % sights.length];
 const needsRest=group.party==='همراه سالمند'||group.party==='خانواده با کودک';
 const mealTitle=({'غذای محلی':'ناهار با غذای محلی','غذای خانگی و پیک‌نیک':'ناهار خانگی یا پیک‌نیک',
  'رستوران':'ناهار در رستوران','فست‌فود':'ناهار سریع'})[preferences.food]??'ناهار و استراحت';
 const picnic=preferences.food==='غذای خانگی و پیک‌نیک';
 const options=(suggested,local=[])=>[...new Set([...(suggested??[]),...local])].slice(0,2);
 const restaurants=place=>picnic?[]:options(place===day.city?day.places?.meals:day.enRoutePlaces?.[place]?.meals,cityGuide(place)?.meals);
 const destinationMeal=()=>addChoice('meal','ناهار',mealTitle,mealDuration,day.city,restaurants(day.city),picnic?null:'رستوران');
 const mealDuration=preferences.food==='فست‌فود'?30:needsRest?60:50;
 const entries = [];
 let clock = hour*60+minute;
 const add = (kind,title,length,map,leg) => {
  entries.push({kind,minute:clock,title,length,map,leg});
  clock = clock !== null && length !== null ? clock+length : null;
 };
 const addChoice=(kind,label,fallback,length,place,names,query)=>{
  const maps=names.map(name=>({name,query:name+'، '+place}));
  const title=names.length===2?label+' · انتخاب بین '+names.join(' یا '):names.length?label+' · '+names[0]:fallback;
  add(kind,title,length,maps[0]?.query??(query?query+' در '+place:null));
  entries.at(-1).placeCity=place;
  if(maps.length)entries.at(-1).choices=maps;
 };
 const addStay=()=>{
  const lodging=preferences.lodging;
  const local=!lodging||lodging==='هر نوع اقامتگاه'||lodging==='هتل'?city?.stays??(city?.stay?[city.stay[0]]:[]):[];
  addChoice('stay','اقامت شب','بررسی پذیرش '+(lodging||'اقامتگاه'),null,day.city,options(day.places?.stays,local),lodging||'اقامتگاه');
  entries[entries.length-1]=prioritizeMappedStay(entries.at(-1),day);
 };
 if(day.reserve){add('rest','روز آزاد در مبدأ',null);return entries;}
 const drive = (from,to,length,mode='road') => {
  if (mode !== 'road') {
   clock = null;
   add('drive',(mode === 'plane' ? 'پرواز' : transportNames[mode])+' از '+from+' به '+to,null,
    ({plane:'فرودگاه ',train:'ایستگاه راه‌آهن ',bus:'پایانهٔ اتوبوس ',ferry:'اسکلهٔ مسافری '}[mode]??'')+from,[from,to]);
   entries.at(-1).transport = mode;
   return;
  }
  const interval=needsRest?90:120;
  const breaks=length>=interval+30?Math.floor((length-1)/interval)*15:0;
  add('drive','حرکت از '+from+' به '+to,length == null ? null : length+breaks,null,[from,to]);
  entries.at(-1).breakMinutes = breaks;
 };
 const driveLegs=legs=>{
  let sinceStop=0;
  legs.forEach(({from,to,minutes,type,note,km},index)=>{
   if(type&&type!=='drive'){
    const label={border:'عبور و انتظار در گذرگاه مرزی',vehicle_ferry:'عبور با کشتی خودروبر',passenger_ferry:'عبور با کشتی مسافری'}[type];
    add('rest',label+' · '+from+' تا '+to+(note?' · '+note:''),minutes,from);
    sinceStop=0;
    return;
   }
   drive(from,to,minutes);
   if(legs[index+1]?.type&&legs[index+1].type!=='drive')return;
   if(index===legs.length-1)return;
   const meal=!entries.some(entry=>entry.kind==='meal')&&(clock===null||clock>=11*60+30&&clock<15*60);
   sinceStop+=(minutes??0);
   if(km!=null&&!meal&&!isMajorRoadCity(to)&&sinceStop<(needsRest?90:120))return;
   sinceStop=0;
   if(meal)addChoice('meal','ناهار در '+to,to+' · '+mealTitle,mealDuration,to,restaurants(to),picnic?null:'رستوران');
   else add('rest',to+' · '+(isMajorRoadCity(to)?'توقف و گردش کوتاه':'استراحت کوتاه'),20,'استراحتگاه در '+to);
  });
 };
 if (traveling) {
  if(day.legs) driveLegs(day.legs);
  else if (day.via) {
   drive(day.from,day.via,undefined,day.transport);
   drive(day.via,day.city,undefined,day.nextTransport);
  } else drive(day.from,day.city,day.minutes,day.transport);
  if (day.finishing) return entries;
  if(day.transitOnly){
   if(!entries.some(entry=>entry.kind==='meal'))destinationMeal();
   if(day.night)addStay();
   return entries;
  }
  add('arrival','رسیدن و استراحت در '+day.city,20);
 }
 if (!entries.some(entry=>entry.kind==='meal') && clock !== null && clock >= 12*60 && clock < 15*60) destinationMeal();
 const visit = needsRest?Math.min(duration,45):pace==='light'?Math.min(duration,60):duration;
 add('visit',spot,visit,city||day.sight||day.places?.sights?.length ? spot+'، '+day.city : 'جاذبه‌های گردشگری '+day.city);
 if (!entries.some(entry=>entry.kind === 'meal') && (restaurants(day.city).length || clock === null || clock < 15*60)) {
  if (clock !== null) clock = Math.max(clock,12*60+30);
  destinationMeal();
 }
 if (!needsRest && pace === 'full' && sights.length > 1 && !day.returnTo && clock !== null && clock < 16*60) {
  const [extra,extraDuration] = sights[(visitIndex+1)%sights.length];
  add('visit',extra,extraDuration,extra+'، '+day.city);
 }
 if(day.returnLegs) driveLegs(day.returnLegs);
 else if (day.returnTo) drive(day.city,day.returnTo,day.returnMinutes,day.returnTransport);
 else if(day.night)addStay();
 return entries;
}

export function musicLink(title) {
 return 'https://www.youtube.com/results?'+new URLSearchParams({search_query:title});
}

export function mapSearch(query) {
 return 'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query});
}

function describe(entry) {
 return entry.title+' · '+clockLabel(entry.minute)+(entry.length === null ? '' : '، '+number.format(entry.length)+' دقیقه')+
  (entry.breakMinutes ? ' با '+number.format(entry.breakMinutes)+' دقیقه استراحت پیشنهادی' : '')+'.';
}

export function answerTrip(question, day, entries, context = {}) {
 const city = cityGuide(day.city);
 const meal = entries.find(entry=>entry.kind === 'meal');
 const visits = entries.filter(entry=>entry.kind === 'visit');
 const stop = visits.find(entry=>question.includes(entry.title)) ?? (/(دوم|بعدی)/.test(question) ? visits[1] : undefined) ?? visits.find(entry=>entry.title === context.stop) ?? visits[0];
 const reply = (topic,text,links=[]) => ({topic,text,links});
 const topic = /اقامت|هتل|شب کجا|بوم گردی|ویلا/.test(question) ? 'stay' :
  /آهنگ|موسیقی|گوش/.test(question) ? 'music' :
  /ناهار|خوراک|غذا|رستوران|شام/.test(question) ? 'food' :
  /معرفی|درباره|تاریخچه/.test(question) ? 'city' :
  /حرکت|برگشت|رانندگی|چند ساعت|رسیدن|راه چقدر/.test(question) ? 'drive' :
  /بودجه|هزینه|قیمت/.test(question) ? 'budget' :
  /جایگزین|جای دیگه|بارون|باران/.test(question) ? 'alternative' :
  /توقف|دیدنی|وایس|بمون|بازدید/.test(question) ? 'stop' :
  /ساعت|چقدر|کجاست|بعدش|آدرسش|لینکش/.test(question) ? context.topic ?? 'stop' : 'overview';
 if (topic === 'stay') {
  if (!day.night) return reply(topic,'این روز اقامت شبانه در برنامه ندارد.');
  const mapped=(day.guideStays??[]).filter(s=>mappedStayURL(s.id));
  if(mapped.length)return reply(topic,'اولویت اقامت در '+day.city+' · '+mapped.map(s=>s.name).join('، ')+'؛ قیمت و ظرفیت را جدا بررسی کن.',mapped.map(s=>[s.name,mappedStayURL(s.id)]));
  const suggested=day.places?.stays??[];
  if(suggested.length)return reply(topic,'اقامت پیشنهادی در '+day.city+' · '+suggested.join('، '),suggested.map(name=>[name,mapSearch(name+'، '+day.city)]));
  const [name,area,url] = city?.stay ?? [];
  const links = [['جست‌وجوی اقامت در '+day.city,mapSearch('اقامتگاه در '+day.city)]];
  if (!name) return reply(topic,'برای '+day.city+' گزینهٔ مشخصی در راهنما ندارم. اقامتگاه‌های مقصد را روی نقشه بررسی کن.',links);
  return reply(topic,name+'، '+area+'. قیمت، ظرفیت و ساعت پذیرش را برای تاریخ سفرت بررسی کن.',[['جزئیات اقامتگاه',url],...links]);
 }
 if (topic === 'music') {
  const music = city?.music ?? 'موسیقی بی‌کلام ایرانی';
  return reply(topic,'برای این بخش از مسیر '+music+' را امتحان کن.',[['یافتن موسیقی',musicLink(music)]]);
 }
 if (topic === 'food') return reply(topic,[meal ? describe(meal) : 'وعدهٔ غذایی جداگانه در این روز ثبت نشده است.',day.food ? 'برای غذای محلی '+day.food+' را امتحان کن.' : ''].filter(Boolean).join(' '),[['غذاخوری‌های '+day.city,mapSearch('رستوران محلی در '+day.city)]]);
 if (topic === 'city') return reply(topic,city?.about ?? 'راهنمای اختصاصی '+day.city+' هنوز اضافه نشده است.');
 if (topic === 'budget') {
  const total = context.budget ? 'سقف بودجهٔ گروه '+number.format(context.budget)+' میلیون تومان است. ' : '';
  return reply(topic,total+'تقسیم هزینه در سه حالت بالای برنامه آمده. قیمت اقامت و ورودی جاذبه‌ها را برای تاریخ سفر بررسی کن.');
 }
 if (topic === 'alternative') {
  const alternatives = (city?.stops ?? []).filter(([title])=>!visits.some(entry=>entry.title === title));
  return alternatives.length ? reply(topic,'برای تغییر برنامه، '+alternatives[0][0]+' را بررسی کن. برای هوای بارانی، پیش از رفتن سرپوشیده بودن و ساعت فعالیت را چک کن.',[['نقشهٔ جایگزین',mapSearch(alternatives[0][0]+' '+day.city)]]) :
   reply(topic,'برای این روز جایگزین مشخصی در راهنما ندارم.',[['جاهای دیدنی '+day.city,mapSearch('جاهای دیدنی '+day.city)]]);
 }
 if (topic === 'drive') {
  const drives = entries.filter(entry=>entry.kind === 'drive');
  const directions = drives.map(entry=>legLink(entry));
  return reply(topic,drives.length ? drives.map(entry=>describe(entry)+(entry.length === null ?
   (entry.transport && entry.transport !== 'road' ? ' ساعت و مدت را از روی بلیت بررسی کن.' : ' مدت رانندگی را روی نقشه ببین.') : '')).join(' ') :
   'در برنامهٔ امروز جابه‌جایی بین‌شهری وجود ندارد.',directions.map(({label,url})=>[label,url]));
 }
 if (topic === 'stop') return {...reply(topic,stop ? describe(stop) : 'توقف گردشگری برای این روز ثبت نشده است.',stop?.map ? [['نقشهٔ توقف',mapSearch(stop.map)]] : []),stop:stop?.title};
 return reply(topic,entries.map(describe).join(' '));
}
