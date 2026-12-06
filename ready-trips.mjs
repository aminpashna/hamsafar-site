export const packages = {
 couple:{title:'کاشان دونفره',tag:'قرار دونفره',description:'خانهٔ تاریخی، گشت آرام و شام دونفره.', party:'بزرگسال',visit:'خانهٔ بروجردی‌ها',meal:'شام دونفره در کاشان',experience:'قدم‌زدن در محلهٔ تاریخی'},
 family:{title:'کاشان با خانواده',tag:'خانوادگی',description:'باغ، استراحت بین گشت‌ها و زمان آزاد برای بچه‌ها.',party:'خانواده با کودک',visit:'باغ فین',meal:'شام خانوادگی',experience:'گشت کوتاه و زمان آزاد خانوادگی'},
 heritage:{title:'کاشان از نگاه محلی‌ها',tag:'تاریخی',description:'خانه‌های تاریخی، بازار و پیشنهاد گشت با راهنمای محلی.',party:'بزرگسال',visit:'خانهٔ طباطبایی‌ها',meal:'شام با غذای محلی کاشان',experience:'گشت بازار کاشان'}
};
export const services = {stay:'اقامت یک‌شبه',meal:'میز شام',guide:'راهنمای محلی',insurance:'بیمهٔ سفر',doctor:'پزشک همراه سفر'};
export const readyKey = 'hamsafar-ready-draft';

export function packageSchedule(id,dayIndex,chosen=['stay','meal','guide']) {
 const trip = packages[id];
 if (!trip) return [];
 if (dayIndex === 1) return [
  {minute:540,title:'صبحانه و آماده‌شدن برای بازگشت',length:45,kind:'meal'},
  {minute:630,title:'گشت کوتاه در بازار سنتی کاشان',length:60,kind:'visit',map:'بازار سنتی کاشان'},
  {minute:750,title:'حرکت به سمت تهران',length:null,kind:'drive',leg:['کاشان','تهران'],breakMinutes:0}
 ];
 const rows = [
  {minute:480,title:'حرکت از تهران به کاشان',length:225,kind:'drive',leg:['تهران','کاشان'],breakMinutes:15},
  {minute:720,title:'ناهار و استراحت',length:60,kind:'meal'},
  {minute:840,title:trip.visit,length:75,kind:'visit',map:trip.visit+' کاشان'},
  {minute:990,title:trip.experience+(chosen.includes('guide') ? ' با راهنمای محلی در صورت تأیید' : ''),length:60,kind:'visit'}
 ];
 if (chosen.includes('stay')) rows.push({minute:1080,title:'زمان پیشنهادی پذیرش اقامتگاه',length:null,kind:'stay'});
 if (chosen.includes('meal')) rows.push({minute:1170,title:trip.meal,length:90,kind:'meal'});
 return rows;
}
