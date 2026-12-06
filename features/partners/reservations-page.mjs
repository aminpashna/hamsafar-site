import {element as el,api,field,formWithStatus,button,card,notice,number} from '../../shared/account-ui.mjs';
import {dateLabel,selectField,stateBadge,statusLabels,metric} from './partners-ui.mjs';
import {roomKinds,roomMealLabel} from '../../accommodation-room-model.mjs';
const states={
 restaurant:['pending','confirmed','seated','completed','cancelled','declined','expired','no_show'],
 accommodation:['pending','accepted','declined','cancelled','expired'],guide:['active','completed'],
};
const amountLabel=value=>Number.isSafeInteger(value)?number(value)+' تومان':'ثبت نشده';
const moneyRows=[
 ['جمع شب‌ها','subtotal'],['تخفیف کسرشده','discount'],['هزینهٔ مهمان اضافه','extra'],
 ['هزینهٔ نظافت','cleaningFee'],['مبلغ کل رزرو','total'],['مبلغ ودیعهٔ ثبت‌شده','deposit'],
];
function reservationDetail(booking) {
 const result=el('div','','partner-reservation-detail-content');
 const status=el('div','','partner-card-heading');
 status.append(el('strong',booking.guestName||'مهمان'),stateBadge(booking.state));
 result.append(status);
 const section=(title, pairs)=>{
  const panel=el('section','','partner-reservation-detail-section'),facts=el('dl','','partner-facts');
  panel.append(el('h3',title),facts);
  for(const [label,value] of pairs)facts.append(el('dt',label),el('dd',value));
  return panel;
 };
 const guests=booking.childCount===null?number(booking.guests)+' نفر'
  :number(booking.guests)+' نفر ( '+number(booking.guests-booking.childCount)+' بزرگسال، '+number(booking.childCount)+' کودک )';
 const check=(day,start,end)=>dateLabel(day)+(start?' · '+start+(end?' تا '+end:''):'');
 const identity=[['شناسهٔ کامل رزرو',booking.id],['تاریخ ثبت',dateLabel(booking.createdAt)],['تلفن مهمان',booking.guestPhone||'ثبت نشده']];
 if(booking.expiresAt)identity.push(['مهلت پاسخ',dateLabel(booking.expiresAt)]);
 const accommodation=[
  ['ورود',check(booking.arrival,booking.checkIn,booking.checkInUntil)],
  ['خروج',check(booking.departure,booking.checkOut)],['مهمان‌ها',guests],
  [booking.room?.legacyAssignment?'تخصیص موجودی رزرو قدیمی':'اتاق یا واحد',booking.room?.title||'اتاق یا واحد مشخصی برای این رزرو ثبت نشده'],
 ];
 if(booking.room) {
  if(roomKinds[booking.room.kind])accommodation.push(['نوع واحد',roomKinds[booking.room.kind]]);
  if(booking.room.quantity>0)accommodation.push(['تعداد واحد',number(booking.room.quantity)]);
 }
 accommodation.push(['طرح رزرو',booking.ratePlan?.title||'طرح جداگانه ثبت نشده'],
  ['وعدهٔ غذایی',booking.ratePlan?roomMealLabel(booking.ratePlan.meal):'ثبت نشده']);
 const grid=el('div','','partner-reservation-detail-grid');
 grid.append(section('اطلاعات رزرو',identity),section('مشخصات اقامت',accommodation));
 result.append(grid);

 const prices=el('section','','partner-reservation-detail-section');
 prices.append(el('h3','نرخ شب‌به‌شب'));
 if(booking.nights.length) {
  const withUnit=booking.nights.some(night=>Number.isSafeInteger(night.unitPrice));
  const table=el('table','','partner-nightly-rates'),head=el('thead'),headers=el('tr'),body=el('tbody');
  for(const label of (withUnit?['شب','نرخ هر واحد','جمع شب']:['شب','نرخ شب'])) {
   const cell=el('th',label);cell.scope='col';headers.append(cell);
  }
  head.append(headers);table.append(head,body);
  for(const night of booking.nights) {
   const tr=el('tr');tr.append(el('td',dateLabel(night.date)));
   if(withUnit)tr.append(el('td',amountLabel(night.unitPrice)));
   tr.append(el('td',amountLabel(night.price)));body.append(tr);
  }
  prices.append(table);
 } else prices.append(el('p','نرخ شبانه برای این رزرو ثبت نشده.','muted'));
 const total=section('ریز هزینه‌ها',moneyRows.map(([name,key])=>[name,amountLabel(booking.amount[key])]));
 total.append(el('small','این ارقام مربوط به زمان رزرو هستند و به معنی دریافت یا تسویه نیستند.','muted'));
 result.append(prices,total);

 const cancellation=el('section','','partner-reservation-detail-section'),rule=booking.cancellation;
 cancellation.append(el('h3','شرایط لغو ثبت‌شده'));
 if(rule.policy==='nonrefundable')cancellation.append(el('p','غیرقابل استرداد'));
 else if(Number.isInteger(rule.days)&&Number.isInteger(rule.refundPercent)&&Number.isInteger(rule.lateRefundPercent))
  cancellation.append(el('p','لغو تا '+number(rule.days)+' روز پیش از ورود: '+number(rule.refundPercent)+'٪ بازپرداخت؛ پس از آن '+number(rule.lateRefundPercent)+'٪.'));
 else cancellation.append(el('p',rule.note?'':'شرایط لغو برای این رزرو ثبت نشده.','muted'));
 if(rule.note)cancellation.append(el('p',rule.note,'partner-note'));
 result.append(cancellation);
 if(booking.note){
  const notes=el('section','','partner-reservation-detail-section');
  notes.append(el('h3','یادداشت مهمان'),el('p',booking.note,'partner-note'));result.append(notes);
 }
 return result;
}
export async function renderReservations(host, context) {
 const resource=context.resource;
 host.append(el('h2','رزروهای '+resource.name));
 if(!resource.permissions.reservationsRead){host.append(notice('مجوز مشاهده رزروهای این مجموعه برای حساب شما فعال نیست.'));return;}
 const search=field('نام مهمان، تلفن یا شناسه رزرو',{type:'search'});
 const state=selectField('وضعیت رزرو',[['','همه وضعیت‌ها'],...states[resource.type].map(key=>[key,statusLabels[key]])]);
 if(states[resource.type].includes(context.initialState))state.input.value=context.initialState;
 const from=field('از تاریخ میلادی',{type:'date'}),to=field('تا تاریخ میلادی',{type:'date'});
 const form=el('form','','partner-filters'),submit=el('button','اعمال فیلتر','primary');submit.type='submit';
 const list=el('div'),detail=el('div'),metrics=el('div','','partner-metrics');
 let offset=0,generation=0;
 form.append(search.wrap,state.wrap);
 if(resource.type!=='guide')form.append(from.wrap,to.wrap);
 form.append(submit,button('پاک‌کردن فیلترها',async()=>{search.input.value='';state.input.value='';from.input.value='';to.input.value='';offset=0;await load();}));
 const dialog=el('dialog','','partner-reservation-dialog');
 const dialogTitle=el('h2','جزئیات رزرو'),dialogBody=el('div','','partner-reservation-dialog-body');
 dialogTitle.id='partner-reservation-dialog-title';dialog.setAttribute('aria-labelledby',dialogTitle.id);
 const dialogBar=el('div','','partner-reservation-dialog-bar');
 const close=button('بستن جزئیات',()=>dialog.close());
 dialogBar.append(dialogTitle,close);dialog.append(dialogBar,dialogBody);
 let detailGeneration=0,detailTrigger=null;
 dialog.addEventListener('close',()=>{++detailGeneration;dialogBody.replaceChildren();if(detailTrigger?.isConnected)detailTrigger.focus();detailTrigger=null;});
 async function showDetails(booking,trigger) {
  const current=++detailGeneration;
  detailTrigger=trigger;
  dialogBody.replaceChildren(notice('در حال دریافت جزئیات رزرو…'));
  if(!dialog.open){dialog.showModal();close.focus();}
  try{
   const params=new URLSearchParams({type:resource.type,id:resource.id,bookingId:booking.id});
   const data=await api('/partners/reservations?'+params);
   if(current===detailGeneration&&dialog.open)dialogBody.replaceChildren(reservationDetail(data.booking));
  }catch(error){
   if(current===detailGeneration&&dialog.open)
    dialogBody.replaceChildren(notice(error.message,'error'),button('تلاش دوباره',()=>showDetails(booking,trigger)));
  }
 }
 host.append(metrics,form,list,detail,dialog);
 async function load(){
  const current=++generation;
  const params=new URLSearchParams({type:resource.type,id:resource.id,q:search.input.value,state:state.input.value,
   from:from.input.value,to:to.input.value,offset});
  list.setAttribute('aria-busy','true');
  try{
   const data=await api('/partners/reservations?'+params);if(current!==generation)return;
   metrics.replaceChildren(metric(number(data.totals.total),'کل رزروهای مجموعه'),metric(number(data.totals.pending),'منتظر پاسخ'),
    metric(number(data.totals.today),resource.type==='guide'?'برنامه‌های باز':'رزروهای امروز'));
   list.replaceChildren();detail.replaceChildren();
   if(!data.items.length)list.append(notice('رزروی با این شرایط پیدا نشد.'));
   for(const booking of data.items){
    const row=el('article','','partner-booking');
    const head=el('div','','partner-card-heading');head.append(el('h3',booking.guest_name||'مسافر برنامه'),stateBadge(booking.state));
    const facts=el('dl','','partner-facts');
    const pairs=[['شناسه',booking.id.slice(0,8)],['تعداد نفرات',number(booking.guests)],
     ['تاریخ',resource.type==='guide'?'ثبت درخواست: '+dateLabel(booking.created_at):dateLabel(booking.start_date)+(booking.end_date!==booking.start_date?' تا '+dateLabel(booking.end_date):'')],
     ['منبع',booking.source==='manual'?'تلفنی یا حضوری':'همسفر']];
    if(booking.room_name)pairs.push(['اتاق یا واحد',booking.room_name+' · '+number(booking.room_quantity)+' واحد']);
    if(booking.rate_plan_title)pairs.push(['طرح رزرو',booking.rate_plan_title]);
    if(booking.guest_phone)pairs.push(['تلفن مهمان',booking.guest_phone]);
    for(const [label,value]of pairs)facts.append(el('dt',label),el('dd',value));
    const actions=el('div','','actions');
    if(resource.type==='accommodation'){
     const view=button('جزئیات رزرو',()=>showDetails(booking,view));
     view.setAttribute('aria-haspopup','dialog');actions.append(view);
    }
    if(resource.permissions.reservationsManage){
     const available=booking.state==='pending'?[['accept','تأیید رزرو'],['decline','رد درخواست']]
      :resource.type==='restaurant'&&booking.state==='confirmed'?[['seat','ثبت پذیرش']]
      :resource.type==='restaurant'&&booking.state==='seated'?[['complete','پایان پذیرایی']]:[];
     for(const [action,label]of available)actions.append(button(label,()=>confirmAction(booking,action,label)));
    }
    if(resource.permissions.paymentsRecord)actions.append(button('ثبت دریافت یا بازپرداخت',()=>payment(booking)));
    row.append(head,facts);if(booking.note)row.append(el('p',booking.note,'partner-note'));row.append(actions);list.append(row);
   }
   const paging=el('div','','actions');
   if(offset)paging.append(button('صفحه قبل',async()=>{offset=Math.max(0,offset-25);await load();}));
   if(data.hasMore)paging.append(button('صفحه بعد',async()=>{offset=data.nextOffset;await load();}));
   list.append(paging);
  }catch(error){if(current===generation)list.replaceChildren(notice(error.message,'error'),button('تلاش دوباره',load));}
  finally{if(current===generation)list.removeAttribute('aria-busy');}
 }
 function confirmAction(booking,action,label){
  const section=card(label,'برای '+(booking.guest_name||'مسافر برنامه')+'، رزرو '+booking.id.slice(0,8));
  const confirmation=formWithStatus('تأیید نهایی',async()=>{
   await api('/partners/action',{type:resource.type,scopeId:resource.id,action:'reservation',payload:{id:booking.id,action}});
   context.message('وضعیت رزرو در '+resource.name+' به‌روز شد.');await load();
  });
  confirmation.controls.append(notice(action==='decline'?'با رد درخواست، ظرفیت این رزرو طبق قواعد رزرو آزاد می‌شود.':'وضعیت این رزرو در همسفر به‌روز می‌شود.'));
  section.append(confirmation.form,button('انصراف',()=>detail.replaceChildren()));detail.replaceChildren(section);section.scrollIntoView({block:'start',behavior:'smooth'});
 }
 function payment(booking){
  const section=card('ثبت دریافت خارج از سامانه','فقط مبلغ واقعاً دریافت‌شده یا بازپرداخت‌شده را ثبت کن. این فرم انتقال پول یا تسویه با همسفر انجام نمی‌دهد.');
  const kind=selectField('نوع رویداد',[['deposit','بیعانه دریافتی'],['settlement','تسویه صورتحساب رستوران'],['refund','بازپرداخت انجام‌شده']],'deposit');
  const amount=field('مبلغ به تومان',{name:'amount',type:'number',required:true});amount.input.min='1';amount.input.step='1';amount.input.max='10000000000';
  const form=formWithStatus('ثبت رویداد مالی',async(values)=>{
   await api('/partners/action',{type:resource.type,scopeId:resource.id,action:'payment',payload:{id:booking.id,kind:kind.input.value,
    amount:Number(values.get('amount')),reference:values.get('reference'),note:values.get('note')}});
   context.message('رویداد مالی رزرو '+booking.id.slice(0,8)+' ثبت شد.');await load();
  });
  form.controls.append(kind.wrap,amount.wrap,field('شماره رسید یا مرجع یکتا',{name:'reference',required:true,maxLength:120}).wrap,
   field('توضیح',{name:'note',type:'textarea',maxLength:500}).wrap);
  section.append(form.form,button('بستن فرم',()=>detail.replaceChildren()));detail.replaceChildren(section);section.scrollIntoView({block:'start',behavior:'smooth'});
 }
 form.onsubmit=event=>{event.preventDefault();offset=0;void load();};state.input.onchange=()=>{offset=0;void load();};
 await load();
}
