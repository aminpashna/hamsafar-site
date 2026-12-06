export const roomKinds = { room:'اتاق', suite:'سوئیت یا واحد مستقل', whole:'کل اقامتگاه دربست' };
export const roomWeekdays = [[6,'شنبه'],[0,'یکشنبه'],[1,'دوشنبه'],[2,'سه‌شنبه'],[3,'چهارشنبه'],[4,'پنجشنبه'],[5,'جمعه']];
export const roomAmenityGroups = {
 'حمام و نظافت':['حمام خصوصی','حمام مشترک','سرویس خصوصی','سرویس مشترک','آب گرم','سشوار','لوازم بهداشتی'],
 'آسایش و تجهیزات':['تهویه','گرمایش','اینترنت وای‌فای','تلویزیون','یخچال','آشپزخانه','چای‌ساز','میز کار','گاوصندوق','پردهٔ تاریک‌کننده','عایق صدا'],
 'فضا و دسترسی':['بالکن','تراس خصوصی','ورودی مستقل','ورودی بدون پله','دسترسی ویلچر','چشم‌انداز حیاط','چشم‌انداز شهر','پارکینگ اختصاصی واحد'],
 'امکانات ویژه':['تخت کودک','تخت اضافه','وان','جکوزی اختصاصی','استخر اختصاصی','شومینه','باربیکیو اختصاصی'],
};
export const roomAmenities = Object.values(roomAmenityGroups).flat();
export function roomInteger(value, label, min, max, empty = null) {
  if (value === '' || value == null) return empty;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) throw Error(label + ' معتبر نیست.');
  return parsed;
}
export function normalizeRoomDraft(raw, fixedKind) {
  const cleanText=(v,len)=>typeof v==='string'?v.trim().slice(0,len):'';
  const kind=fixedKind || raw.kind;
  if (!Object.hasOwn(roomKinds,kind)) throw Error('نوع فضا را انتخاب کن.');
  const title=cleanText(raw.title,100);
  if (!title) throw Error('نام اتاق یا واحد را وارد کن.');
  const units=kind==='whole'?1:roomInteger(typeof raw.units==='number'||typeof raw.units==='string'?raw.units:null,'تعداد واحد مشابه',1,100);
  if(units===null)throw Error('تعداد اتاق یا واحد مشابه را وارد کن؛ اگر یک واحد داری، عدد ۱ را بنویس.');
  const basePrice=roomInteger(raw.basePrice,'نرخ پایه',1000,1e10);
  const weekdayPrices={};
  for (const [key,label] of roomWeekdays) {
    const price=roomInteger(raw.weekdayPrices?.[key], 'نرخ '+label,1000,1e10);
    if(price!==null) weekdayPrices[key]=price;
  }
  const d=raw.details||{};
  const details={
    standardPlan:d.standardPlan!==false,
    description:cleanText(d.description,2400),accessNotes:cleanText(d.accessNotes,500),
    specialFeatures:cleanText(d.specialFeatures,650),view:cleanText(d.view,120),beds:cleanText(d.beds,300),bathroom:cleanText(d.bathroom,80),
    area:roomInteger(d.area,'متراژ',1,100000),
    floor:roomInteger(d.floor,'طبقه',-10,100),
    steps:roomInteger(d.steps,'تعداد پله',0,1000),
    baseGuests:roomInteger(d.baseGuests,'ظرفیت پایه',1,100),
    maxGuests:roomInteger(d.maxGuests,'ظرفیت کل',1,100),
    maxAdults:roomInteger(d.maxAdults,'حداکثر بزرگسال',1,100),
    maxChildren:roomInteger(d.maxChildren,'حداکثر کودک',0,100),
    minNights:roomInteger(d.minNights,'حداقل شب',1,90,1),
    amenities:Array.isArray(d.amenities)?[...new Set(d.amenities.filter(v=>roomAmenities.includes(v)))]:[],
  };
  if (details.maxGuests!==null && [details.baseGuests,details.maxAdults,details.maxChildren].some(x=>x!==null&&x>details.maxGuests))
    throw Error('ظرفیت پایه، بزرگسال یا کودک نمی‌تواند بیشتر از ظرفیت کل باشد.');
  return {kind,title,units,basePrice,weekdayPrices,details};
}
export function roomNightRate(room, isoDate, override) {
  const day=new Date(isoDate+'T12:00:00Z').getUTCDay();
  if (Number.isSafeInteger(override?.price)) return {price:override.price,source:'date'};
  if (Number.isSafeInteger(room.weekdayPrices?.[day])) return {price:room.weekdayPrices[day],source:'weekday'};
  return {price:room.basePrice??null,source:'base'};
}
export function roomDraftMissing(room) {
  return [
    ...(!room.details?.description?['توضیحات']:[]),
    ...(!room.details?.maxGuests||!room.details?.baseGuests?['ظرفیت پایه و کل']:[]),
    ...(!room.basePrice?['نرخ پایه']:[]),
    ...(!(room.photoCount??room.photos?.length)?['عکس اختصاصی']:[]),
    ...(room.details?.standardPlan===false&&(!room.ratePlans||room.ratePlans.length===0)?['حداقل یک طرح رزرو']:[]),
  ];
}

