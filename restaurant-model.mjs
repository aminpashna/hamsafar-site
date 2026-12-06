export const restaurantServices={breakfast:'صبحانه',lunch:'ناهار',dinner:'شام'};
export const restaurantAmenities=['پارکینگ','پارکینگ اتوبوس','فضای باز','تراس','اتاق خصوصی','تخت سنتی','موسیقی زنده','صندلی کودک','فضای بازی کودک','ورودی بدون پله','دسترسی ویلچر','سرویس مناسب توان‌یابان','اینترنت وای‌فای','نمازخانه','پذیرش گروه و تور','سرویس بهداشتی','غذای گیاهی','بیرون‌بر'];
export const restaurantDiets=['گیاهی','وگان','بدون گلوتن طبق اعلام رستوران','کم‌نمک','بدون لبنیات طبق اعلام رستوران'];
export const restaurantStates={draft:'پیش‌نویس',published:'منتشرشده',paused:'رزرو آنلاین متوقف',suspended:'متوقف توسط مدیریت',pending:'منتظر پاسخ رستوران',confirmed:'رزرو تأییدشده',seated:'مهمان پذیرش شد',completed:'مراجعه تکمیل شد',cancelled:'لغوشده',declined:'پذیرفته نشد',expired:'مهلت پاسخ تمام شد',no_show:'عدم مراجعه'};
export const restaurantOrderStates={pending:'منتظر تأیید',accepted:'سفارش پذیرفته شد',preparing:'در حال آماده‌سازی',ready:'آماده سرو',served:'سرو شد',cancelled:'لغوشده'};
export const restaurantToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function restaurantValidDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;}
export function restaurantAddDays(d,n){return new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);}
export function restaurantMinutes(v){if(typeof v!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(v))return NaN;const [h,m]=v.split(':').map(Number);return h*60+m;}
export const restaurantClock=m=>[Math.floor(m/60)%24,m%60].map(n=>String(n).padStart(2,'0')).join(':');
export function restaurantTimestamp(date,minutes){return Date.parse(date+'T00:00:00+03:30')+minutes*60000;}
export function restaurantSlots(start,end){const out=[];for(let s=Math.floor(start/900000)*900000;s<end;s+=900000)out.push(s);return out;}
export const restaurantText=(v,n=200)=>typeof v==='string'?v.trim().slice(0,n):'';
export const restaurantNumber=(v,d=0)=>v===''||v===undefined||v===null?d:Number(v);
export const restaurantPhone=v=>restaurantText(v,24).replace(/[۰-۹٠-٩]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.includes(d)?'۰۱۲۳۴۵۶۷۸۹'.indexOf(d):'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
export function restaurantNormalize(raw={}){
 const t=restaurantText,n=restaurantNumber,d=raw.details||{},l=raw.location||{},p=raw.policies||{},o=raw.operator||{};
 const details={};for(const k of ['description','specialties','childPolicy','accessibility','musicDetails','groupPolicy','website','instagram'])details[k]=t(d[k],k==='description'?3000:1000);
 details.amenities=Array.isArray(d.amenities)?[...new Set(d.amenities.filter(v=>restaurantAmenities.includes(v)))]:[];
 const policies={};
 for(const [k,def]of Object.entries({durationMinutes:90,bufferMinutes:15,minNoticeMinutes:30,horizonDays:90,responseMinutes:60,preorderMinutes:30,kitchenCapacity:40,cancellationHours:12,refundPercent:100,lateRefundPercent:0,taxPercent:0,servicePercent:0,coverCharge:0,minSpend:0,depositAmount:0}))policies[k]=n(p[k],def);
 policies.bookingMode=p.bookingMode==='instant'?'instant':'request';policies.depositBasis=p.depositBasis==='person'?'person':'booking';
 for(const k of ['cancellationNote','extraRules','lateArrivalPolicy'])policies[k]=t(p[k],1800);
 return {name:t(raw.name,120),branch:t(raw.branch,100),city:t(raw.city,80),province:t(raw.province,80),cuisine:t(raw.cuisine,120),details,policies,
 operator:{name:t(o.name,100),phone:restaurantPhone(o.phone),relationship:['مالک','مدیر رستوران','نماینده مالک'].includes(o.relationship)?o.relationship:'مدیر رستوران',license:t(o.license,200)},
 location:{address:t(l.address,600),latitude:l.latitude===''||l.latitude==null?null:Number(l.latitude),longitude:l.longitude===''||l.longitude==null?null:Number(l.longitude),directions:t(l.directions,1000),publicPhone:restaurantPhone(l.publicPhone),parking:t(l.parking,1000)},declaration:raw.declaration===true};
}
export function restaurantValidate(a,{photos=0,tables=0,hours=0,items=0,publish=false}={}){
 const p=a.policies,l=a.location;
 if(Object.values(p).filter(v=>typeof v==='number').some(v=>!Number.isSafeInteger(v)||v<0||v>1e10))throw Error('مبالغ و مقادیر عددی باید صحیح و نامنفی باشند.');
 if(p.durationMinutes<15||p.durationMinutes>360||p.durationMinutes%15||p.bufferMinutes>120||p.bufferMinutes%15||p.minNoticeMinutes>10080||p.preorderMinutes>10080||p.horizonDays<1||p.horizonDays>365||p.responseMinutes<5||p.responseMinutes>240||p.kitchenCapacity<1||p.kitchenCapacity>1000||p.refundPercent>100||p.lateRefundPercent>100||p.cancellationHours>720||p.taxPercent>100||p.servicePercent>100)throw Error('مدت میز، فاصله رزرو، ظرفیت آشپزخانه و درصدها را بررسی کن. مدت میز و آماده‌سازی میز باید مضرب ۱۵ دقیقه باشد.');
 if(l.latitude!==null&&(!Number.isFinite(l.latitude)||Math.abs(l.latitude)>90)||l.longitude!==null&&(!Number.isFinite(l.longitude)||Math.abs(l.longitude)>180))throw Error('مختصات معتبر نیست.');
 if(!publish)return;
 if(!a.name||!a.province||!a.city||!a.cuisine||a.details.description.length<40||!l.address||l.latitude===null||l.longitude===null||!l.publicPhone)throw Error('نام، شهر، سبک غذا، معرفی حداقل ۴۰ حرفی، تلفن عمومی، نشانی و لوکیشن دقیق را کامل کن.');
 if(!a.operator.name||!/^09\d{9}$/.test(a.operator.phone)||!a.declaration)throw Error('نام و موبایل مدیر و تعهد صحت اطلاعات الزامی است.');
 if(photos<3||tables<1||hours<1||items<1)throw Error('برای انتشار حداقل ۳ عکس، یک میز فعال، یک وعده کاری و یک غذای موجود لازم است.');
}
export function restaurantNormalizeItem(raw={}){
 const d=raw.details||{},t=restaurantText,n=restaurantNumber;
 const options=Array.isArray(d.options)?d.options.map(x=>({id:t(x.id,60),name:t(x.name,100),price:n(x.price),available:x.available!==false})):[];
 const a={name:t(raw.name,120),categoryId:t(raw.categoryId,36),price:n(raw.price),available:raw.available!==false,serviceLimit:n(raw.serviceLimit,50),details:{description:t(d.description,1600),kind:d.kind==='package'?'package':'dish',serves:n(d.serves,1),portion:t(d.portion,100),prepMinutes:n(d.prepMinutes,30),photoId:t(d.photoId,36),allergens:t(d.allergens,800),diets:Array.isArray(d.diets)?d.diets.filter(v=>restaurantDiets.includes(v)):[],services:Array.isArray(d.services)?[...new Set(d.services.filter(v=>Object.hasOwn(restaurantServices,v)))]:Object.keys(restaurantServices),options}};
 if(!a.name||!a.categoryId||!Number.isSafeInteger(a.price)||a.price<1000||a.price>1e10||!Number.isInteger(a.serviceLimit)||a.serviceLimit<0||a.serviceLimit>10000||!Number.isInteger(a.details.serves)||a.details.serves<1||a.details.serves>100||!Number.isInteger(a.details.prepMinutes)||a.details.prepMinutes<0||a.details.prepMinutes>1440||!a.details.services.length||options.length>12||new Set(options.map(o=>o.id)).size!==options.length||options.some(o=>!o.id||!o.name||!Number.isSafeInteger(o.price)||o.price<0||o.price>1e9))throw Error('نام، دسته، قیمت، سهمیه، زمان آماده‌سازی و افزودنی‌های غذا را بررسی کن.');
 return a;
}
export function restaurantNormalizeHours(rows){
 if(!Array.isArray(rows)||rows.length>21)throw Error('حداکثر ۲۱ وعده هفتگی ثبت کن.');
 const result=rows.map(r=>{
 const start=restaurantMinutes(r.start),end=restaurantMinutes(r.end)+(r.nextDay===true?1440:0),last=restaurantMinutes(r.lastOrder)+(r.lastOrderNextDay===true?1440:0);
 if(!Number.isInteger(r.weekday)||r.weekday<0||r.weekday>6||!Object.hasOwn(restaurantServices,r.service)||![start,end,last].every(Number.isFinite)||start%15||end%15||last%15||end<=start||end-start>1440||last<start||last>end)throw Error('روز، وعده و ساعت‌ها معتبر نیست؛ ساعت‌ها را با فاصله ۱۵ دقیقه تنظیم کن.');
 return {weekday:r.weekday,service:r.service,start_minute:start,end_minute:end,last_order_minute:last};
 });
 if(new Set(result.map(r=>r.weekday+':'+r.service)).size!==result.length)throw Error('هر وعده برای هر روز فقط یک بار ثبت می‌شود.');return result;
}
export function restaurantChooseTables(tables,locked,slots,guests,{spaceId='',tableIds=[]}={}){
 const unavailable=new Set(locked.filter(x=>slots.includes(x.slot)).map(x=>x.table_id));
 const eligible=tables.filter(t=>t.active&&(!spaceId||t.space_id===spaceId)&&!unavailable.has(t.id));
 const fits=group=>group.reduce((n,t)=>n+t.min_guests,0)<=guests&&group.reduce((n,t)=>n+t.max_guests,0)>=guests;
 const compatible=group=>group.length===1||group.length<=3&&group.every(t=>t.combine_group&&t.combine_group===group[0].combine_group&&t.space_id===group[0].space_id);
 if(tableIds.length){const selected=eligible.filter(t=>tableIds.includes(t.id));if(selected.length!==tableIds.length||!fits(selected)||!compatible(selected))throw Error('میز انتخابی برای این زمان یا تعداد نفرات در دسترس نیست.');return selected;}
 const candidates=eligible.filter(t=>fits([t])).map(t=>[t]),groups=new Map();
 for(const t of eligible)if(t.combine_group){const key=t.space_id+':'+t.combine_group;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(t);}
 for(const group of groups.values())for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){if(fits([group[i],group[j]]))candidates.push([group[i],group[j]]);for(let k=j+1;k<group.length;k++)if(fits([group[i],group[j],group[k]]))candidates.push([group[i],group[j],group[k]]);}
 candidates.sort((x,y)=>x.reduce((s,t)=>s+t.max_guests,0)-y.reduce((s,t)=>s+t.max_guests,0)||x.length-y.length);
 if(!candidates.length)throw Error('میز مناسب این تعداد نفرات در ساعت انتخابی خالی نیست.');return candidates[0];
}
export function restaurantQuote(r,request,availability={},now=Date.now()){
 const {date,service,time}=request,guests=Number(request.guests),p=r.policies;
 if(!restaurantValidDate(date)||!Object.hasOwn(restaurantServices,service)||!Number.isInteger(guests)||guests<1||guests>100)throw Error('تاریخ، وعده و تعداد نفرات را بررسی کن.');
 if(date<restaurantToday()||date>restaurantAddDays(restaurantToday(),p.horizonDays))throw Error('تاریخ خارج از روزهای قابل رزرو است.');
 const weekday=new Date(date+'T12:00:00Z').getUTCDay(),h=r.hours.find(h=>h.weekday===weekday&&h.service===service);
 if(!h||r.exceptions?.some(e=>e.date===date&&e.service===service&&e.closed))throw Error('رستوران در این وعده پذیرش ندارد.');
 let minute=restaurantMinutes(time);if(!Number.isFinite(minute)||minute%15)throw Error('ساعت را در بازه‌های ۱۵ دقیقه‌ای انتخاب کن.');if(minute<h.start_minute&&h.end_minute>1440)minute+=1440;
 const start=restaurantTimestamp(date,minute),end=start+p.durationMinutes*60000,occupiedUntil=end+p.bufferMinutes*60000;
 if(minute<h.start_minute||minute+p.durationMinutes>h.end_minute)throw Error('این ساعت با زمان پذیرش یا مدت استفاده از میز سازگار نیست.');
 if(start-now<p.minNoticeMinutes*60000)throw Error('مهلت پیش از رزرو رعایت نشده است.');
 const slots=restaurantSlots(start,occupiedUntil),tables=restaurantChooseTables(r.tables.filter(t=>r.spaces.some(s=>s.id===t.space_id&&s.active)),availability.tableSlots||[],slots,guests,{spaceId:restaurantText(request.spaceId,36),tableIds:Array.isArray(request.tableIds)?[...new Set(request.tableIds.map(v=>restaurantText(v,36)))]:[]});
 const requested=request.items??[];if(!Array.isArray(requested)||requested.length>40)throw Error('حداکثر ۴۰ انتخاب غذا مجاز است.');
 const serveMinute=request.serveTime?restaurantMinutes(request.serveTime):minute;
 const servedMinute=serveMinute<h.start_minute&&h.end_minute>1440?serveMinute+1440:serveMinute;
 const serveAt=restaurantTimestamp(date,servedMinute);
 if(requested.length&&(!Number.isFinite(servedMinute)||servedMinute%15||serveAt<start||serveAt>=end||servedMinute>h.last_order_minute))throw Error('زمان سرو غذا باید در مدت رزرو و پیش از آخرین سفارش آشپزخانه باشد.');
 const lines=requested.map(line=>{
 const item=r.menu.find(i=>i.id===line.itemId),quantity=Number(line.quantity),ids=Array.isArray(line.options)?[...new Set(line.options.map(v=>restaurantText(v,60)))]:[];
 if(!item||!item.available||!r.categories.some(c=>c.id===item.categoryId&&c.active)||!item.details.services.includes(service)||!Number.isInteger(quantity)||quantity<1||quantity>100)throw Error('غذا، تعداد یا وعده قابل سفارش معتبر نیست.');
 const options=item.details.options.filter(o=>ids.includes(o.id));if(options.length!==ids.length||options.some(o=>!o.available))throw Error('یکی از افزودنی‌ها موجود نیست.');
 if(serveAt-now<Math.max(p.preorderMinutes,item.details.prepMinutes)*60000)throw Error('برای آماده‌سازی «'+item.name+'» زمان کافی باقی نمانده است.');
 return {itemId:item.id,name:item.name,quantity,unitPrice:item.price+options.reduce((n,o)=>n+o.price,0),options,portion:item.details.portion,kind:item.details.kind,allergens:item.details.allergens,serves:item.details.serves};
 });
 const amounts=new Map();for(const line of lines)amounts.set(line.itemId,(amounts.get(line.itemId)||0)+line.quantity);
 for(const [id,quantity]of amounts){const item=r.menu.find(i=>i.id===id),limit=(r.inventory||[]).find(i=>i.item_id===id&&i.date===date&&i.service===service)?.quantity??item.serviceLimit,used=(availability.foodAllocations||[]).filter(i=>i.item_id===id&&i.date===date&&i.service===service).reduce((n,i)=>n+i.quantity,0);if(used+quantity>limit)throw Error('موجودی «'+item.name+'» برای این تعداد کافی نیست.');}
 const foodCount=lines.reduce((n,l)=>n+l.quantity*l.serves,0),kitchenSlot=Math.floor(serveAt/900000)*900000,kitchenUsed=(availability.kitchenAllocations||[]).filter(k=>k.slot===kitchenSlot).reduce((n,k)=>n+k.quantity,0);
 if(foodCount+kitchenUsed>p.kitchenCapacity)throw Error('ظرفیت آماده‌سازی غذا در این زمان تکمیل است؛ زمان دیگری انتخاب کن.');
 const subtotal=lines.reduce((n,l)=>n+l.quantity*l.unitPrice,0),coverCharge=p.coverCharge*guests,serviceCharge=Math.round((subtotal+coverCharge)*p.servicePercent/100),tax=Math.round((subtotal+coverCharge+serviceCharge)*p.taxPercent/100),total=subtotal+coverCharge+serviceCharge+tax;
 if(lines.length&&subtotal<p.minSpend)throw Error('حداقل سفارش غذا '+p.minSpend+' تومان است.');
 const depositRequired=p.depositAmount*(p.depositBasis==='person'?guests:1);
 return {restaurantId:r.id,revision:r.revision,restaurantName:r.name,branch:r.branch,address:r.location.address,point:[r.location.latitude,r.location.longitude],phone:r.location.publicPhone,date,service,time:restaurantClock(minute),serveTime:lines.length?restaurantClock(servedMinute):'',guests,start,end,occupiedUntil,slots,tables:tables.map(t=>({id:t.id,name:t.name,space:r.spaces.find(s=>s.id===t.space_id)?.name||''})),lines,foodCount,kitchenSlot,subtotal,coverCharge,serviceCharge,tax,total,depositRequired,minSpend:p.minSpend,currency:'IRT',policies:structuredClone(p)};
}
export function restaurantRefund(snapshot,paid,now=Date.now()){
 const early=now<=snapshot.start-snapshot.policies.cancellationHours*3600000,percent=early?snapshot.policies.refundPercent:snapshot.policies.lateRefundPercent;
 return {percent,amount:Math.floor(paid*percent/100)};
}
