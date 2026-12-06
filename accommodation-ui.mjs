import {accommodationAddDays,accommodationToday,accommodationDate} from './accommodation-model.mjs';
import {roomMealLabel} from './accommodation-room-model.mjs';
export const an=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:String(text),className:cls});
export const faNumber=value=>new Intl.NumberFormat('fa-IR').format(value);
export const money=value=>faNumber(value===0?0:value)+' تومان';
export const dateLabel=date=>accommodationDate(date)?new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z')):'انتخاب نشده';
export const stateLabels={draft:'پیش‌نویس',published:'منتشرشده',paused:'متوقف',suspended:'متوقف توسط مدیریت',pending:'منتظر پاسخ میزبان',accepted:'تأییدشده',declined:'ردشده',cancelled:'لغوشده',expired:'مهلت پاسخ تمام شد'};
export function ab(label,action,cls=''){const b=an('button',label,cls);b.type='button';b.addEventListener('click',action);return b;}
export async function aapi(path,body){
 const r=await fetch('/api/accommodations'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
 const data=await r.json();if(!r.ok){const e=Error(data.error||'ارتباط برقرار نشد.');e.status=r.status;throw e;}return data;
}
export function aerror(box,error){box.replaceChildren(an('p',error.message));box.hidden=false;if(error.status===401){const a=an('a','ورود به حساب همسفر');a.href='/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.search);box.append(a);}box.scrollIntoView({block:'nearest'});}
function accommodationCardArt(a){
 const container=an('div','','stay-card-visual');
 if(a.photos?.[0]){const img=an('img');img.src=a.photos[0].url;img.alt=a.photos[0].caption||a.title;img.loading='lazy';img.decoding='async';container.append(img);}
 else{
  const fallback=an('span',a.listingMode==='catalog'?'عکس موجود نیست':'بدون عکس','stay-card-no-photo');container.classList.add('stay-card-visual-empty');container.append(fallback);
 }
 return container;
}
export function accommodationCard(a){
 const card=an('article','','stay-card'),link=an('a');
 if(a.listingMode==='catalog'){
  link.href='./accommodation.html?catalog='+encodeURIComponent(a.catalogRef);
  card.classList.add('stay-card-catalog');link.append(accommodationCardArt(a));
  const body=an('div','','stay-card-body');
  body.append(an('span',[a.type,a.province,a.city].filter(Boolean).join(' · '),'stay-eyebrow'),an('h3',a.title),
   an('span','معرفی‌شده','stay-badge'),an('p','رزرو مستقیم ندارد'));
  if(Number.isFinite(a.location?.latitude)&&Number.isFinite(a.location?.longitude))body.append(an('span',a.location.approximate?'پین تقریبی':'دارای موقعیت','stay-card-location'));
  body.append(an('span','مشاهدهٔ جزئیات','stay-card-link-label'));
  link.append(body);card.append(link);return card;
 }
 link.href='./accommodation.html?id='+a.id;
 card.classList.add('stay-card-bookable');link.append(accommodationCardArt(a));
 const body=an('div','','stay-card-body');body.append(an('span',a.type+' · '+a.province+'، '+a.city,'stay-eyebrow'),an('h3',a.title),an('p',faNumber(a.details.bedrooms)+' اتاق · تا '+faNumber(a.details.maxGuests)+' مهمان'),an('strong',a.roomSelection?'انتخاب اتاق و مشاهده نرخ':a.quote?money(a.quote.total)+' برای کل اقامت':'از '+money(a.pricing.basePrice)+' / شب'));
 if(a.rules.bookingMode==='instant')body.append(an('span','تأیید خودکار رزرو','stay-badge'));link.append(body);card.append(link);return card;
}
export function quoteView(q){const box=an('div','','stay-quote');for(const [label,value]of [['مجموع نرخ شب‌ها',q.subtotal],['تخفیف اقامت',-q.discount],['مهمان اضافه',q.extra],['نظافت',q.cleaningFee],['جمع کل اقامت',q.total],['ودیعهٔ قابل برگشت (جدا از جمع اقامت)',q.deposit]]){const row=an('div');row.append(an('span',label),an('strong',money(value)));box.append(row);}const detail=an('details'),sum=an('summary','قیمت شب به شب');detail.append(sum);for(const n of q.nights)detail.append(an('p',dateLabel(n.date)+' · '+money(n.price)));box.append(detail);if(q.freeChildren)box.append(an('p',faNumber(q.freeChildren)+' کودک طبق سیاست میزبان از هزینه نفر اضافه معاف است.','stay-help'));return box;}
export function cancellationText(r){return 'لغو تا '+faNumber(r.cancellationDays)+' روز پیش از ساعت ورود: بازگشت '+faNumber(r.refundPercent)+'٪ هزینه اقامت؛ پس از آن '+faNumber(r.lateRefundPercent)+'٪. '+(r.cancellationNote||'');}
// Dates are persisted as ISO; all calendar navigation and visible labels use the Persian calendar.
export function mountAccommodationCalendar(box,{startInput,endInput,onChange=()=>{},host=false,getDay=()=>({}),startDate=accommodationToday(),lastDay,allowUnavailableCheckout=false,legend}={}){
 let cursor=startDate,selecting=false;
 const fmt=new Intl.DateTimeFormat('en-US-u-ca-persian',{day:'numeric',timeZone:'UTC'});
 const dayOf=d=>Number(fmt.format(new Date(d+'T12:00:00Z')));
 function monthStart(d){return accommodationAddDays(d,1-dayOf(d));}
 function render(){
  box.replaceChildren();const head=an('div','','stay-calendar-heading');
  const start=monthStart(cursor),next=monthStart(accommodationAddDays(start,32));
  head.append(ab('ماه قبل',()=>{cursor=accommodationAddDays(start,-1);render();}),an('strong',new Intl.DateTimeFormat('fa-IR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(start+'T12:00:00Z'))),ab('ماه بعد',()=>{cursor=next;render();}));box.append(head);
  const grid=an('div','','stay-calendar-grid');for(const label of ['ش','ی','د','س','چ','پ','ج'])grid.append(an('span',label,'stay-weekday'));
  const offset=(new Date(start+'T12:00:00Z').getUTCDay()+1)%7;
  for(let i=0;i<42;i++){
   const date=accommodationAddDays(start,i-offset),info=getDay(date),inside=date>=start&&date<next;
   const button=ab('',()=>{
    if(!selecting||!startInput.value||date<startInput.value){startInput.value=date;endInput.value='';selecting=true;}
    else{endInput.value=date===startInput.value?accommodationAddDays(date,1):date;selecting=false;}
    onChange();render();
   },'stay-calendar-day');
   if(!inside)button.classList.add('is-outside');
   const leaving=selecting&&startInput.value&&date>startInput.value;
   const unavailable=!host&&(allowUnavailableCheckout?(info.busy||info.blocked)&&!leaving:info.busy);
   button.disabled=!inside||date<accommodationToday()||date>(lastDay||accommodationAddDays(accommodationToday(),730))||unavailable;
   button.setAttribute('aria-label',dateLabel(date)+(info.busy?'، رزروشده':info.blocked?'، بسته':info.price?'، '+money(info.price):''));
   if(info.busy)button.classList.add('is-busy');if(info.blocked)button.classList.add('is-blocked');
   if(startInput.value&&date>=startInput.value&&date<(endInput.value||accommodationAddDays(startInput.value,1)))button.classList.add('is-selected');
   button.append(an('span',inside?faNumber(dayOf(date)):''));if(inside&&info.price&&!info.busy)button.append(an('small',faNumber(Math.round(info.price/1000))));
   if(inside&&info.busy)button.append(an('small','رزرو'));else if(inside&&info.blocked)button.append(an('small','بسته'));grid.append(button);
  }
  box.append(grid,an('p',legend||'قیمت‌ها در تقویم: هزار تومان. سبز: انتخاب شما؛ خط‌خورده: بسته؛ خاکستری: رزروشده.','stay-help'));
  const label=an('p',dateLabel(startInput.value)+' تا '+dateLabel(endInput.value),'stay-range-label');box.append(label);
 }
 startInput.addEventListener('input',()=>{selecting=false;onChange();render();});endInput.addEventListener('input',()=>{selecting=false;onChange();render();});render();return {render,setMonth(date){cursor=date;render();}};
}
export function renderBooking(b,{host=false,onAction}={}){
 const card=an('article','','stay-booking');card.append(an('h3',b.title),an('span',stateLabels[b.state]||b.state,'stay-badge'),an('p',dateLabel(b.arrival)+' تا '+dateLabel(b.departure)+' · '+faNumber(b.guests)+' مهمان'),an('p',money(b.quote.total)),an('small','کد پیگیری: '+b.id));
 if(b.quote.room)card.append(an('p',b.quote.room.title+' · '+faNumber(b.quote.room.quantity)+' واحد'));
 else if(b.assignedRoom)card.append(an('p','تخصیص موجودی: '+b.assignedRoom.title+' · '+faNumber(b.assignedRoom.quantity)+' واحد'));
 if(b.quote.ratePlan)card.append(an('p',b.quote.ratePlan.title+' · '+roomMealLabel(b.quote.ratePlan.meal)));
 if(host)card.append(an('p',b.guest_name+' · '+b.guest_phone+(b.note?' · '+b.note:'')));
 if(b.state==='pending')card.append(an('p','مهلت پاسخ میزبان: '+new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tehran'}).format(b.expires)));
 if(b.accommodation){const a=b.accommodation;card.append(an('p','نشانی: '+a.location.address),an('p','راهنمای دسترسی: '+a.location.directions),an('p','تماس میزبان: '+a.host.phone));const link=an('a','مسیریابی تا اقامتگاه');link.href='https://www.google.com/maps/dir/?api=1&destination='+a.location.latitude+','+a.location.longitude;link.target='_blank';link.rel='noopener';card.append(link);}
 card.append(an('p','ورود '+b.quote.checkIn+' تا '+b.quote.checkInUntil+' · خروج '+b.quote.checkOut),an('p',cancellationText(b.quote.rules),'stay-help'));
 const actions=an('div','','stay-actions');if(host&&b.state==='pending'){actions.append(ab('تأیید درخواست',()=>onAction(b,'accept'),'primary'),ab('رد درخواست',()=>onAction(b,'decline')));}if(!host&&['pending','accepted'].includes(b.state))actions.append(ab('لغو رزرو',()=>{if(confirm('درخواست لغو این رزرو ثبت شود؟'))onAction(b,'cancel');}));card.append(actions);return card;
}