export const roomPlanMeals = {
 none:'بدون صبحانه', breakfast:'صبحانه شامل است', half_board:'صبحانه و یک وعده شامل است', full_board:'سه وعده شامل است',
};
export const roomPlanCancellation={
 inherit:'طبق قوانین اقامتگاه', nonrefundable:'غیرقابل‌استرداد', custom:'مهلت و درصد اختصاصی',
};
const standardRoomPlan={id:'standard',title:'نرخ استاندارد',description:'',meal:'standard',priceAdjustment:0,cancellation:'inherit'};
export function normalizeRoomRatePlan(body) {
 const text=(v,len)=>typeof v==='string'?v.trim().slice(0,len):'';
 const title=text(body.title,80);
 if(!title)throw Error('نام طرح رزرو را وارد کن.');
 if(!Object.hasOwn(roomPlanMeals,body.meal))throw Error('وعدهٔ غذایی طرح را انتخاب کن.');
 if(!Object.hasOwn(roomPlanCancellation,body.cancellation))throw Error('شرایط لغو طرح را انتخاب کن.');
 const priceAdjustment=roomInteger(body.priceAdjustment,'اختلاف نرخ هر شب',-1e9,1e9,0);
 const plan={title,description:text(body.description,450),meal:body.meal,priceAdjustment,cancellation:body.cancellation};
 if(plan.cancellation==='custom'){
  plan.days=roomInteger(body.days,'مهلت لغو به روز',0,90);
  plan.refund=roomInteger(body.refund,'درصد بازپرداخت پیش از مهلت',0,100);
  plan.lateRefund=roomInteger(body.lateRefund,'درصد بازپرداخت پس از مهلت',0,100);
  if([plan.days,plan.refund,plan.lateRefund].some(x=>x===null)||plan.lateRefund>plan.refund)throw Error('مهلت و درصدهای بازپرداخت طرح معتبر نیست.');
 }
 return plan;
}
export function roomPlansFor(room) {
 return [...(room.details?.standardPlan===false?[]:[standardRoomPlan]),...(room.ratePlans||[])];
}
export function roomMealLabel(meal) {
 return meal==='standard'?'وعدهٔ همراه رزرو مشخص نشده':roomPlanMeals[meal]||'وعدهٔ همراه رزرو مشخص نشده';
}
export function roomRatePlanRules(rules,plan) {
 if(plan.cancellation==='nonrefundable')return {...rules,cancellationDays:0,refundPercent:0,lateRefundPercent:0,cancellationNote:'این طرح غیرقابل‌استرداد است.'};
 if(plan.cancellation==='custom')return {...rules,cancellationDays:plan.days,refundPercent:plan.refund,lateRefundPercent:plan.lateRefund,cancellationNote:''};
 return rules;
}
export function roomRatePlanNightPrice(baseRate,plan) {
 if(!Number.isSafeInteger(baseRate)||baseRate<1000)return null;
 const sum=baseRate+Number(plan.priceAdjustment||0);
 return Number.isSafeInteger(sum)&&sum>=1000&&sum<=1e10?sum:null;
}
export function roomPlanSummary(plan){
 return {id:plan.id,title:plan.title,description:plan.description,meal:plan.meal,cancellation:plan.cancellation,
  ...(plan.cancellation==='custom'?{days:plan.days,refund:plan.refund,lateRefund:plan.lateRefund}:{})};
}
