const storageKey='hamsafar-credit-demo-v1';
export const creditTerms=[3,6,12];
export function millionTomans(value){
 const text=String(value??'').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[٬,\s]/g,'').replace('٫','.');
 const result=Math.round(Number(text)*1000000);if(!text||!Number.isSafeInteger(result)||result<0||result>1000000000000)throw Error('مبلغ معتبر تا یک میلیون میلیون تومان وارد کن.');return result;
}
function dateValue(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value??'')||!Number.isFinite(Date.parse(value+'T00:00:00Z'))||new Date(value+'T00:00:00Z').toISOString().slice(0,10)!==value)throw Error('تاریخ شروع معتبر انتخاب کن.');return new Date(value+'T00:00:00Z');}
export function installmentDate(start,months){const base=dateValue(start),day=base.getUTCDate(),date=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth()+months,1)),last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();date.setUTCDate(Math.min(day,last));return date.toISOString().slice(0,10);}
export function creditQuote({total,cash,months,start}){
 if(!Number.isSafeInteger(total)||total<=0||total>1000000000000||!Number.isSafeInteger(cash)||cash<0||cash>total)throw Error('هزینهٔ سفر و پرداخت نقدی را بررسی کن؛ پیش‌پرداخت نباید از هزینه بیشتر باشد.');
 months=Number(months);if(!creditTerms.includes(months))throw Error('یکی از بازه‌های ۳، ۶ یا ۱۲ ماه را انتخاب کن.');dateValue(start);
 const principal=total-cash,base=Math.floor(principal/months),extra=principal%months;
 if(principal>0&&principal<months)throw Error('کسری بودجه برای این تعداد قسط خیلی کم است.');
 const schedule=principal?Array.from({length:months},(_,i)=>({number:i+1,due:installmentDate(start,i+1),amount:base+(i<extra?1:0),paid:false})):[];
 return {total,cash,months,start,principal,fee:0,monthly:Math.ceil(principal/months),totalRepayment:principal,schedule,demo:true};
}
export function readCreditDemo(storage=globalThis.localStorage){try{const rows=JSON.parse(storage.getItem(storageKey)||'[]');return Array.isArray(rows)?rows.filter(r=>r?.demo===true&&typeof r.id==='string'&&Array.isArray(r.schedule)&&r.schedule.length===r.months&&['demo-active','demo-paid','demo-cancelled'].includes(r.status)).slice(0,100):[];}catch{return [];}}
export function createCreditDemo(quote,{scenario,consent,context='سفر نمونه'}={},storage=globalThis.localStorage){
 const checked=creditQuote(quote);if(scenario!=='approved'||consent!==true||!checked.principal)throw Error('ابتدا سناریوی تأیید آزمایشی را اجرا و نمایشی‌بودن آن را تأیید کن.');
 const row={...checked,id:crypto.randomUUID(),code:'HFC-DEMO-'+crypto.randomUUID().slice(0,6).toUpperCase(),context:String(context).slice(0,160),status:'demo-active',created:Date.now()};
 storage.setItem(storageKey,JSON.stringify([row,...readCreditDemo(storage)].slice(0,100)));return row;
}
export function updateCreditDemo(id,{pay,cancel=false}={},storage=globalThis.localStorage){
 const rows=readCreditDemo(storage),record=rows.find(r=>r.id===id);if(!record||record.status!=='demo-active')throw Error('این برنامهٔ اقساط برای تغییر در دسترس نیست.');
 if(cancel)record.status='demo-cancelled';else{const next=record.schedule.findIndex(r=>!r.paid);if(pay!==next)throw Error('فقط قسط بعدی را می‌توان آزمایشی پرداخت کرد.');record.schedule[next].paid=true;if(record.schedule.every(r=>r.paid))record.status='demo-paid';}
 storage.setItem(storageKey,JSON.stringify(rows));return record;
}
export function creditURL(amount,context='سفر نمونه',extra={}){const query=new URLSearchParams({amount:String(Math.max(0,Math.round(Number(amount)||0))),context:String(context).slice(0,160)});for(const key of ['venue','experience','date','guests','nights'])if(extra[key]!=null)query.set(key,String(extra[key]).slice(0,100));return './travel-credit.html?'+query;}
