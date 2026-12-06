import {venueLeafletIcon} from './venue-marker.mjs';
import {venueById,withVenue} from './venue-catalog.mjs';
import {venueMoney,vn} from './venue-ui.mjs';
import {venueQuote,reserveVenueDemo,readVenueReservations,cancelVenueDemo} from './venue-reservations.mjs';
import {readPlannerSessions,savePlannerSession} from './planner-sessions.mjs';
import {creditURL} from './travel-credit-core.mjs';
const get=id=>document.getElementById(id),params=new URLSearchParams(location.search),venue=venueById(params.get('id')),nf=new Intl.NumberFormat('fa-IR');
if(!venue){document.querySelector('main').replaceChildren(vn('h1','این مکان در فهرست همسفر نیست'),Object.assign(vn('a','دیدن نقشهٔ اقامتگاه‌های همسفر'),{href:'./accommodations.html?map=1'}));}
else {
 document.title=venue.name+' | همسفر';document.querySelector('[data-venue-title]').textContent=venue.name;document.querySelector('[data-venue-intro]').textContent=venue.city+' · '+venue.subtitle;
 const credits=()=>{for(const source of [...new Set(venue.photoSources??[])]){const a=vn('a','منبع تصاویر: شب');a.href=source;a.target='_blank';a.rel='noopener';a.className='venue-source-link';get('venue-photo-caption').append(' · ',a);}};
 get('venue-description').textContent=venue.description;get('venue-host').textContent=venue.host;get('venue-address').textContent=venue.address;get('venue-location-note').textContent=venue.locationNote;get('venue-photo-caption').textContent=venue.photoNote;get('venue-cancellation').textContent=venue.cancellation;get('venue-price').textContent=venueMoney(venue.price);get('venue-price-unit').textContent=venue.unit+' · قیمت نمونه';
 credits();
 const facts=venue.kind==='stay'?[nf.format(venue.capacity)+' مهمان',nf.format(venue.rooms)+' اتاق',nf.format(venue.beds)+' تخت',nf.format(venue.baths)+' سرویس',nf.format(venue.area)+' متر زیربنا']:['رزرو میز تا '+nf.format(venue.capacity)+' نفر','غذاهای ایرانی','فضای باز و سرپوشیده'];
 for(const [id,items] of [['venue-facts',facts],['venue-amenities',venue.amenities],['venue-nearby',venue.nearby]])get(id).append(...items.map(x=>vn('span',x)));
 get('venue-rules').append(...venue.rules.map(x=>vn('li',x)));get('venue-times').textContent=venue.kind==='stay'?'ورود '+venue.checkIn+' · خروج '+venue.checkOut:'ساعت حضور '+venue.checkIn+' تا '+venue.checkOut;
 for(const src of venue.photos){const b=vn('button'),img=vn('img');b.type='button';b.setAttribute('aria-label','بزرگ‌نمایی تصویر نمایشی '+venue.name);img.src=src;img.alt='تصویر نمایشی '+venue.name;b.append(img);b.addEventListener('click',()=>{const dialog=vn('dialog','','venue-image-dialog'),close=vn('button','×','venue-dialog-close'),large=vn('img');close.type='button';close.setAttribute('aria-label','بستن تصویر');close.addEventListener('click',()=>dialog.close());large.src=src;large.alt=img.alt;dialog.append(close,large,vn('p',venue.photoNote));document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();});get('venue-gallery').append(b);}
 if(venue.menu.length){get('venue-menu-section').hidden=false;get('venue-menu').append(...venue.menu.map(item=>{const row=vn('div');row.append(vn('span',item.name),vn('strong',venueMoney(item.price)));return row;}));}
 const form=get('venue-booking-form'),status=get('venue-booking-status');
 const defaultDate=new Date(Date.now()+7*86400000).toISOString().slice(0,10);form.elements.date.value=/^\d{4}-\d{2}-\d{2}$/.test(params.get('date')||'')?params.get('date'):defaultDate;form.elements.guests.max=venue.capacity;form.elements.guests.value=Math.min(venue.capacity,Math.max(1,Number(params.get('guests'))||2));get('venue-nights-label').hidden=venue.kind!=='stay';
 if(venue.kind!=='stay')get('venue-date-label').firstChild.textContent='تاریخ حضور';
 const planId=params.get('planId')||'personal';if(planId!=='personal'){get('venue-back-plan').hidden=false;get('venue-back-plan').href='./?'+new URLSearchParams({resume:planId});}
 const details=()=>({date:form.elements.date.value,guests:Number(form.elements.guests.value),nights:Number(form.elements.nights.value),planId});
 form.elements.nights.value=String(Math.min(30,Math.max(1,Number(params.get('nights'))||1)));
 const credit=Object.assign(vn('a','محاسبهٔ اعتبار و اقساط این رزرو · دمو','demo-credit-link'),{id:'venue-credit-link'});get('venue-booking-form').after(credit);
 function total(){try{const q=venueQuote(venue,details());get('venue-total').textContent='جمع نمایشی: '+venueMoney(q.total);credit.hidden=false;credit.href=creditURL(q.total,venue.name,{venue:venue.id,date:q.date,guests:q.guests,nights:q.nights});}catch(e){credit.hidden=true;get('venue-total').textContent=e.message;}}
 function receipt(record){status.replaceChildren();if(!record)return;const box=vn('div','','venue-receipt');box.append(vn('strong',record.status==='cancelled'?'رزرو آزمایشی لغو شد':'رزرو آزمایشی ثبت شد'),vn('code',record.code),vn('p','این کد صرفاً برای نمایش است؛ رزرو واقعی و پرداختی انجام نشده.'));if(record.status!=='cancelled'){const cancel=vn('button','لغو رزرو آزمایشی','venue-cancel');cancel.type='button';cancel.addEventListener('click',()=>{cancelVenueDemo(record.id);receipt({...record,status:'cancelled'});});box.append(cancel);}status.append(box);}
 form.addEventListener('input',total);form.addEventListener('submit',event=>{event.preventDefault();try{
  const record=reserveVenueDemo(venue.id,details());
  const saved=readPlannerSessions().plans.find(p=>p.id===planId),di=Number(params.get('dayIndex')),si=Number(params.get('stepIndex'));
  if(saved&&params.has('dayIndex')&&params.has('stepIndex')&&Number.isInteger(di)&&Number.isInteger(si)){
   const days=saved.sharedEntries??saved.days?.map(row=>row.entries);const entry=days?.[di]?.[si];
   if(entry&&['meal','stay'].includes(entry.kind)&&(entry.kind==='stay')===(venue.kind==='stay')&&saved.plan?.[di]?.date===record.date){const next=structuredClone(saved);next.sharedEntries=structuredClone(days);next.sharedEntries[di][si]=withVenue(entry,venue);savePlannerSession(next);}
  }
  receipt(record);
 }catch(e){status.textContent=e.message;}});total();receipt(readVenueReservations().find(r=>r.venueId===venue.id&&r.date===details().date&&r.planId===planId&&r.status!=='cancelled'));
 get('venue-show-map').addEventListener('click',()=>document.dispatchEvent(new CustomEvent('hamsafar-venues-show',{detail:{venues:[{...venue,...details()}],title:venue.name}})));
 if(window.L){const map=L.map('venue-location',{scrollWheelZoom:false}).setView(venue.point,14);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap · موقعیت نمونهٔ همسفر'}).addTo(map);L.marker(venue.point,{title:venue.name,icon:venueLeafletIcon(L,venue.kind)}).addTo(map).bindPopup(vn('strong',venue.name));}
}
