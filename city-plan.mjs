import {normalize} from './planner.mjs';

const areas = {تهران:[
 {name:'سعادت‌آباد',area:'west',spots:[
  ['مرکز خرید اپال','خرید',70,'اپال',true],
  ['شهربازی اپال','بازی با کودک',75,'اپال',true],
  ['فودکورت اپال','غذا',55,'اپال',true],
  ['کافه‌های اپال','کافه',35,'اپال',true]
 ]},
 {name:'پونک',area:'west',spots:[
  ['مرکز خرید تیراژه ۱','خرید',65,'تیراژه',true],
  ['سرزمین عجایب تیراژه','بازی با کودک',75,'تیراژه',true],
  ['فودکورت تیراژه ۱','غذا',50,'تیراژه',true]
 ]},
 {name:'عباس‌آباد',area:'central',spots:[
  ['باغ کتاب تهران','کتاب و فرهنگ',70,'باغ کتاب',true],
  ['باغ علم کودک باغ کتاب','بازی با کودک',65,'باغ کتاب',true],
  ['پل طبیعت','پیاده‌روی',45,'آب و آتش',false],
  ['فودکورت راه چوبی','غذا',55,'آب و آتش',true]
 ]},
 {name:'تجریش و باغ فردوس',area:'north',spots:[
  ['بازار تجریش','خرید',55,'تجریش',true],
  ['رستوران نایب تجریش','غذا',60,'تجریش',true],
  ['موزه سینما در باغ فردوس','کتاب و فرهنگ',70,'باغ فردوس',true],
  ['باغ فردوس','پیاده‌روی',35,'باغ فردوس',false],
  ['کافه‌های باغ فردوس','کافه',35,'باغ فردوس',true]
 ]}],
 اصفهان:[{name:'جلفا',spots:[
  ['کلیسای وانک','کتاب و فرهنگ',80,'وانک',true],
  ['میدان جلفا','پیاده‌روی',40,'جلفا',false],
  ['کافه‌های میدان جلفا','کافه',55,'جلفا',true]
 ]}],
 شیراز:[{name:'مجموعهٔ وکیل',spots:[
  ['بازار وکیل','خرید',80,'وکیل',true],
  ['حمام وکیل','کتاب و فرهنگ',60,'وکیل',true],
  ['گشت اطراف میدان شهرداری شیراز','پیاده‌روی',40,'مرکز شهر',false]
 ]}],
 مشهد:[{name:'کوهسنگی',spots:[
  ['پارک کوهسنگی','پیاده‌روی',80,'کوهسنگی',false],
  ['موزهٔ بزرگ خراسان','کتاب و فرهنگ',75,'کوهسنگی',true]
 ]}]
};
const interests = {
 'خرید':/خرید|پاساژ|مرکز خرید|بازار/,
 'بازی با کودک':/خانه بازی|شهربازی|پارک بازی/,
 'غذا':/غذا|رستوران|ناهار|شام|فودکورت/,
 'کافه':/کافه|قهوه/,
 'پیاده‌روی':/پارک|پیاده روی|طبیعت|فضای باز|قدم/,
 'کتاب و فرهنگ':/کتاب|موزه|فرهنگ|هنر|سینما/
};
const hourWords={نیم:0.5,یه:1,یک:1,دو:2,سه:3,چهار:4,پنج:5,شش:6,هفت:7,هشت:8};

const priorities = {
 couple:{'کافه':5,'پیاده‌روی':4,'کتاب و فرهنگ':3,'غذا':2},
 family:{'خرید':3,'غذا':4,'پیاده‌روی':3,'کتاب و فرهنگ':2,'کافه':1},
 children:{'بازی با کودک':6,'غذا':4,'خرید':2,'پیاده‌روی':2,'کتاب و فرهنگ':1},
 quiet:{'کافه':4,'پیاده‌روی':3,'کتاب و فرهنگ':3}
};

