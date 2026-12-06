import {mountStayGallery} from './accommodation-gallery.mjs';
import {clearBookingReceipt,showBookingReceipt} from './accommodation-receipt.mjs';
import {renderStayDetails} from './accommodation-detail-sections.mjs';
import {mountPricedRoomCalendar} from './features/accommodation-rooms/priced-calendar.mjs';
import {quotedRoomNightlyRange,roomOptionCards,roomRateChoices} from './features/accommodation-rooms/room-options.mjs';
import {venueLeafletIcon} from './venue-marker.mjs';
import {accommodationToday,accommodationAddDays} from './accommodation-model.mjs';
import {an,ab,aapi,aerror,faNumber,money,mountAccommodationCalendar,quoteView,dateLabel} from './accommodation-ui.mjs';
const id=new URLSearchParams(location.search).get('id'),box=document.getElementById('stay-detail'),errorBox=document.getElementById('stay-detail-error'),form=document.getElementById('stay-booking-form'),quoteBox=document.getElementById('stay-price-breakdown'),submit=document.getElementById('stay-book-submit'),result=document.getElementById('stay-booking-result');
const childrenAges=()=>form.elements.childrenAges.value.trim()?form.elements.childrenAges.value.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).split(/[,،\s]+/).filter(Boolean).map(Number):[];
let roomMode='legacy',roomDefaults=[],preferredRoom=null,roomSelected=null,retryToken=null,roomOptions=null,rateArea,bookingPanel,changedRoom,steps,roomCalendar,stayContext,manualDates,criteriaStage,priceStage,priceTitle,criteriaTitle,introTitle,introHint,bookingStage=0;
const choices=document.getElementById('stay-room-choices'),checkout=document.getElementById('stay-room-checkout'),roomStep=document.getElementById('stay-room-step'),checkButton=document.getElementById('stay-check-price');
let a,availability={calendar:[],busy:[]},calendar,quote=null,quoteFingerprint='',generation=0,submitting=false;
const fingerprint=()=>[preferredRoom?.id,form.elements.arrival.value,form.elements.departure.value,form.elements.guests.value,form.elements.childrenAges.value,form.elements.roomQuantity?.value||1].join('|');
const roomRequest=()=>({arrival:form.elements.arrival.value,departure:form.elements.departure.value,guests:Number(form.elements.guests.value),childrenAges:childrenAges(),quantity:Number(form.elements.roomQuantity?.value||1)});
function focusStep(node){
 node.focus({preventScroll:true});node.scrollIntoView({block:'start'});
}
const stageNames=['اتاق','تاریخ و مهمان','قیمت و موجودی','تأیید نهایی'];
const stageHints=[
 'اتاق دلخواهتان را انتخاب کنید تا نرخ هر شب را روی تقویم ببینید.',
 'تعداد مهمان و تاریخ ورود و خروج را مشخص کنید؛ با تأیید تاریخ‌ها، قیمت و موجودی بررسی می‌شود.',
 'قیمت و موجودی را بررسی کنید و برای تکمیل رزرو، طرح دلخواه را انتخاب کنید.',
 'اطلاعات و مبلغ رزرو را بررسی کنید. تا دکمهٔ ثبت نهایی را نزنید، رزروی ثبت نمی‌شود.',
 'تأیید ثبت و کد پیگیری در رسید رزرو در دسترس است.',
];
function roomProgress(current){
 bookingStage=current;
 steps?.querySelectorAll('li').forEach((item,i)=>{
  if(i===current)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
  item.classList.toggle('is-complete',i<current);
  const number=item.querySelector('span');if(number)number.textContent=i<current?'✓':faNumber(i+1);
 });
 if(!bookingPanel)return;
 roomOptions.hidden=current!==0;
 bookingPanel.hidden=current===0;
 criteriaStage.hidden=current!==1;
 priceStage.hidden=current!==2;
 checkout.hidden=current!==3;
 if(introTitle)introTitle.textContent=current===0?'اتاق را انتخاب کنید':'رزرو اقامتگاه';
 if(introHint)introHint.textContent=stageHints[current];
}
function amendDates(){
 if(submitting)return;
 invalidate();roomCalendar?.focus();
}
function chooseOtherRoom(){
 if(submitting)return;
 preferredRoom=null;invalidate();renderRoomChoices();focusStep(introTitle);
}
function backToRates(){
 if(submitting)return;
 quote=null;quoteFingerprint='';roomSelected=null;retryToken=null;submit.disabled=true;
 for(const old of rateArea.querySelectorAll('button[data-room-select]'))old.setAttribute('aria-pressed','false');
 quoteBox.replaceChildren();roomProgress(2);focusStep(priceTitle);
}
function renderStayContext(){
 if(!stayContext||!preferredRoom)return;
 const {arrival,departure,guests,quantity}=roomRequest();
 const nights=(Date.parse(departure)-Date.parse(arrival))/86400000;
 const line=an('dl','','stay-room-context-list');
 for(const [label,value] of [
  ['اتاق',preferredRoom.title],['مهمان و اتاق',faNumber(guests)+' نفر · '+faNumber(quantity)+' اتاق'],
  ...(nights>0?[['ورود',dateLabel(arrival)],['خروج',dateLabel(departure)],['مدت اقامت',faNumber(nights)+' شب']]:[]),
 ]){
  const pair=an('div');pair.append(an('dt',label),an('dd',value));line.append(pair);
 }
 stayContext.replaceChildren(line);
}
function renderRoomChoices(){
 roomOptionCards(roomOptions,roomDefaults.map(room=>({room})),{compact:true,chosenRoomId:preferredRoom?.id,onChooseRoom(room){
  if(submitting)return;
  if(preferredRoom?.id===room.id){amendDates();return;}
  preferredRoom=room;
  changedRoom.textContent=room.title;
  form.elements.roomQuantity.max=room.maxBookableUnits??10;
  if(Number(form.elements.roomQuantity.value)>Number(form.elements.roomQuantity.max))form.elements.roomQuantity.value=form.elements.roomQuantity.max;
  invalidate();renderRoomChoices();roomCalendar?.setRoom(room,Number(form.elements.roomQuantity.value));focusStep(criteriaTitle);
 }});
}
const nightReasons={
 existing_reservation:'رزرو قدیمی برای این شب ثبت شده و در سطح کل اقامتگاه نگه داشته می‌شود.',
 closed:'این شب در تقویم میزبان بسته است.',
 not_enough_units:'برای تعداد اتاق انتخابی در این شب ظرفیت کافی نیست.',
};
function unavailableReason(option){
 roomStep.append(an('strong','این اتاق در بازهٔ انتخابی قابل رزرو نیست.'));
 if(option?.blockedNights?.length){
  const list=an('ul','','stay-room-blocked-list');
  for(const {date,reason,availableUnits} of option.blockedNights){
   const quantityNote=reason==='not_enough_units'&&Number.isInteger(availableUnits)
    ?availableUnits===0?'همهٔ واحدهای این اتاق پر شده‌اند.':'فقط '+faNumber(availableUnits)+' واحد آزاد است.'
    :nightReasons[reason]||'قابل رزرو نیست.';
   list.append(an('li',dateLabel(date)+'؛ '+quantityNote));
  }
  roomStep.append(list);
 }else if(option?.message)roomStep.append(an('p',option.message));
 roomStep.append(ab('تغییر تاریخ یا تعداد اتاق',amendDates,'stay-room-revise'));
}
function selectRate(option,button){
 if(submitting)return;
 for(const old of rateArea.querySelectorAll('button[data-room-select]'))old.setAttribute('aria-pressed','false');
 button.setAttribute('aria-pressed','true');
 roomProgress(3);
 form.elements.acceptRules.checked=false;
 roomSelected=option;quote=option.quote;quoteFingerprint=fingerprint();retryToken=crypto.randomUUID();
 const confirmation=an('div','','stay-quote-confirmation');
 const headline=an('h3','۴. اطلاعات و تأیید نهایی');
 headline.tabIndex=-1;
 const price=an('div','','stay-quote-confirmation-price');price.append(an('span','جمع کل اقامت'),an('strong',money(quote.total)));
 confirmation.append(headline,an('p',option.room.title+(quote.ratePlan?' · '+quote.ratePlan.title:'')),price);
 const details=an('details','','stay-quote-confirmation-detail');
 details.append(an('summary','دیدن ریز قیمت و ودیعه'),quoteView(quote));
 const actions=an('div','','stay-wizard-actions');actions.append(ab('بازگشت به قیمت و موجودی',backToRates,'light stay-room-revise'));
 quoteBox.replaceChildren(confirmation,details,actions);
 submit.textContent=a.rules.bookingMode==='instant'?'تأیید نهایی و ثبت رزرو':'تأیید نهایی و ارسال درخواست';
 submit.disabled=false;focusStep(headline);
}
function invalidate(nextStage){
 quote=null;quoteFingerprint='';roomSelected=null;retryToken=null;generation++;
 checkButton.disabled=false;submit.disabled=true;submit.textContent='ابتدا موجودی و قیمت را بررسی کن';
 quoteBox.replaceChildren();clearBookingReceipt(result);result.replaceChildren();
 if(roomMode==='active'){
  roomProgress(Number.isInteger(nextStage)?nextStage:preferredRoom?1:0);renderStayContext();
  roomStep.replaceChildren();rateArea?.replaceChildren();
 }
}
async function loadCalendar(){if(roomMode!=='legacy')return;availability=await aapi('/'+id+'/calendar?start='+accommodationToday()+'&end='+accommodationAddDays(accommodationToday(),730));calendar?.render();}
function render(){
 document.title=a.title+' | همسفر';document.getElementById('stay-title').textContent=a.title;
 document.getElementById('stay-meta').textContent=a.type+' · '+a.province+'، '+a.city+' · به میزبانی '+a.host.name;
 mountStayGallery(document.getElementById('stay-gallery'),a.photos,{title:a.title});
 const r=a.rules;
 document.getElementById('stay-starting-price').textContent='از '+money(a.pricing.basePrice)+' / شب · '+(r.bookingMode==='instant'?'تأیید خودکار رزرو':'با تأیید میزبان');
 form.elements.guests.max=a.details.maxGuests;form.elements.guests.value=Math.min(2,a.details.maxGuests);form.elements.arrival.min=accommodationToday();form.elements.departure.min=accommodationToday();
 const params=new URLSearchParams(location.search);for(const k of ['arrival','departure','guests'])if(params.get(k))form.elements[k].value=params.get(k);
 if(roomMode==='legacy')calendar=mountAccommodationCalendar(document.getElementById('stay-guest-calendar'),{startInput:form.elements.arrival,endInput:form.elements.departure,onChange:invalidate,getDay:date=>{const row=availability.calendar.find(c=>c.date===date),day=new Date(date+'T12:00:00Z').getUTCDay();return {busy:availability.busy.some(c=>c.date===date),blocked:row?.state==='blocked'||!r.weekdays.includes(day),price:row?.price??([4,5].includes(day)?a.pricing.weekendPrice:a.pricing.basePrice)};}});
 if(roomMode==='active'){
  form.elements.guests.max=100;form.elements.guests.value=Number(params.get('guests'))||2;
  const quantity=an('label','تعداد واحد از همین نوع'),input=an('input');
  input.type='number';input.name='roomQuantity';input.min=1;input.max=10;input.value=1;input.required=true;quantity.append(input);
  form.querySelector('.stay-fields').append(quantity);
  const end=accommodationAddDays(accommodationToday(),r.horizonDays);
  form.elements.arrival.max=accommodationAddDays(end,-1);form.elements.departure.max=end;
  input.addEventListener('input',invalidate);
  input.addEventListener('change',()=>{if(input.validity.valid)roomCalendar?.setQuantity(Number(input.value));});
  const calendarBox=document.getElementById('stay-guest-calendar'),fieldGroup=form.querySelector('.stay-fields');
  calendarBox.classList.remove('stay-calendar');calendarBox.classList.add('stay-priced-calendar-host');
  fieldGroup.before(calendarBox);
  const manual=an('details','','priced-calendar-manual');manualDates=manual;
  manual.append(an('summary','ورود دستی تاریخ'));
  const dayInputs=an('div','','stay-fields');
  for(const name of ['arrival','departure'])dayInputs.append(form.elements[name].closest('label'));
  manual.append(dayInputs);calendarBox.after(manual);
  const onDates=()=>{
   form.elements.departure.min=form.elements.arrival.value?accommodationAddDays(form.elements.arrival.value,1):accommodationToday();
   invalidate();
  };
  const guestArea=an('section','','stay-room-guests');guestArea.append(an('h3','چه کسانی سفر می‌کنند؟'));
  fieldGroup.before(guestArea);guestArea.append(fieldGroup);
  const kids=form.elements.childrenAges.closest('label'),kidsPanel=an('details','','stay-room-kids');
  kidsPanel.append(an('summary','کودک همراه دارید؟'),kids);guestArea.append(kidsPanel);
  roomCalendar=mountPricedRoomCalendar(calendarBox,{arrival:form.elements.arrival,departure:form.elements.departure,last:end,onDates,
   onApply(){void checkPrice();},
   loadDays:(roomId,start,end,quantity)=>aapi('/'+id+'/room-sales/calendar?'+new URLSearchParams({roomId,start,end,quantity}))
  });
  for(const el of [form.elements.arrival,form.elements.departure])el.addEventListener('input',()=>{onDates();roomCalendar.manualChange();});
  introTitle=an('h2','اتاق را انتخاب کنید');introTitle.id='stay-room-choices-title';introTitle.tabIndex=-1;
  introHint=an('p');
  roomOptions=an('div');steps=an('ol','','stay-room-progress');
  for(const label of stageNames){
   const item=an('li'),number=an('span');number.setAttribute('aria-hidden','true');
   item.append(number,an('strong',label));steps.append(item);
  }
  steps.setAttribute('aria-label','مراحل رزرو');
  bookingPanel=form.closest('.stay-booking-panel');bookingPanel.classList.add('stay-booking-inline');
  const bookingTitle=bookingPanel.querySelector('h2');bookingTitle.remove();
  changedRoom=document.getElementById('stay-starting-price');changedRoom.classList.add('stay-room-chosen-name');
  const change=ab('تغییر اتاق',chooseOtherRoom,'light stay-room-revise');
  const selectedRibbon=an('div','','stay-room-selected-ribbon'),roomName=an('div');
  changedRoom.before(selectedRibbon);roomName.append(an('span','اتاق انتخاب‌شده'),changedRoom);selectedRibbon.append(roomName,change);
  stayContext=an('div','','stay-room-context stay-wizard-context');selectedRibbon.after(stayContext);

  criteriaStage=an('section','','stay-wizard-stage');
  criteriaTitle=an('h3','۲. تاریخ و تعداد مهمان');criteriaTitle.tabIndex=-1;
  const checkArea=an('div','','stay-room-checkbar stay-wizard-date-actions');
  checkArea.append(an('p','تاریخ و تعداد مهمان را که مشخص کردی، قیمت و موجودی همان اتاق را ببین.'),checkButton);
  criteriaStage.append(criteriaTitle,guestArea,calendarBox,manual,checkArea);
  checkButton.textContent='دیدن قیمت و موجودی';
  priceStage=an('section','','stay-wizard-stage');priceTitle=an('h3','۳. قیمت و موجودی');priceTitle.tabIndex=-1;
  rateArea=an('div','','stay-room-live-rates');const priceActions=an('div','','stay-wizard-actions');
  priceActions.append(ab('ویرایش تاریخ و مهمان',amendDates,'light stay-room-revise'));
  priceStage.append(priceTitle,priceActions,roomStep,rateArea);
  form.prepend(criteriaStage,priceStage);
  const introduction=an('div','','stay-room-intro');
  introduction.append(an('span','رزرو اقامت','stay-room-kicker'),introTitle,introHint,steps);
  choices.append(introduction,roomOptions,bookingPanel);
  choices.hidden=false;box.querySelector('.stay-layout').classList.add('stay-layout-details-only');
  roomProgress(0);
  renderRoomChoices();
 }else if(roomMode!=='legacy'){
  form.hidden=true;document.getElementById('stay-starting-price').textContent=roomMode==='paused'?'فروش اتاق‌های این اقامتگاه فعلاً متوقف است.':'این اقامتگاه هنوز برای رزرو در دسترس نیست.';
 }
 renderStayDetails(a,{active:roomMode==='active'});
 box.hidden=false;
 if(window.L&&a.location.latitude!==null){const latlng=[a.location.latitude,a.location.longitude],map=L.map('stay-detail-map',{scrollWheelZoom:false}).setView(latlng,a.location.approximate?12:16);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);if(a.location.approximate)L.circle(latlng,{radius:1000,color:'#176b60',fillOpacity:.15}).addTo(map);else L.marker(latlng,{icon:venueLeafletIcon(L,'stay')}).addTo(map).bindTooltip(a.title);}
 else document.getElementById('stay-detail-map').replaceChildren(an('p','نقشه بارگذاری نشد؛ پس از تأیید رزرو، نشانی دقیق در دسترس خواهد بود.'));
}
async function checkPrice(){
 if(roomMode==='active'){
  if(!preferredRoom||submitting||checkButton.disabled)return;
  if(!form.elements.arrival.value||!form.elements.departure.value){
   roomProgress(1);roomCalendar?.focus();return;
  }
  for(const k of ['arrival','departure','guests','roomQuantity']){
   if(!form.elements[k].validity.valid){
    roomProgress(1);
    if(['arrival','departure'].includes(k)&&manualDates)manualDates.open=true;
   }
   if(!form.elements[k].reportValidity())return;
  }
 }
 const key=fingerprint(),seq=++generation;errorBox.replaceChildren();submit.disabled=true;checkButton.disabled=true;
 try{
  if(roomMode==='active'){
   const preferredId=preferredRoom.id;
   quote=null;roomSelected=null;quoteFingerprint='';retryToken=null;quoteBox.replaceChildren();checkout.hidden=true;
   rateArea.replaceChildren();roomStep.replaceChildren(an('p','در حال بررسی قیمت و موجودی…'));
   roomProgress(2);roomCalendar?.collapse();focusStep(priceTitle);
   const data=await aapi('/'+id+'/room-sales/quote',{...roomRequest(),roomId:preferredId});
   if(seq!==generation||key!==fingerprint())return;
   const option=data.options.find(item=>item.room.id===preferredId);
   roomStep.replaceChildren();
   if(!option?.available||!option.quote){unavailableReason(option);return;}
   const range=quotedRoomNightlyRange(option);
   if(range)rateArea.append(an('p','نرخ هر شب یک واحد در این بازه: '+(range.min===range.max?money(range.min):faNumber(range.min)+' تا '+money(range.max))));
   rateArea.append(roomRateChoices(option,{confirmPlan:true,onSelect:selectRate}));
   return;
  }
  const data=await aapi('/'+id+'/quote',{arrival:form.elements.arrival.value,departure:form.elements.departure.value,guests:Number(form.elements.guests.value),childrenAges:childrenAges()});if(seq!==generation||key!==fingerprint())return;quote=data.quote;quoteFingerprint=key;quoteBox.replaceChildren(quoteView(quote));submit.textContent=a.rules.bookingMode==='instant'?'ثبت رزرو با تأیید خودکار':'ارسال درخواست رزرو';submit.disabled=false;}
 catch(e){
  if(seq===generation){
   if(roomMode==='active'){
    invalidate(2);roomStep.append(an('p',e.message),ab('تلاش دوباره',()=>void checkPrice(),'light stay-room-revise'));
   }
   else{invalidate();aerror(errorBox,e);await loadCalendar().catch(()=>{});}
  }
 }
 finally{if(seq===generation)checkButton.disabled=false;}
}
form.elements.guests.addEventListener('input',invalidate);form.elements.childrenAges.addEventListener('input',invalidate);
document.getElementById('stay-check-price').onclick=checkPrice;
// Enter in an input must not implicitly place a reservation.
form.addEventListener('keydown',event=>{
 if(roomMode==='active'&&event.key==='Enter'&&event.target.matches('input:not([type=checkbox])'))event.preventDefault();
});
form.onsubmit=async e=>{
 e.preventDefault();if(submitting)return;
 if(roomMode==='active'&&(bookingStage!==3||!roomSelected))return;
 if(!form.reportValidity())return;
 if(!quote||quoteFingerprint!==fingerprint()){await checkPrice();return;}
 submitting=true;submit.disabled=true;errorBox.replaceChildren();
 try{
  const b={arrival:form.elements.arrival.value,departure:form.elements.departure.value,guests:Number(form.elements.guests.value),name:form.elements.name.value,phone:form.elements.phone.value,note:form.elements.note.value,acceptRules:form.elements.acceptRules.checked,expectedTotal:quote.total,childrenAges:childrenAges()};
  const response=roomMode==='active'
   ?await aapi('/'+id+'/room-sales/book',{...b,...roomRequest(),roomId:roomSelected.room.id,planId:roomSelected.ratePlan?.id||roomSelected.quote.ratePlan?.id,expectedKey:roomSelected.key,token:retryToken})
   :await aapi('/'+id+'/book',b);
  const receipt={listingTitle:a.title,roomTitle:roomSelected?.room.title,arrival:b.arrival,departure:b.departure};
  invalidate(roomMode==='active'?4:undefined);showBookingReceipt(result,response,receipt);
  // A failure refreshing the calendar cannot undo a confirmed submission.
  void loadCalendar().catch(()=>{});
 }catch(err){
  if(roomMode==='active'&&(!err.status||err.status>=500)){
   submit.disabled=false;aerror(errorBox,Error('پاسخ قطعی ثبت نرسید. برای بررسی همان ثبت، دوباره همین دکمه را بزن.'));
  }else{invalidate();aerror(errorBox,err);await loadCalendar().catch(()=>{});}
 }
 finally{submitting=false;}
};
const catalog=new URLSearchParams(location.search).get('catalog');
if(catalog!==null){
 const {showCatalogProfile}=await import('./accommodation-profile.mjs');await showCatalogProfile(catalog);
}else try{if(!/^[a-f0-9-]{36}$/.test(id||''))throw Error('شناسهٔ اقامتگاه معتبر نیست.');a=(await aapi('/'+id)).accommodation;const sales=await aapi('/'+id+'/room-sales');roomMode=sales.mode;roomDefaults=sales.rooms||[];await loadCalendar();render();}catch(e){aerror(errorBox,e);}
