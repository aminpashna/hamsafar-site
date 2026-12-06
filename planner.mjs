const rows = [
 ['کردان','البرز',85,58,2,5.5,'quiet',true,'پیاده‌روی در بافت روستا','استراحت در اقامتگاه و گشت کوتاه در اطراف روستا'],
 ['طالقان','البرز',140,104,3,6.5,'quiet',true,'گشت روستاهای طالقان و تماشای چشم‌انداز در مسیر','گشت صبحگاهی در شهرک طالقان'],
 ['برغان','البرز',90,63,2,5,'history',true,'گردش در بافت قدیمی برغان','گشت صبحگاهی در روستا و خرید سوغات'],
 ['آهار','شمیرانات',85,50,1.8,0,'nature',false,'پیاده‌روی در مسیرهای روستا تا جایی که همراهان راحت‌اند',''],
 ['میگون','شمیرانات',85,55,2.4,6,'nature',true,'گشت سبک در میگون و توقف برای ناهار','پیاده‌روی کوتاه در فشم پیش از برگشت'],
 ['لواسان','شمیرانات',65,42,2.1,0,'quiet',true,'گردش در شهر و ناهار در لواسان',''],
 ['افجه','شمیرانات',80,52,1.8,0,'nature',false,'گشت روستایی و در صورت آمادگی پیاده‌روی در مسیر دشت هویج',''],
 ['دماوند','تهران',105,76,2.5,5.8,'quiet',true,'گشت محله‌های قدیمی دماوند و توقف برای ناهار','گردش کوتاه در آبسرد و بازگشت'],
 ['فیروزکوه','تهران',155,145,2.8,6,'nature',false,'گشت در فیروزکوه و در صورت مناسب بودن شرایط بازدید از محدودهٔ جلیزجند','پیاده‌روی صبحگاهی در مسیر مناسب فصل و بازگشت'],
 ['ایوانکی','سمنان',100,79,2.1,0,'history',true,'دیدن نمای کاروانسرا و گشت در بافت شهر',''],
 ['گرمسار','سمنان',130,110,2.8,5.7,'history',true,'گشت در شهر و بازدید از جاذبه‌های تاریخیِ باز','گردش صبحگاهی در آرادان و بازگشت'],
 ['قزوین','قزوین',145,153,3.3,7,'history',true,'گردش در سعدالسلطنه و بافت تاریخی','بازدید از چهل‌ستون و گشت در خیابان سپه'],
 ['الموت','قزوین',235,240,4.1,8,'nature',false,'گشت در روستاهای منطقه و تماشای چشم‌انداز کوهستان','در صورت باز بودن مسیر، بازدید از قلعهٔ الموت'],
 ['کاشان','اصفهان',175,245,4,8.5,'history',true,'دیدن خانه‌های تاریخی و گردش در بازار','بازدید از باغ فین و بازگشت'],
 ['نیاسر','اصفهان',205,268,4,8.3,'history',true,'گردش در نیاسر و دیدن چهارطاقی','گشت صبحگاهی در نیاسر پیش از بازگشت'],
 ['محلات','مرکزی',220,268,4,8,'quiet',true,'گشت در شهر و بازدید از مراکز عرضهٔ گل','پیاده‌روی کوتاه در محدودهٔ سرچشمه'],
 ['نوشهر','مازندران',230,190,4.6,10,'nature',true,'گردش ساحلی و ناهار در نوشهر','گردش در سی‌سنگان در صورت مناسب بودن هوا'],
 ['چالوس','مازندران',215,180,4.3,9,'nature',true,'قدم‌زدن در ساحل و گشت شهری','گردش در محدودهٔ نمک‌آبرود پیش از بازگشت'],
 ['کلاردشت','مازندران',270,215,4.8,9.7,'nature',true,'گشت در حسن‌کیف و تماشای چشم‌انداز کوهستان','گردش کوتاه در رودبارک در صورت مناسب بودن شرایط'],
 ['پلور','مازندران',140,103,2.8,6,'nature',true,'توقف در روستا و تماشای چشم‌انداز دماوند','گشت سبک در مسیرهای در دسترس اطراف پلور'],
 ['آبعلی','تهران',100,68,2.1,0,'nature',true,'گشت کوتاه در آبعلی و ناهار در مسیر',''],
 ['فشم','شمیرانات',70,39,2.3,5.5,'nature',true,'گشت کنار مسیر شهری و توقف برای ناهار','گردش کوتاه در میگون و بازگشت']
];
export const destinations = rows.map(([name, province, minutes, km, dayCost, nightCost, mood, family, first, second]) =>
 ({name, province, minutes, km, dayCost, nightCost, mood, family, first, second}));
export function normalize(value) {
 return value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15))
  .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/‌/g, ' ').replace(/[٫]/g, '.');
}
export function parsePrompt(value) {
 const input = normalize(value);
 const options = {};
 if (/(دو *روز|2 *روز|۱ شب|یه شب|یک شب|1 *شب|پنج\s*شنبه.{0,12}جمعه)/u.test(input)) options.days = '2';
 else if (/(یه *روز|یک *روز|1 *روز)/u.test(input)) options.days = '1';
 if (/(بچه|کودک|خانواد)/u.test(input)) options.group = 'family';
 else if (/(دوستان|دوستام|رفیق)/u.test(input)) options.group = 'friends';
 else if (/(دونفر|دو نفر|همسر)/u.test(input)) options.group = 'couple';
 else if (/(تنها|انفرادی)/u.test(input)) options.group = 'solo';
 if (/(خلوت|آرام|اروم|شلوغ.{0,8}نمی)/u.test(input)) options.mood = 'quiet';
 else if (/(تاریخی|موزه|بافت قدیم)/u.test(input)) options.mood = 'history';
 else if (/(جنگل|طبیعت|کوه|ساحل|دریا)/u.test(input)) options.mood = 'nature';
 const budget = input.match(/([\d]+(?:\.\d+)?)\s*میلیون/u);
 if (budget && Number(budget[1]) > 0) options.budget = budget[1];
 return {options, near: /نزدیک|رانندگی کم/u.test(input)};
}
export function recommend({days, group, mood, budget, near, refine,feedback=[]}) {
 const verdict=name=>feedback.find(item=>normalize(item.name).trim()===normalize(name).trim())?.value??0;
 const factor = {solo:0.65,couple:0.85,family:1,friends:1.15}[group];
 return destinations.filter(place => verdict(place.name)!==-1 && (days === '2' ? place.nightCost > 0 : place.minutes <= 155))
  .map(place => {
   const base = days === '2' ? place.nightCost : place.dayCost;
   const cost = Math.round(base * factor * 10) / 10;
   const proximity = near || refine.has('near');
   const score = verdict(place.name)*32+(mood === place.mood ? 45 : 0) + (group === 'family' && place.family ? 18 : 0)
    + (refine.has('quiet') && place.mood === 'quiet' ? 65 : 0)
    - place.minutes * (proximity ? 3 : 0.09) - cost * (refine.has('cheap') ? 13 : 1.2);
   return {...place, cost, score};
  }).filter(place => budget === null || place.cost <= budget)
  .sort((a,b) => b.score - a.score || a.minutes - b.minutes).slice(0,3);
}
