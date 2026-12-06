import {an,ab,aapi,dateLabel,faNumber,money} from '../../accommodation-ui.mjs';
import {accommodationToday,accommodationAddDays,accommodationDates} from '../../accommodation-model.mjs';
import {roomKinds,roomWeekdays,roomAmenityGroups,roomNightRate,roomDraftMissing,roomPlanMeals,roomPlanCancellation} from '../../accommodation-room-model.mjs';
import {encodeStayPhoto} from '../../accommodation-image-upload.mjs';

function control(label,{type='text',value='',options,max,min,length,required=false}={}) {
 const wrap=an('label',label,'room-field');
 const input=an(options?'select':type==='textarea'?'textarea':'input');
 if(options) for(const [key,text] of options)input.add(new Option(text,key));
 else if(type==='textarea')input.rows=3;
 else input.type=type;
 input.value=value??'';
 if(max!==undefined)input.max=max;
 if(min!==undefined)input.min=min;
 if(length)input.maxLength=length;
 input.required=required;
 wrap.append(input);return {wrap,input};
}
function inlineNotice(text,kind='info') {
 const box=an('p',text,'room-message '+kind);box.setAttribute('role',kind==='error'?'alert':'status');return box;
}
function submitButton(label) {
 const b=an('button',label,'primary');b.type='submit';return b;
}
const sourceLabel={base:'نرخ پایه',weekday:'نرخ روز هفته',date:'نرخ تاریخ خاص'};
const changeLabel={keep:'بدون تغییر',set:'تعیین مقدار',reset:'برگشت به پیش‌فرض'};