export function readCityRequest(text) {
 const typed = normalize(text);
 const hour = typed.match(/(\d+(?:\.\d+)?|نیم|یه|یک|دو|سه|چهار|پنج|شش|هفت|هشت)\s*ساعت/u)?.[1];
 const minute = typed.match(/(\d+)\s*دقیقه/u)?.[1];
 const hours = hour ? (hourWords[hour] ?? Number(hour)) : 0;
 const half = hour && /ساعت\s*و\s*نیم/.test(typed) ? 30 : 0;
 const duration = hour || minute ? Math.round(hours*60+half+Number(minute ?? 0)) : null;
 const neighborhood = typed.match(/سعادت\s*آباد|پونک|عباس\s*آباد|تجریش|باغ فردوس/u)?.[0];
 const area = /غرب تهران|غرب شهر|پونک|سعادت\s*آباد/.test(typed) ? 'west' :
  /تجریش|باغ فردوس|شمال تهران|شمال شهر/.test(typed) ? 'north' :
  /عباس\s*آباد|مرکز تهران|مرکز شهر/.test(typed) ? 'central' : '';
 const adultsOnly = /بدون (بچه|کودک)|بچه.{0,12}(نداریم|نمیاد)|فقط بزرگسال/.test(typed);
 const withChildren = !adultsOnly && /بچه|کودک|فرزند|خانه بازی|شهربازی/.test(typed);
 const romantic = /عاشقانه|رمانتیک|قرار عاشقانه|با همسر|با عشقم/.test(typed);
 const partyText = typed.match(/(\d+|یه|یک|دو|سه|چهار|پنج|شش|هفت|هشت)\s*نفر/u)?.[1];
 const couple = romantic || /دو\s*نفره|دوتایی|دوتامون/.test(typed) || partyText && Number(hourWords[partyText] ?? partyText) === 2 && !/خانواد|خونواد/.test(typed);
 const group = withChildren ? 'children' : couple ? 'couple' : /خانواد|خونواد/.test(typed) ? 'family' : '';
 const party = partyText ? Number(hourWords[partyText] ?? partyText) : couple ? 2 : null;
 const weekday = typed.match(/جمعه|پنج *شنبه|چهار *شنبه|سه *شنبه|دو *شنبه|یک *شنبه|شنبه/u)?.[0]?.replace(/ /g,'');
 return {duration,area,neighborhood,weekday,group,party,quiet:/آرام|خلوت|دنج/.test(typed),indoor:/سرپوشیده|باران|بارون/.test(typed),
  liked:Object.entries(interests).filter(([,regex])=>regex.test(typed)).map(([category])=>category)};
}

export function nextCityDate(weekday, now = new Date()) {
 if (!weekday) return '';
 const names = ['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنج‌شنبه','جمعه','شنبه'].map(name=>normalize(name).replace(/ /g,''));
 const wanted = names.indexOf(weekday);
 if (wanted < 0) return '';
 const parts = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tehran',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now);
 const local = Object.fromEntries(parts.filter(part=>part.type !== 'literal').map(part=>[part.type,Number(part.value)]));
 const day = new Date(Date.UTC(local.year,local.month-1,local.day));
 day.setUTCDate(day.getUTCDate()+(wanted-day.getUTCDay()+7)%7);
 return day.toISOString().slice(0,10);
}

export function cityPlans({city='تهران',time,duration,area,neighborhood,indoor,liked,group='',quiet=false}) {
 const [hour,minute] = time.split(':').map(Number);
 const start = hour*60+minute;
 const plans = [];
 for (const district of areas[city] ?? []) {
  if (city === 'تهران' && area && area !== district.area) continue;
  const matching = spot=>liked.includes(spot[1]);
  const score = spot=>Number(matching(spot))*10+(priorities[group]?.[spot[1]] ?? 0)+(quiet ? priorities.quiet[spot[1]] ?? 0 : 0);
  const choices = district.spots.filter(spot=>(!indoor || spot[4]) &&
   (spot[1] !== 'بازی با کودک' || group === 'children' || matching(spot)));
  if (!choices.length) continue;
  const ranked = [...choices].sort((a,b)=>score(b)-score(a));
  const count = duration >= 210 ? 4 : duration >= 135 ? 3 : duration >= 80 ? 2 : 1;
  const picked = ranked.slice(0,count).sort((a,b)=>choices.indexOf(a)-choices.indexOf(b));
  const transfers = picked.map((spot,index)=>index===0 ? 0 : spot[3]===picked[index-1][3] ? 5 : 20);
  const transferTotal = transfers.reduce((sum,t)=>sum+t,0);
  const available = duration-transferTotal;
  const suggested = picked.reduce((sum,spot)=>sum+spot[2],0);
  let cursor = start;
  const items = [];
  for (const [index,[name,category,minutes]] of picked.entries()) {
   const transfer = transfers[index];
   if (transfer) {
    items.push({start:cursor,end:cursor+transfer,category:'جابه‌جایی',name:'زمان تقریبی تا توقف بعدی'});
    cursor += transfer;
   }
   const length = Math.floor(minutes*Math.min(1,available/suggested));
   items.push({start:cursor,end:cursor+length,category,name});
   cursor += length;
  }
  const matched = picked.reduce((sum,spot)=>sum+score(spot),0);
  const missing = liked.filter(category=>!picked.some(spot=>spot[1]===category));
  const affinity = neighborhood && normalize(district.name).replace(/\s/g,'').includes(neighborhood.replace(/\s/g,'')) ? 100 : 0;
  plans.push({district:district.name,items,matched,missing,affinity,free:start+duration-cursor});
 }
 return plans.sort((a,b)=>(b.affinity+b.matched)-(a.affinity+a.matched) || a.free-b.free);
}
