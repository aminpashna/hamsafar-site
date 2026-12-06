export const accommodationTypes=['ویلا','آپارتمان','سوئیت','کلبه','بوم‌گردی','خانه سنتی','اتاق هتل','هاستل','کمپ','هتل','بوتیک\u200cهتل','هتل\u200cآپارتمان','متل','مهمان\u200cپذیر','زائرسرا','مجتمع اقامتی'];
export const accommodationAmenities={
 'آسایش':['کولر گازی','کولر آبی','پنکه','بخاری','شوفاژ','شومینه','آب گرم','اینترنت وای‌فای','آنتن‌دهی موبایل','تلویزیون','ماشین لباسشویی','اتو','سشوار'],
 'آشپزخانه':['آشپزخانه خصوصی','آشپزخانه مشترک','یخچال','اجاق گاز','مایکروویو','ظروف پخت‌وپز','ظروف غذاخوری','چای‌ساز','آب آشامیدنی'],
 'فضای اقامت':['پارکینگ اختصاصی','پارکینگ مشترک','حیاط','بالکن','روف گاردن','آسانسور','باربیکیو','استخر سرپوشیده','استخر روباز','استخر آب گرم','جکوزی','سونا','میز بیلیارد','فوتبال دستی','زمین بازی کودک'],
 'خدمات و ایمنی':['صبحانه','رستوران','پذیرش ۲۴ ساعته','نگهبانی','کپسول آتش‌نشانی','جعبه کمک‌های اولیه','حسگر دود','حسگر مونوکسیدکربن','ورودی بدون پله','دسترسی ویلچر','سرویس مناسب توان‌یابان']
};
export const accommodationToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function accommodationDate(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;}
export function accommodationAddDays(date,n){return new Date(Date.parse(date+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);}
export function accommodationDates(start,end,max=730){if(!accommodationDate(start)||!accommodationDate(end))throw Error('تاریخ ورود و خروج را درست انتخاب کن.');const n=(Date.parse(end)-Date.parse(start))/86400000;if(!Number.isInteger(n)||n<1||n>max)throw Error('بازهٔ تاریخ معتبر نیست.');return Array.from({length:n},(_,i)=>accommodationAddDays(start,i));}
export function accommodationNormalize(raw={}){
 const str=(v,n=200)=>typeof v==='string'?v.trim().slice(0,n):'';
 const num=(v,d=0)=>v===''||v===undefined||v===null?d:Number(v);
 const source=raw.details||{},location=raw.location||{},p=raw.pricing||{},r=raw.rules||{},h=raw.host||{};
 const details={};for(const k of ['area','landArea','bedrooms','singleBeds','doubleBeds','floorBeds','bathrooms','iranianToilets','westernToilets','floor','stairs','baseGuests','maxGuests'])details[k]=num(source[k]);
 for(const k of ['description','surroundings','access','safetyNotes','nearby','poolDetails'])details[k]=str(source[k],3000);
 details.privacy=['دربست','واحد مستقل','اتاق خصوصی','فضای مشترک'].includes(source.privacy)?source.privacy:'دربست';
 const amenities=Object.values(accommodationAmenities).flat();details.amenities=Array.isArray(source.amenities)?[...new Set(source.amenities.filter(a=>amenities.includes(a)))]:[];
 const pricing={};for(const k of ['basePrice','weekendPrice','extraGuestPrice','cleaningFee','deposit','weeklyDiscount','monthlyDiscount'])pricing[k]=num(p[k]);
 const rules={};for(const k of ['minNights','maxNights','noticeHours','horizonDays','freeChildAge','cancellationDays','refundPercent','lateRefundPercent'])rules[k]=num(r[k],({minNights:1,maxNights:30,horizonDays:365,cancellationDays:3,refundPercent:100,lateRefundPercent:0})[k]||0);
 for(const k of ['checkIn','checkInUntil','checkOut'])rules[k]=str(r[k],5);
 for(const k of ['pets','smoking','parties','singleGroups','foreignGuests'])rules[k]=['مجاز','غیرمجاز','با هماهنگی'].includes(r[k])?r[k]:'با هماهنگی';
 for(const k of ['documents','childPolicy','extraRules','cancellationNote'])rules[k]=str(r[k],1600);
 rules.weekdays=Array.isArray(r.weekdays)?[...new Set(r.weekdays.map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=6))]:[0,1,2,3,4,5,6];
 rules.bookingMode=r.bookingMode==='instant'?'instant':'request';
 return {title:str(raw.title,100),city:str(raw.city,80),province:str(raw.province,80),type:accommodationTypes.includes(raw.type)?raw.type:'ویلا',details,
 location:{address:str(location.address,600),latitude:location.latitude===''||location.latitude==null?null:Number(location.latitude),longitude:location.longitude===''||location.longitude==null?null:Number(location.longitude),directions:str(location.directions,1500),publicExact:location.publicExact===true},
 pricing,rules,host:{name:str(h.name,100),phone:str(h.phone,20).replace(/[۰-۹٠-٩]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.includes(d)?'۰۱۲۳۴۵۶۷۸۹'.indexOf(d):'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),relationship:str(h.relationship,40),license:str(h.license,200)},declaration:raw.declaration===true};
}
export function accommodationValidate(a,photos=0,publish=false){
 const nums=[...Object.values(a.details).filter(v=>typeof v==='number'),...Object.values(a.pricing),...Object.values(a.rules).filter(v=>typeof v==='number')];
 if(nums.some(v=>!Number.isSafeInteger(v)||v<0||v>1e10))throw Error('مقادیر عددی باید صحیح و نامنفی باشند.');
 const {latitude:lat,longitude:lng}=a.location;
 if((lat!==null&&(!Number.isFinite(lat)||Math.abs(lat)>90))||(lng!==null&&(!Number.isFinite(lng)||Math.abs(lng)>180)))throw Error('مختصات موقعیت معتبر نیست.');
 if(!publish)return;
 if(!a.title||!a.city||!a.province||a.details.description.length<40)throw Error('عنوان، استان، شهر و معرفی حداقل ۴۰ حرفی را کامل کن.');
 if(!a.host.name||!/^09\d{9}$/.test(a.host.phone)||!['مالک','نماینده مالک','مدیر اقامتگاه'].includes(a.host.relationship)||!a.declaration)throw Error('نام میزبان، شماره موبایل، نسبت با ملک و تعهد صحت اطلاعات را کامل کن.');
 if(!a.location.address||lat===null||lng===null)throw Error('نشانی و لوکیشن دقیق اقامتگاه الزامی است.');
 const d=a.details,p=a.pricing,r=a.rules,clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
 if(d.area<1||d.area>100000||d.baseGuests<1||d.maxGuests<d.baseGuests||d.maxGuests>100||d.bedrooms>50||d.bathrooms>50||d.iranianToilets+d.westernToilets<1)throw Error('متراژ، ظرفیت و تعداد سرویس‌ها را بررسی کن.');
 if(p.basePrice<1000||p.weekendPrice<1000||p.weeklyDiscount>90||p.monthlyDiscount>90)throw Error('نرخ هر شب و تخفیف‌ها را بررسی کن؛ قیمت‌ها به تومان هستند.');
 if(!clock.test(r.checkIn)||!clock.test(r.checkInUntil)||!clock.test(r.checkOut)||r.minNights<1||r.maxNights<r.minNights||r.maxNights>90||r.horizonDays<1||r.horizonDays>730||r.noticeHours>168||!r.weekdays.length||r.refundPercent>100||r.lateRefundPercent>100||r.cancellationDays>90||r.freeChildAge>18||!r.documents)throw Error('ساعات ورود و خروج، روزهای پذیرش، حداقل/حداکثر شب و قوانین لغو و مدارک را بررسی کن.');
 if(photos<5)throw Error('حداقل ۵ عکس واقعی از فضاهای مختلف اقامتگاه اضافه کن.');
}
export function accommodationQuote(a,start,end,guests,calendar=[],busy=[],now=Date.now(),childrenAges=[]){
 const dates=accommodationDates(start,end,90),r=a.rules,p=a.pricing;
 if(!Number.isInteger(guests)||guests<1||guests>a.details.maxGuests)throw Error('تعداد مهمان از ظرفیت اقامتگاه بیشتر است.');
 if(!Array.isArray(childrenAges)||childrenAges.length>=guests||childrenAges.some(age=>!Number.isInteger(age)||age<0||age>17))throw Error('سن کودکان و تعداد کل مهمانان سازگار نیست؛ حداقل یک بزرگسال لازم است.');
 const freeChildren=childrenAges.filter(age=>age<r.freeChildAge).length;
 const today=accommodationToday();
 if(start<today||end>accommodationAddDays(today,r.horizonDays))throw Error('این بازه خارج از روزهای قابل رزرو است.');
 if(Date.parse(start+'T'+r.checkIn+':00+03:30')-now<r.noticeHours*3600000)throw Error('حداقل فاصله تا زمان پذیرش رعایت نشده است.');
 if(dates.length<r.minNights||dates.length>r.maxNights)throw Error('تعداد شب‌ها با حداقل و حداکثر اقامت سازگار نیست.');
 const rows=new Map(calendar.map(c=>[c.date,c])),locked=new Set(busy.map(b=>typeof b==='string'?b:b.date));
 const nights=dates.map(date=>{
  const row=rows.get(date),day=new Date(date+'T12:00:00Z').getUTCDay();
  if(locked.has(date)||row?.state==='blocked'||!r.weekdays.includes(day))throw Error('یک یا چند شب از این بازه قابل رزرو نیست.');
  if(dates.length<(row?.min_nights??r.minNights))throw Error('حداقل اقامت یکی از شب‌های انتخابی رعایت نشده است.');
  return {date,price:row?.price??([4,5].includes(day)?p.weekendPrice:p.basePrice)};
 });
 const subtotal=nights.reduce((s,n)=>s+n.price,0),discountPercent=dates.length>=28?p.monthlyDiscount:dates.length>=7?p.weeklyDiscount:0,discount=Math.floor(subtotal*discountPercent/100),extra=Math.max(0,guests-freeChildren-a.details.baseGuests)*p.extraGuestPrice*dates.length;
 return {nights,subtotal,discountPercent,discount,extra,childrenAges,freeChildren,cleaningFee:p.cleaningFee,total:subtotal-discount+extra+p.cleaningFee,deposit:p.deposit,currency:'IRT',rules:structuredClone(r),checkIn:r.checkIn,checkInUntil:r.checkInUntil,checkOut:r.checkOut};
}