export function mountRoomDrafts(mount,getCurrent,{adminMode=false}={}) {
 const entry=an('div','','room-entry');
 const intro=an('div');
 intro.append(an('strong','اتاق‌ها و واحدهای قابل رزرو'),an('p','عکس، ظرفیت و نرخ شبانهٔ هر نوع را جدا آماده کن.'));
 const panel=an('section','','room-panel');panel.hidden=true;
 const opener=ab('مدیریت اتاق‌ها و نرخ شبانه',open,'room-open');
 opener.setAttribute('aria-expanded','false');
 panel.id='stay-room-drafts';opener.setAttribute('aria-controls',panel.id);
 entry.append(intro,opener);mount.append(entry,panel);
 panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();close();}});

 let listingId='', generation=0, selected=null, rows=[], busy=false;
 let shell, list, workspace, notice, heading, saleRegion, sales=null;
 const path=(room='',action='')=>'/'+listingId+'/rooms'+(room?'/'+room:'')+(action?'/'+action:'');
 function close(restore=true){
  generation++;listingId='';selected=null;sales=null;panel.hidden=true;panel.replaceChildren();opener.setAttribute('aria-expanded','false');
  if(restore)opener.focus();
 }
 function say(text,kind){notice.replaceChildren(inlineNotice(text,kind));}
 async function run(fn){
  if(busy)return;
  busy=true;
  const token=generation;
  const buttons=[...panel.querySelectorAll('button:not(:disabled),input[type=file]:not(:disabled)')];
  for(const button of buttons)button.disabled=true;
  try{await fn(token);}catch(error){
   if(token===generation)say(error.message||'ذخیره انجام نشد.','error');
  }finally{
   busy=false;
   for(const button of buttons)button.disabled=false;
  }
 }
 async function refreshList(token){
  const [result,context]=await Promise.all([aapi(path()),aapi('/'+listingId+'/room-sales/preview?connection=1')]);
  if(token!==generation)return false;
  rows=result.rooms;sales=context;
  renderList();renderSales();
  return true;
 }
 function renderSales(){
  saleRegion.replaceChildren();
  if(!sales)return;
  const {sale,review,connection}=sales;
  const active=sale==='active',paused=sale==='paused',pending=review?.state==='pending'&&review.current,
   unchanged=active&&review?.state==='approved'&&review.current,missing=connection?.blockers||[];
  const card=an('section','','room-sales-summary'),lead=an('div'),actions=an('div','','room-actions');
  const label=active?'رزرو اتاق فعال است':paused?'فروش تازه متوقف است':pending?'منتظر بررسی اتاق‌ها':missing.length?'آماده‌سازی اتاق‌ها':'آمادهٔ اتصال به رزرو';
  const badge=an('span',label,'room-chip');badge.dataset.tone=active?'active':'neutral';
  const statusHeading=an('h4','وضعیت رزرو مسافر');statusHeading.tabIndex=-1;lead.append(statusHeading,badge);
  if(active&&!unchanged)lead.append(an('p','نسخهٔ تأییدشده برای مسافر فعال است؛ ویرایش‌های جدید بعد از تأیید جایگزین می‌شوند.'));
  if(!active)lead.append(an('p',paused?'رزروهای ثبت‌شده محفوظ‌اند.':'تا زمان اتصال اتاق‌ها، روش رزرو فعلی مجموعه برقرار است.'));
  if(connection?.legacyHoldDates?.length)lead.append(an('p',faNumber(connection.legacyHoldDates.length)+' شب از رزروهای قبلی محفوظ است؛ این شب‌ها با فعال‌شدن اتاق‌ها دوباره فروخته نمی‌شوند.'));
  if(missing.length){
   const issues=an('ul','','room-checklist');
   missing.forEach(message=>issues.append(an('li',message)));
   lead.append(issues);
  }
  const customer=an('a','مشاهدهٔ صفحهٔ رزرو مسافر','room-link');
  customer.href='./accommodation.html?id='+encodeURIComponent(listingId)+'#stay-room-choices';
  if(sales.listingStatus==='published')actions.append(customer);
  const partner=an('a','پیش‌نمایش در شرکای تجاری','room-link');
  partner.href='./business-partners.html?accommodation='+encodeURIComponent(listingId)+'#room-preview';
  actions.append(partner);
  if(adminMode&&connection?.canActivate&&!missing.length&&!unchanged){
   const start=ab(active?'تأیید نسخهٔ جدید اتاق‌ها':'اتصال اتاق‌ها به رزرو مسافر',()=>{
    if(card.querySelector('form'))return;
    const field=control('دلیل تأیید و فعال‌سازی',{type:'textarea',length:500,required:true});
    const form=an('form','','room-form'),buttons=an('div','','room-actions');
    buttons.append(submitButton('تأیید و فعال‌سازی رزرو'),ab('انصراف',()=>{form.remove();start.focus();}));
    form.append(inlineNotice('نسخهٔ فعلی اتاق‌ها برای مسافر قابل رزرو می‌شود. هیچ رزرو قبلی حذف یا جابه‌جا نمی‌شود.'),field.wrap,buttons);
    form.onsubmit=event=>{
     event.preventDefault();const reason=field.input.value.trim();
     if(!reason){field.input.focus();return;}
     const draftKey=sales.draftKey;
     void run(async token=>{
      await aapi('/'+listingId+'/room-sales/activate',{draftKey,reason});
      if(token!==generation)return;
      await refreshList(token);say('اتاق‌های تأییدشده به رزرو مسافر وصل شدند.','success');
      saleRegion.querySelector('h4')?.focus();
     });
    };
    card.append(form);field.input.focus();
   },'primary');
   actions.append(start);
  }
  let allocationPanel;
  const legacy=adminMode&&connection?.canActivate?connection.unassignedBookings||[]:[];
  if(legacy.length&&sales.publishedRooms?.length){
   const section=an('details','','room-box room-form');
   section.append(an('summary','تخصیص موجودی رزرو قدیمی'),
    an('p','فقط پس از احراز نوع و تعداد واقعی واحدها تخصیص بده. مبلغ، تاریخ و وضعیت رزرو تغییر نمی‌کند.'));
   const reservation=control('رزرو قدیمی',{options:[['','انتخاب رزرو'],...legacy.map(b=>[b.id,
    dateLabel(b.arrival)+' تا '+dateLabel(b.departure)+' (خروج) · '+faNumber(b.guests)+' مهمان · '+(b.state==='accepted'?'تأییدشده':'در انتظار پاسخ')])],required:true});
   const room=control('اتاق یا واحد برای تخصیص',{options:[['','انتخاب اتاق'],...sales.publishedRooms.map(item=>[item.id,item.title])],required:true});
   const quantity=control('تعداد واحد برای رزرو قدیمی',{type:'number',min:1,max:10,required:true});
   const reason=control('دلیل و مبنای تخصیص',{type:'textarea',length:500,required:true});
   const fields=an('div','','room-grid');fields.append(reservation.wrap,room.wrap,quantity.wrap,reason.wrap);
   const form=an('form','','room-form');form.append(fields,submitButton('تخصیص بدون تغییر رزرو'));
   form.onsubmit=event=>{
    event.preventDefault();
    const booking=legacy.find(item=>item.id===reservation.input.value);
    if(!booking||!form.reportValidity()||!reason.input.value.trim())return;
    void run(async token=>{
     const done=await aapi('/'+listingId+'/room-sales/assign-legacy',{bookingId:booking.id,bookingRevision:booking.updated,
      roomId:room.input.value,quantity:Number(quantity.input.value),reason:reason.input.value.trim()});
     if(token!==generation)return;
     await refreshList(token);say(faNumber(done.room.quantity)+' واحد «'+done.room.title+'» به رزرو قدیمی تخصیص داده شد؛ مبلغ، تاریخ و وضعیت تغییر نکرد.','success');
     saleRegion.querySelector('h4')?.focus();
    });
   };
   section.append(form);allocationPanel=section;
  }
  if(!adminMode&&sales.canSubmit&&!missing.length&&!pending&&!unchanged){
   actions.append(ab('ارسال اتاق‌ها برای بررسی',()=>run(async token=>{
    await aapi('/'+listingId+'/room-sales/submit',{});
    if(token!==generation)return;
    await refreshList(token);say('اتاق‌ها برای بررسی تیم همسفر ارسال شدند.','success');
   }),'primary'));
  }
  card.append(lead,actions);saleRegion.append(card);if(allocationPanel)saleRegion.append(allocationPanel);
 }
 function renderList(){
  const box=an('div','','room-cards');
  if(!rows.length)box.append(inlineNotice('هنوز نوع اتاق یا واحدی تعریف نشده است.'));
  for(const room of rows){
   const card=an('article','','room-card');
   const copy=an('div'),chip=an('span',roomKinds[room.kind],'room-chip');
   const connected=sales?.sale==='active'&&sales.connection?.liveIds?.includes(room.id);
   copy.append(chip,an('span',connected?'در رزرو مسافر':'هنوز در فهرست فروش نیست','room-chip room-card-status'),an('h4',room.title),an('p',[
     room.details.maxGuests?'تا '+faNumber(room.details.maxGuests)+' مهمان':'بدون ظرفیت',
     faNumber(room.units)+' واحد مشابه',room.basePrice?money(room.basePrice)+' نرخ پایه':'بدون نرخ پایه',
   ].join(' · ')));
   card.append(copy,ab('باز کردن '+room.title,()=>run(async token=>{
    const data=await aapi(path(room.id));
    if(token!==generation)return;
    selected=data.room;renderEditor(selected);renderList();
    workspace.querySelector('h4').focus();
   })));
   if(selected?.id===room.id)card.classList.add('is-current');
   box.append(card);
  }
  const action=ab('افزودن اتاق یا واحد',()=>{
   selected=null;renderEditor(null);
   workspace.querySelector('h4').focus();
  },'primary');
  list.replaceChildren(box);
  if(rows.some(r=>r.kind==='whole'))list.append(inlineNotice('برای حالت دربست، فقط یک واحد قابل رزرو تعریف می‌شود.'));
  else list.append(action);
 }
 async function open(){
  if(!panel.hidden){close();return;}
  if(busy)return;
  const current=getCurrent();
  panel.hidden=false;opener.setAttribute('aria-expanded','true');
  panel.replaceChildren();
  const header=an('div','','room-header');
  heading=an('h3','اتاق‌ها و نرخ شبانه');heading.tabIndex=-1;
  const closeButton=ab('×',()=>close(),'room-close');
  closeButton.setAttribute('aria-label','بستن بخش اتاق‌ها');closeButton.title='بستن بخش اتاق‌ها';
  header.append(heading,closeButton);
  notice=an('div');saleRegion=an('div','','room-sale-status');list=an('div','','room-list');workspace=an('div','','room-workspace');
  shell=an('div','','room-body');shell.append(list,workspace);
  panel.append(header,saleRegion,notice,shell);
  heading.focus();
  if(!current?.id){say('اول خود اقامتگاه را با «ذخیره پیش‌نویس» ذخیره کن. بعد دوباره این بخش را باز کن.');return;}
  listingId=current.id;
  const token=++generation;
  say('در حال خواندن اتاق‌ها…');
  await run(async()=>{if(await refreshList(token))notice.replaceChildren();});
 }
 function renderEditor(room){
  workspace.replaceChildren();
  const section=an('section','','room-box'),title=an('h4',room?'ویرایش '+room.title:'افزودن نوع اتاق یا واحد');title.tabIndex=-1;
  section.append(title);
  if(room){
   const missing=roomDraftMissing(room);
   section.append(inlineNotice(missing.length?'برای تکمیل: '+missing.join('، '):'فیلدهای اصلی این اتاق تکمیل شده‌اند. وضعیت فروش بالای پنل نشان داده می‌شود.'));
  }
  const form=an('form','','room-form'),grid=an('div','','room-grid'),d=room?.details||{};
  const typeOptions=rows.some(x=>x.kind==='whole')?[['whole',roomKinds.whole]]:
   rows.length?Object.entries(roomKinds).filter(([k])=>k!=='whole'):Object.entries(roomKinds);
  const titleField=control('نام اتاق یا واحد',{value:room?.title,required:true,length:100});
  const kind=control('نوع فضا',{options:room?[[room.kind,roomKinds[room.kind]]]:typeOptions,value:room?.kind??typeOptions[0][0]});
  kind.input.disabled=!!room;
  const units=control('تعداد اتاق یا واحد مشابه',{type:'number',value:room?.units,min:1,max:100,required:true});
  units.input.placeholder='مثلاً ۳';
  const unitHelp=an('small');units.wrap.append(unitHelp);
  unitHelp.id='stay-similar-units-help';units.input.setAttribute('aria-describedby',unitHelp.id);
  let enteredUnits=room?.units??'';
  const base=control('نرخ پایه هر شب (تومان)',{type:'number',value:room?.basePrice,min:1000,max:1e10});
  const fields={
   baseGuests:control('ظرفیت پایه',{type:'number',value:d.baseGuests,min:1,max:100}),
   maxGuests:control('ظرفیت کل',{type:'number',value:d.maxGuests,min:1,max:100}),
   maxAdults:control('حداکثر بزرگسال',{type:'number',value:d.maxAdults,min:1,max:100}),
   maxChildren:control('حداکثر کودک',{type:'number',value:d.maxChildren,min:0,max:100}),
   beds:control('تخت و جای خواب',{value:d.beds,length:300}),
   bathroom:control('حمام و سرویس',{value:d.bathroom,length:80}),
   area:control('متراژ (مترمربع)',{type:'number',value:d.area,min:1,max:100000}),
   floor:control('طبقه',{type:'number',value:d.floor,min:-10,max:100}),
   steps:control('تعداد پله',{type:'number',value:d.steps,min:0,max:1000}),
   view:control('چشم‌انداز',{value:d.view,length:120}),
   minNights:control('حداقل شب',{type:'number',value:d.minNights??1,min:1,max:90}),
   accessNotes:control('توضیح دسترسی و ورود',{type:'textarea',value:d.accessNotes,length:500}),
   description:control('توضیحات همین اتاق یا واحد',{type:'textarea',value:d.description,length:2400}),
   specialFeatures:control('امکانات ویژهٔ دیگر این اتاق',{type:'textarea',value:d.specialFeatures,length:650}),
  };
  function whole(){
   const isWhole=kind.input.value==='whole';
   if(!units.input.disabled)enteredUnits=units.input.value;
   units.input.disabled=isWhole;units.input.required=!isWhole;
   units.input.value=isWhole?'1':enteredUnits;
   unitHelp.textContent=isWhole?'اقامتگاه دربست یک واحد دارد.':'الزامی است؛ اگر فقط یک واحد از این نوع داری، ۱ را وارد کن.';
  }
  kind.input.onchange=whole;whole();
  for(const f of [titleField,kind,units,base,...Object.values(fields)])grid.append(f.wrap);
  form.append(grid);
  const amen=an('fieldset','','room-amenities-block');amen.append(an('legend','امکانات همین اتاق؛ جدا از امکانات کل اقامتگاه'));
  const checkBoxes=[];
  for(const [group,values] of Object.entries(roomAmenityGroups)){
   const block=an('div','','room-amenity-group'),checks=an('div','','room-checks');
   block.append(an('h5',group),checks);amen.append(block);
   for(const value of values){
    const label=an('label',value),input=an('input');input.type='checkbox';input.value=value;
    input.checked=d.amenities?.includes(value)||false;label.prepend(input);checks.append(label);checkBoxes.push(input);
   }
  }
  let pendingFiles;
  if(!room){
   const uploads=an('div','','room-box'),label=an('label','عکس‌های همین اتاق یا واحد','room-field');
   pendingFiles=an('input');pendingFiles.type='file';pendingFiles.accept='image/jpeg,image/png,image/webp';pendingFiles.multiple=true;
   label.append(pendingFiles);
   uploads.append(label,an('p','برای انتشار حداقل یک عکس از همین اتاق لازم است. می‌توانی همین حالا عکس انتخاب کنی تا با اولین ذخیره بارگذاری شود.'));
   form.append(uploads);
  }
  const weekly=an('details','','room-weekly');weekly.append(an('summary','نرخ متفاوت بر اساس روز هفته'));
  const weekdays=an('div','','room-grid');
  const weeklyFields=roomWeekdays.map(([day,name])=>{
   const f=control(name+' (تومان)',{value:room?.weekdayPrices?.[day],type:'number',min:1000,max:1e10});
   weekdays.append(f.wrap);return [day,f.input];
  });
  weekly.append(an('p','روز خالی از نرخ پایه پیروی می‌کند. نرخ تاریخ خاص در تقویم اولویت بالاتری دارد.'),weekdays);
  const standard=an('label','نرخ استاندارد در کنار طرح‌های اختصاصی قابل ارائه باشد','room-standard');
  const standardBox=an('input');standardBox.type='checkbox';standardBox.checked=d.standardPlan!==false;standard.prepend(standardBox);
  form.append(amen,weekly,standard,submitButton('ذخیرهٔ پیش‌نویس اتاق'));
  form.onsubmit=event=>{
   event.preventDefault();
   const body={
    ...(room?{revision:selected.revision}:{}),kind:kind.input.value,title:titleField.input.value,units:units.input.value,basePrice:base.input.value,
    details:{...Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.input.value])),standardPlan:standardBox.checked,amenities:checkBoxes.filter(f=>f.checked).map(f=>f.value)},
    weekdayPrices:Object.fromEntries(weeklyFields.map(([day,input])=>[day,input.value])),
   };
   void run(async token=>{
    const data=await aapi(path(room?.id),body);
    if(token!==generation)return;
    selected=data.room;
    const batch=pendingFiles?[...pendingFiles.files]:[];
    try {
     if(batch.length)await uploadRoomPhotos(batch,token);
    }catch(error){
     if(token!==generation)return;
     renderEditor(selected);await refreshList(token);throw Error('پیش‌نویس ذخیره شد؛ عکس‌ها را از بخش تصاویر دوباره اضافه کن. '+error.message);
    }
    if(token!==generation)return;
    renderEditor(selected);workspace.querySelector('h4').focus();say(batch.length?'پیش‌نویس و عکس اتاق ذخیره شد.':'پیش‌نویس اتاق ذخیره شد.','success');
    await refreshList(token);
   });
  };
  section.append(form);
  if(room){
   const archive=ab('بایگانی پیش‌نویس',()=>{
    if(!confirm('این اتاق از فهرست پیش‌نویس‌ها خارج شود؟ داده‌های قبلی پاک نمی‌شوند.'))return;
    void run(async token=>{
     const data=await aapi(path(room.id,'archive'),{revision:selected.revision});
     if(token!==generation)return;
     rows=data.rooms;selected=null;renderList();workspace.replaceChildren();say('پیش‌نویس بایگانی شد.','success');heading.focus();
    });
   },'room-danger');
   section.append(archive);
  }
  workspace.append(section);
  if(room){
   workspace.append(photoSection(),calendarSection(),ratePlanSection());
  }
 }
 async function uploadRoomPhotos(batch,token,onPhoto=()=>{}){
  if(selected.photos.length+batch.length>12)throw Error('حداکثر ۱۲ عکس قابل ثبت است.');
  for(const file of batch){
   const webp=await encodeStayPhoto(file);
   if(token!==generation)return;
   const response=await fetch('/api/accommodations'+path(selected.id,'photo')+'?revision='+selected.revision,{method:'POST',headers:{'Content-Type':'image/webp'},body:webp});
   const data=await response.json();if(!response.ok)throw Error(data.error||'ذخیرهٔ عکس ممکن نشد.');
   if(token!==generation)return;
   selected=data.room;onPhoto();
  }
 }
 function photoSection(){
  const box=an('section','','room-box'),grid=an('div','','room-photos');
  box.append(an('h4','عکس‌های اختصاصی اتاق'),an('p','تا ۱۲ عکس، پس از تبدیل به WebP ذخیره می‌شود. اولین عکس شاخص است.'));
  const label=an('label','افزودن عکس اتاق','room-field'),files=an('input');
  files.type='file';files.accept='image/jpeg,image/png,image/webp';files.multiple=true;label.append(files);box.append(label,grid);
  function paint(){
   grid.replaceChildren();
   selected.photos.forEach((photo,index)=>{
    const card=an('div','','room-photo'),img=an('img');img.src=photo.url;img.alt=photo.caption||selected.title;
    img.loading='lazy';
    const caption=control('توضیح عکس',{value:photo.caption,length:200});
    const savePhoto=(extra)=>run(async token=>{
     const data=await aapi(path(selected.id,'photo'),{revision:selected.revision,photoId:photo.id,caption:caption.input.value,...extra});
     if(token!==generation)return;
     selected=data.room;paint();say('تغییر عکس ذخیره شد.','success');await refreshList(token);
    });
    const buttons=an('div','','room-actions');
    buttons.append(ab('ذخیرهٔ توضیح',()=>savePhoto({})),ab(index===0?'عکس شاخص':'انتخاب به‌عنوان شاخص',()=>savePhoto({cover:true})),
     ab('حذف',()=>{if(confirm('این عکس از پیش‌نویس اتاق حذف شود؟'))void savePhoto({remove:true});},'room-danger'));
    card.append(img,caption.wrap,buttons);grid.append(card);
   });
  }
  files.onchange=()=>{
   const batch=[...files.files];
   void run(async token=>{
    await uploadRoomPhotos(batch,token,paint);
    if(token!==generation)return;
    files.value='';say('عکس اتاق ذخیره شد.','success');await refreshList(token);
   });
  };
  paint();return box;
 }
 function ratePlanSection(){
  const box=an('section','','room-box'),items=an('div','','room-cards'),editing=an('div');
  box.append(an('h4','طرح‌های رزرو همین اتاق'),
   an('p','برای یک اتاق، چند قیمت و شرایط بساز؛ مانند «با صبحانه» یا «غیرقابل‌استرداد». همهٔ طرح‌ها از همان موجودی اتاق استفاده می‌کنند. تغییر طرح پس از بررسی منتشر می‌شود.'),
   items,ab('افزودن طرح رزرو',()=>renderPlan(), 'primary'),editing);
  function paint(){
   items.replaceChildren();
   if(!selected.ratePlans?.length)items.append(inlineNotice('هنوز طرح اختصاصی ثبت نشده است.'));
   for(const plan of selected.ratePlans||[]){
    const card=an('article','','room-card'),intro=an('div');
    const diff=plan.priceAdjustment>0?'افزایش '+money(plan.priceAdjustment):plan.priceAdjustment<0?'کاهش '+money(-plan.priceAdjustment):'بدون تغییر نرخ';
    intro.append(an('h5',plan.title),an('p',[roomPlanMeals[plan.meal],roomPlanCancellation[plan.cancellation],diff+' در هر شب'].join(' · ')));
    card.append(intro,ab('ویرایش '+plan.title,()=>renderPlan(plan)));
    items.append(card);
   }
  }
  function renderPlan(plan){
   const f=an('form','','room-form'),grid=an('div','','room-grid'),title=an('h5',plan?'ویرایش '+plan.title:'طرح رزرو جدید');
   title.tabIndex=-1;
   const name=control('نام طرح رزرو',{value:plan?.title,required:true,length:80}),
    meal=control('وعدهٔ غذایی طرح',{options:Object.entries(roomPlanMeals),value:plan?.meal||'none'}),
    diff=control('تفاوت نرخ هر واحد در هر شب (تومان)',{type:'number',value:plan?.priceAdjustment??0,min:-1e9,max:1e9,required:true}),
    policy=control('شرایط لغو طرح',{options:Object.entries(roomPlanCancellation),value:plan?.cancellation||'inherit'}),
    description=control('توضیح برای مسافر',{type:'textarea',value:plan?.description,length:450});
   grid.append(name.wrap,meal.wrap,diff.wrap,policy.wrap,description.wrap);
   const custom=an('div','','room-grid room-plan-policy');
   const days=control('مهلت لغو پیش از ورود (روز)',{type:'number',value:plan?.days,min:0,max:90,required:true}),
    refund=control('درصد بازپرداخت تا مهلت',{type:'number',value:plan?.refund,min:0,max:100,required:true}),
    late=control('درصد بازپرداخت پس از مهلت',{type:'number',value:plan?.lateRefund,min:0,max:100,required:true});
   const sync=()=>{const show=policy.input.value==='custom';custom.hidden=!show;for(const c of [days,refund,late])c.input.disabled=!show;};
   policy.input.onchange=sync;sync();custom.append(days.wrap,refund.wrap,late.wrap);
   const buttons=an('div','','room-actions');
   buttons.append(submitButton('ذخیرهٔ طرح رزرو'),ab('انصراف',()=>editing.replaceChildren()));
   if(plan)buttons.append(ab('بایگانی طرح',()=>{
    if(!confirm('این طرح از پیش‌نویس خارج شود؟ رزروهای قبلی عوض نمی‌شوند.'))return;
    void save({archive:true});
   },'room-danger'));
   async function save(change){
    await run(async token=>{
     const data=await aapi(path(selected.id,'plan'),{revision:selected.revision,...(plan?{planId:plan.id}:{}),...change});
     if(token!==generation)return;
     selected=data.room;paint();editing.replaceChildren();say(change.archive?'طرح بایگانی شد.':'طرح در پیش‌نویس اتاق ذخیره شد.','success');
     await refreshList(token);
    });
   }
   f.onsubmit=event=>{
    event.preventDefault();
    void save({title:name.input.value,meal:meal.input.value,priceAdjustment:diff.input.value,cancellation:policy.input.value,
     description:description.input.value,days:days.input.value,refund:refund.input.value,lateRefund:late.input.value});
   };
   f.append(title,grid,inlineNotice('عدد مثبت به قیمت هر شب اضافه و عدد منفی از آن کم می‌شود.'),custom,buttons);
   editing.replaceChildren(f);title.focus();
  }
  paint();return box;
 }
 function calendarSection(){
  const box=an('section','','room-box'),form=an('form','','room-form'),grid=an('div','','room-grid');
  const date1=control('اولین شب',{type:'date',value:accommodationToday(),required:true,min:accommodationToday()});
  const date2=control('آخرین شب (شامل این شب)',{type:'date',value:accommodationAddDays(accommodationToday(),6),required:true,min:accommodationToday()});
  const fieldset=an('fieldset','','room-checks');fieldset.append(an('legend','روی این روزهای هفته اعمال شود'));
  const days=roomWeekdays.map(([value,name])=>{
   const l=an('label',name),i=an('input');i.type='checkbox';i.checked=true;i.value=value;l.prepend(i);fieldset.append(l);return i;
  });
  const changeFields=[
   ['price','نرخ هر شب (تومان)',1000,1e10],['units','تعداد قابل فروش',0,selected.units],['minNights','حداقل شب',1,90],
  ].map(([key,title,min,max])=>{
   const mode=control(title,{options:Object.entries(changeLabel),value:'keep'});
   const qty=control('مقدار '+title,{type:'number',min,max,required:true});qty.wrap.hidden=true;qty.input.disabled=true;
   mode.input.onchange=()=>{const show=mode.input.value==='set';qty.wrap.hidden=!show;qty.input.disabled=!show;};
   const group=an('div','','room-mode');group.append(mode.wrap,qty.wrap);
   return {key,mode:mode.input,qty:qty.input,group};
  });
  const sale=control('وضعیت فروش',{options:[['keep','بدون تغییر'],['open','باز'],['closed','بسته'],['reset','برگشت به پیش‌فرض']],value:'keep'});
  grid.append(date1.wrap,date2.wrap,...changeFields.map(f=>f.group),sale.wrap);
  const output=an('div','','room-calendar-result');
  form.append(grid,fieldset,submitButton('پیش‌نمایش تغییرات تقویم'));
  function input(){
   const start=date1.input.value,end=accommodationAddDays(date2.input.value,1);
   const dates=accommodationDates(start,end,90);
   const weekdays=days.filter(c=>c.checked).map(c=>Number(c.value));
   const patch={};
   for(const {key,mode,qty} of changeFields){
    if(mode.value==='set')patch[key]=Number(qty.value);
    else if(mode.value==='reset')patch[key]=null;
   }
   if(sale.input.value!=='keep')patch.closed=sale.input.value==='reset'?null:sale.input.value==='closed';
   return {start,end,dates,weekdays,patch};
  }
  async function show(token,readingOnly){
   const range=input(),chosen=range.dates.filter(date=>range.weekdays.includes(new Date(date+'T12:00:00Z').getUTCDay()));
   if(!chosen.length)throw Error('در این بازه روزی انتخاب نشده است.');
   const data=await aapi(path(selected.id,'calendar')+'?'+new URLSearchParams({start:range.start,end:range.end}));
   if(token!==generation)return;
   if(data.room.revision!==selected.revision)throw Error('اتاق تغییر کرده؛ برای خواندن آخرین نسخه دوباره از فهرست بازش کن.');
   const existing=new Map(data.overrides.map(r=>[r.date,r]));
   const used=new Map((data.used||[]).map(r=>[r.date,r]));
   const legacyHold=new Set(data.legacyHoldDates||[]);
   const changed=!readingOnly&&Object.keys(range.patch).length>0;
   const body=an('div','','room-night-list');
   for(const date of chosen){
    const was=existing.get(date)||{},after={...was,...(changed?range.patch:{})};
    const oldPrice=roomNightRate(selected,date,was),next=roomNightRate(selected,date,after);
    const rate=val=>val.price==null?'بدون نرخ':money(val.price)+' · '+sourceLabel[val.source];
    const row=an('div','','room-night-row');
    const summary=record=>faNumber(record.units??data.liveCapacity??selected.units)+' واحد · '+(record.closed?'فروش بسته':'فروش باز')+' · حداقل '+faNumber(record.minNights??selected.details.minNights)+' شب';
    row.append(an('strong',dateLabel(date)),an('span',changed&&Object.hasOwn(range.patch,'price')?'قبلی: '+rate(oldPrice)+'؛ جدید: '+rate(next):rate(next)),
     an('span',changed&&['units','closed','minNights'].some(k=>Object.hasOwn(range.patch,k))?'قبلی: '+summary(was)+'؛ جدید: '+summary(after):summary(after)));
    if(data.liveCapacity!=null){
     const count=used.get(date)||{accepted:0,held:0},free=after.closed||legacyHold.has(date)?0:Math.max(0,Math.min(after.units??data.liveCapacity,data.liveCapacity)-count.accepted-count.held);
     row.append(an('span','قطعی: '+faNumber(count.accepted)+' · در انتظار: '+faNumber(count.held)+' · آزاد: '+faNumber(free)));
     if(legacyHold.has(date))row.append(an('span','محفوظ برای رزرو قبلی مجموعه','room-chip'));
    }
    body.append(row);
   }
   output.replaceChildren(an('h5',changed?'مرور '+faNumber(chosen.length)+' شب قبل از ذخیره':'نرخ و موجودی '+faNumber(chosen.length)+' شب'),body);
   if(changed){
    const savedId=selected.id,revision=data.room.revision;
    output.append(ab('تأیید و ذخیرهٔ تغییرات',()=>run(async nextToken=>{
     const {start,end,weekdays,patch}=range;
     const result=await aapi(path(savedId,'calendar'),{start,end,weekdays,patch,revision});
     if(nextToken!==generation)return;
     selected=result.room;
     say(faNumber(result.changed)+' شب در تقویم پیش‌نویس ذخیره شد.','success');
     await show(nextToken,true);
    }),'primary'));
   }
  }
  form.onsubmit=event=>{event.preventDefault();void run(token=>show(token,false));};
  form.addEventListener('change',()=>output.replaceChildren());
  box.append(an('h4','تقویم نرخ و موجودی اتاق'),an('p','یک شب یا تا ۹۰ شب را انتخاب کن. بدون انتخاب تغییر، نرخ مؤثر بازه نمایش داده می‌شود.'),
   form,output);
  return box;
 }
 return {reset:()=>close(false),open};
}
