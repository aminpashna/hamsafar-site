import {an,cancellationText,faNumber,money} from './accommodation-ui.mjs';
import {accommodationAmenities} from './accommodation-model.mjs';

const svgNS='http://www.w3.org/2000/svg';
const marks={
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM9 21v-7h6v7',
 sparkle:'M12 2.5 14.8 9l6.7 3-6.7 2.8-2.8 6.7-2.8-6.7L2.5 12l6.7-3z',
 size:'M3 3h7M3 3v7m18-7h-7m7 0v7M3 21h7m-7 0v-7m18 7h-7m7 0v-7M8 16l8-8',
 users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm6-3a4 4 0 0 1 0 7.7',
 bed:'M3 18V8m18 13v-8a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v3m-3 2h18M3 21v-3m5-7V8a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v3',
 lock:'M6 10V7a6 6 0 0 1 12 0v3M5 10h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm7 4v3',
 bath:'M3 13h18v2a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zm3 6-1 2m13-2 1 2M6 13V6a3 3 0 0 1 6 0v1',
 stairs:'M3 20v-4h5v-4h5V8h5V4h3',
 map:'M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11zm2-11a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
 calendar:'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm-2 6h18M8 2v4m8-4v4m-7 9h6',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-9-5v5l3 2',
 file:'M6 3h8l4 4v14H6zm8 0v5h5m-9 4h4m-4 4h4',
 check:'m5 12 4 4 10-10',
 wifi:'M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.01',
 wind:'M3 8h13a2 2 0 1 0-2-2m-11 6h16a2 2 0 1 1-2 2m-14 3h11a2 2 0 1 1-2 2',
 heat:'M12 22c-4.4 0-7-2.9-7-6.7 0-3 1.8-5.5 3.9-7.7.3 2 1.2 3 2 3.5 1-2.7 1.7-4.8 1.5-8 4 3.3 6.6 7.4 6.6 11.6 0 4.2-2.8 7.3-7 7.3z',
 water:'M12 3c3.5 4.6 6.5 7.7 6.5 11.2a6.5 6.5 0 1 1-13 0C5.5 10.7 8.5 7.6 12 3zm-4 11a4 4 0 0 0 2 3.5',
 kitchen:'M4 3v7a3 3 0 0 0 6 0V3m-3 0v18m12 0V3c-3 1.9-5 5.5-5 9h5',
 cup:'M4 7h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zm13 1h2a2 2 0 1 1 0 4h-2M3 21h17',
 tv:'M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm5 15h6',
 car:'m3 12 2-6h14l2 6M3 12h18v6H3zm2 6v2m14-2v2M6 15h2m8 0h2',
 leaf:'M4 20c0-7 2.4-11.8 15-15-.1 10-4.3 14.6-12.5 13m-2.5 2 9-9',
 shield:'M12 2 4 5v6c0 4.5 3.4 8.6 8 11 4.6-2.4 8-6.5 8-11V5zm-4 10 3 3 5-6',
 firstAid:'M8 7V4h8v3M4 7h16v13H4zm5 7h6m-3-3v6',
 route:'M4 19h2a3 3 0 0 0 0-6H5a3 3 0 0 1 0-6h14m-4-4 4 4-4 4',
 wallet:'M4 7V5a1 1 0 0 1 1-1h12v3m-13 0h16v13H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm16 4h-6v5h6m-3-2.5h.01',
 paw:'M6 11c0-1.6 1-2.6 2.2-2.6s2.2 1 2.2 2.6-1 2.6-2.2 2.6S6 12.6 6 11zm7 0c0-1.6 1-2.6 2.2-2.6s2.2 1 2.2 2.6-1 2.6-2.2 2.6S13 12.6 13 11zm-9 5h.01m16 0h.01m-13 3c0-1.7 2-4 5-4s5 2.3 5 4c0 1.6-2 2-5 1-3 1-5 .6-5-1z',
};
export function stayDetailIcon(kind){
 const wrap=an('span','','stay-info-icon'),svg=document.createElementNS(svgNS,'svg'),path=document.createElementNS(svgNS,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');
 svg.setAttribute('stroke-width','1.65');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
 svg.setAttribute('focusable','false');wrap.setAttribute('aria-hidden','true');
 path.setAttribute('d',marks[kind]||marks.check);svg.append(path);wrap.append(svg);return wrap;
}
const icon=stayDetailIcon;
const el=id=>document.getElementById(id);
const word=(n,name)=>faNumber(n)+' '+name;
function titled(id,kind){
 const heading=el(id).querySelector('h2');heading.prepend(icon(kind));return heading;
}
function item(name,value,kind){
 const card=an('div','','stay-info-tile'),label=an('dt',name),number=an('dd',value),copy=an('div');
 copy.append(label,number);card.append(icon(kind),copy);return card;
}
function cardList(list){
 const dl=an('dl','','stay-info-tiles');
 for(const args of list)dl.append(item(...args));
 return dl;
}
const amenityKinds=[
 [/وای|آنتن/,'wifi'],[/کولر|پنکه/,'wind'],[/بخاری|شوفاژ|شومینه|باربیکیو/,'heat'],
 [/آب|استخر|جکوزی|سونا/,'water'],[/چای/,'cup'],[/آشپزخانه|اجاق|یخچال|ظروف|مایکروویو|صبحانه|رستوران/,'kitchen'],
 [/پارکینگ/,'car'],[/حیاط|بالکن|گاردن|زمین بازی/,'leaf'],[/تلویزیون/,'tv'],
 [/کپسول|نگهبانی|حسگر/,'shield'],[/کمک/,'firstAid'],[/ویلچر|پله|آسانسور|توان/,'stairs'],[/پذیرش/,'clock'],
];
export const stayAmenityIcon=name=>amenityKinds.find(([test])=>test.test(name))?.[1]||'check';
function amenityGroup(name,names){
 const group=an('section','','stay-feature-group');group.append(an('h3',name));
 const list=an('ul','','stay-feature-list');
 for(const name of names){const li=an('li');li.append(icon(stayAmenityIcon(name)),an('span',name));list.append(li);}
 group.append(list);return group;
}
function note(kind,title,text){
 const card=an('article','','stay-info-note'),copy=an('div');
 copy.append(an('h3',title),an('p',text,'stay-description'));card.append(icon(kind),copy);return card;
}
export function renderStayDetails(a,{active=false}={}){
 const links=[['stay-about-section','معرفی','home'],['stay-features-section','امکانات','sparkle'],
  ['stay-location-section','نقشه','map'],['stay-rules-section','قوانین','file']];
 const shortcuts=el('stay-info-nav');
 for(const [id,title,kind] of links){
  titled(id,kind);const link=an('a');link.href='#'+id;link.append(icon(kind),an('span',title));shortcuts.append(link);
 }
 const reserve=an('a','','stay-info-book-link');reserve.href=active?'#stay-room-choices':'#stay-booking-form';
 reserve.append(icon(active?'bed':'calendar'),an('span',active?'انتخاب اتاق':'تاریخ‌های رزرو'));
 if(active||!el('stay-booking-form').hidden)shortcuts.append(reserve);

 const d=a.details,r=a.rules,p=a.pricing;
 el('stay-description').textContent=d.description;
 el('stay-specs').append(cardList([
  ['زیربنا',word(d.area,'متر مربع'),'size'],['نوع فضا',d.privacy,'lock'],
  ['ظرفیت پایه',word(d.baseGuests,'نفر'),'users'],['حداکثر ظرفیت',word(d.maxGuests,'نفر'),'users'],
  ['اتاق خواب',word(d.bedrooms,'اتاق'),'home'],['تخت',word(d.singleBeds,'یک‌نفره')+'، '+word(d.doubleBeds,'دونفره'),'bed'],
  ['رخت‌خواب سنتی',word(d.floorBeds,'دست'),'bed'],['حمام',word(d.bathrooms,'حمام'),'bath'],
  ['سرویس بهداشتی',word(d.iranianToilets,'ایرانی')+'، '+word(d.westernToilets,'فرنگی'),'bath'],
  ['طبقه و پله',(d.floor>0?'طبقهٔ '+faNumber(d.floor):'همکف')+'، '+word(d.stairs,'پله'),'stairs'],
 ]));
 if(active)el('stay-specs').append(an('small','این مشخصات برای کل اقامتگاه است. ظرفیت هر اتاق در بخش رزرو آمده.','stay-info-footnote'));

 const amenities=el('stay-detail-amenities');
 for(const [group,values] of Object.entries(accommodationAmenities)){
  const items=values.filter(x=>d.amenities.includes(x));if(items.length)amenities.append(amenityGroup(group,items));
 }
 if(!amenities.childElementCount)amenities.append(an('p','هنوز امکانات جداگانه‌ای ثبت نشده است.','stay-info-muted'));
 const extra=el('stay-extra-details');
 for(const [key,title,kind] of [['surroundings','محیط و چشم‌انداز','leaf'],['access','راه دسترسی','route'],['nearby','نزدیکی‌ها','map'],['poolDetails','استخر و تفریحات','water'],['safetyNotes','ایمنی و محدودیت‌ها','shield']])
  if(d[key])extra.append(note(kind,title,d[key]));

 const place=el('stay-location-note');
 const location=an('div','','stay-location-copy'),locality=[a.city,a.province].filter(Boolean).join('، ');
 const level=a.location.approximate?'موقعیت تقریبی':a.location.publicExact?'موقعیت دقیق':'نمای میزبان';
 const help=a.location.approximate?'نشانی دقیق بعد از تأیید رزرو در بخش «رزروهای اقامت من» نمایش داده می‌شود.':
  a.location.publicExact?'موقعیت دقیق با اجازهٔ میزبان نمایش داده شده است.':'برای سایر بازدیدکنندگان فقط محدودهٔ تقریبی نشان داده می‌شود.';
 location.append(an('strong',locality),an('p',help));place.replaceChildren(icon('map'),location,an('span',level,'stay-location-badge'));

 const rules=el('stay-detail-rules'),time=v=>v?v.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]):'ثبت نشده';
 rules.append(cardList([
  ['پذیرش مهمان',time(r.checkIn)+' تا '+time(r.checkInUntil),'clock'],
  ['تحویل اتاق',time(r.checkOut),'clock'],
  ['بازهٔ اقامت',faNumber(r.minNights)+' تا '+word(r.maxNights,'شب'),'calendar'],
  ['روش تأیید',r.bookingMode==='instant'?'تأیید خودکار':'با تأیید میزبان','shield'],
 ]));
 const checks=an('ul','','stay-rule-checks');
 for(const [key,title,kind] of [['pets','حیوان خانگی','paw'],['smoking','دخانیات','wind'],['parties','جشن و مهمانی','sparkle'],
  ['singleGroups','گروه‌های مجردی','users'],['foreignGuests','مهمان خارجی','users']]){
   const li=an('li'),status=an('span',r[key],'stay-policy-chip');status.dataset.policy=r[key]==='مجاز'?'allowed':r[key]==='غیرمجاز'?'restricted':'coordinate';
   li.append(icon(kind),an('span',title),status);checks.append(li);
 }
 rules.append(checks);
 const detail=an('details','','stay-policy-more'),summary=an('summary');
 summary.append(icon('file'),an('span','مدارک، هزینه‌ها و شرایط کامل رزرو'));
 const notes=an('div','','stay-policy-notes');
 const weekdays=r.weekdays.map(d=>['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'][d]).join('، ');
 const ages=(r.freeChildAge?'کودک زیر '+word(r.freeChildAge,'سال')+' هزینهٔ نفر اضافه ندارد.':'معافیت سنی برای هزینهٔ نفر اضافه تعریف نشده.')+(r.childPolicy?' '+r.childPolicy:'');
 notes.append(note('file','مدارک پذیرش',r.documents||'ثبت نشده'),
  note('calendar','تقویم پذیرش','شب‌های قابل رزرو: '+weekdays+'\nرزرو تا '+word(r.horizonDays,'روز')+' آینده، حداقل '+word(r.noticeHours,'ساعت')+' پیش از ورود'),
  note('users','اقامت کودک',ages),
  note('wallet','نفر اضافه و تخفیف','نفر اضافه در هر شب: '+money(p.extraGuestPrice)+'\nتخفیف از ۷ شب: '+faNumber(p.weeklyDiscount)+'٪ · از ۲۸ شب: '+faNumber(p.monthlyDiscount)+'٪'),
  note('shield','انصراف و بازپرداخت',cancellationText(r)));
 if(r.extraRules)notes.append(note('file','شرایط تکمیلی',r.extraRules));
 detail.append(summary,notes);rules.append(detail);
}
