import {an,ab,aapi,faNumber,cancellationText,dateLabel} from '../../accommodation-ui.mjs';
import {accommodationToday,accommodationAddDays} from '../../accommodation-model.mjs';
import {roomOptionCards,roomStatus} from './room-options.mjs';
import {previewHeading,previewEditLink,previewNav,previewSummary,previewFacts} from '../partners/stay-preview-ui.mjs';

function message(text,error=false){
 const el=an('p',text,error?'room-sale-error':'room-sale-message');el.setAttribute('role',error?'alert':'status');return el;
}
function input(label,name,type,value,min,max){
 const wrap=an('label',label),control=an('input');control.name=name;control.type=type;control.value=value;control.required=true;
 if(min!==undefined)control.min=min;if(max!==undefined)control.max=max;
 wrap.append(control);return [wrap,control];
}
function submit(label){const b=an('button',label,'primary');b.type='submit';return b;}
function visualGallery(name,photos=[]){
 const box=an('div','','room-property-photos');
 if(!photos.length){box.append(message('گالری عمومی اقامتگاه هنوز عکس ندارد.'));return box;}
 const grid=an('div','','room-property-mosaic'),dialog=an('dialog','','room-sale-photos');
 dialog.setAttribute('aria-label','گالری اقامتگاه '+name);
 const large=an('img'),caption=an('p'),controls=an('div','','room-sale-actions');
 let index=0,from;
 const close=ab('بستن گالری',()=>dialog.close());
 function draw(i){
  index=(i+photos.length)%photos.length;const pic=photos[index];
  large.src=pic.url;large.alt=pic.caption||name;
  caption.textContent=faNumber(index+1)+' از '+faNumber(photos.length)+(pic.caption?' · '+pic.caption:'');
 }
 controls.append(close);
 if(photos.length>1)controls.append(ab('عکس قبلی',()=>draw(index-1)),ab('عکس بعدی',()=>draw(index+1)));
 dialog.append(controls,large,caption);
 dialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();draw(index+(e.key==='ArrowLeft'?1:-1));}});
 dialog.addEventListener('close',()=>from?.focus());
 photos.slice(0,5).forEach((photo,i)=>{
  const tile=ab('',()=>{
   from=tile;draw(i);dialog.showModal();close.focus();
  });
  tile.setAttribute('aria-label','عکس '+faNumber(i+1)+' اقامتگاه');
  const picture=an('img');picture.src=photo.url;picture.alt=photo.caption||name;picture.loading='lazy';
  tile.append(picture);grid.append(tile);
 });
 grid.dataset.tiles=String(Math.min(5,photos.length));
 box.append(grid,ab('دیدن همهٔ '+faNumber(photos.length)+' عکس',event=>{
  from=event.currentTarget;draw(0);dialog.showModal();close.focus();
 }),dialog);
 return box;
}
function propertyPreview(context){
 const property=context.property;
 const box=an('section','','room-sale-section room-property-preview');
 box.append(an('h4','نمای کلی اقامتگاه'),an('h3',context.name));
 if(!property)return box;
 box.append(an('p',[property.type,[property.province,property.city].filter((value,i,all)=>value&&all.indexOf(value)===i).join('، '),
  property.hostName?'میزبان: '+property.hostName:''].filter(Boolean).join(' · ')));
 box.append(visualGallery(context.name,property.photos));
 if(property.description)box.append(an('p',property.description,'room-sale-text'));
 if(property.amenities?.length){
  const tags=an('ul','','room-sale-tags');
  property.amenities.forEach(value=>tags.append(an('li',value,'room-sale-chip')));
  box.append(an('h5','امکانات عمومی مجموعه'),tags);
 }
 const rules=property.rules;
 if(rules){
  const general=an('details','','room-property-rules');
  general.append(an('summary','قوانین عمومی و ساعت ورود و خروج'),
   an('p','ورود: '+rules.checkIn+' تا '+rules.checkInUntil+' · خروج: '+rules.checkOut),
   an('p','حداقل '+faNumber(rules.minNights)+' شب · حداکثر '+faNumber(rules.maxNights)+' شب · '+(rules.bookingMode==='instant'?'تأیید خودکار':'با تأیید میزبان')),
   an('p','وضعیت نقشه: '+(property.approximateAddress?'موقعیت تقریبی برای مسافر':'موقعیت دقیق برای مسافر')),
   an('p',cancellationText(rules)+' اگر طرح اتاق شرایط اختصاصی داشته باشد، شرایط همان طرح ملاک است.'));
  if(rules.childPolicy)general.append(an('p','شرایط کودکان: '+rules.childPolicy));
  box.append(general);
 }
 return box;
}
export async function renderRoomWorkspace(host,id,{owns=false,reviewOnly=false,onDecision}={}){
 const root=an('div','',reviewOnly?'room-sale-panel':'room-sale-panel partner-stay-preview'),header=an('div','','room-sale-heading partner-preview-header');
 const title=reviewOnly?an('h3','بازبینی انتشار اتاق‌ها'):previewHeading('h3','پیش‌نمایش اقامتگاه','home');
 const feedback=an('div','','partner-preview-feedback'),body=an('div','','room-sale-panel partner-preview-body');
 header.append(title);if(!reviewOnly)header.append(previewEditLink(id,owns));
 root.append(header,feedback,body);host.append(root);
 const path='/'+id+'/room-sales/';
 let context;
 function set(text,error=false){feedback.replaceChildren(message(text,error));}
 function human(value){return roomStatus[value]||value||'ثبت نشده';}
 async function refresh(){
  context=await aapi(path+'preview?connection=1');
  const state=an('section','','room-sale-section');
  const published=context.listingStatus==='published',active=context.sale==='active'&&published;
  if(reviewOnly)state.append(an('h4',context.name),an('p','وضعیت فروش: '+human(context.sale)+' · اقامتگاه: '+(published?'منتشرشده':human(context.listingStatus))));
  if(context.review){
   const review=an(reviewOnly?'div':'details','','partner-preview-review');
   review.append(an(reviewOnly?'p':'summary','وضعیت بررسی اتاق‌ها: '+human(context.review.state)+(!context.review.current?' · تغییر کرده':'')));
   if(context.review.reason)review.append(an('p','دلیل: '+context.review.reason));
   state.append(review);
  }
  const controls=an('div','','room-sale-actions');
  if(context.canSubmit&&!reviewOnly){
   const send=ab('ارسال اتاق‌ها برای بررسی',async()=>{
    send.disabled=true;
    try{await aapi(path+'submit',{});await refresh();set('پروندهٔ اتاق‌ها به صف بررسی تیم همسفر رفت.');}
    catch(e){set(e.message,true);}
    finally{send.disabled=false;}
   },'primary');
   send.disabled=!!context.connection?.blockers?.length||(context.review?.current&&['pending','approved'].includes(context.review.state)&&context.sale!=='paused');
   controls.append(send);
   if(context.listingStatus!=='published')state.append(an('p','برای ارسال اتاق‌ها، اول خود اقامتگاه را منتشر کن.'));
  }
  const live=an('a',active?'دیدن صفحهٔ واقعی رزرو مسافر':'دیدن صفحهٔ عمومی اقامتگاه','partner-link');
  live.href='./accommodation.html?id='+encodeURIComponent(id)+(active?'#stay-room-choices':'');
  if(active&&reviewOnly)controls.append(live);
  if(controls.childElementCount)state.append(controls);
  const readiness=an('section','','room-sale-section partner-preview-readiness');
  readiness.append(reviewOnly?an('h4','آمادگی فروش'):previewHeading('h4','آمادگی انتشار و فروش','shield'));
  if(!context.rooms.length)readiness.append(message('آماده‌سازی از فرم ثبت اقامتگاه شروع می‌شود. هنوز اتاقی تعریف نشده است.'));
  if(context.rooms.length){
   const ready=context.rooms.filter(r=>!r.missing.length).length, stats=an('div','','room-sale-fields');
   for(const [caption,count] of [['انواع اتاق',context.rooms.length],['فیلدهای اصلی کامل',ready],['در رزرو مسافر',context.connection?.liveIds?.length||0]]){
    const block=an('div','','room-preview-stat');block.append(an('strong',faNumber(count)),an('span',caption));stats.append(block);
   }
   readiness.append(stats);
   if(context.connection?.blockers?.length){
    const problems=an('ul');for(const issue of context.connection.blockers)problems.append(an('li',issue));
    readiness.append(an('h5','قبل از اتصال اصلاح کن'),problems);
   }else readiness.append(message('اطلاعات لازم و بازهٔ قابل فروش بررسی شده‌اند.'));
   if(context.connection?.legacyHoldDates?.length)readiness.append(an('p','شب‌های محفوظ برای رزروهای قبلی: '+context.connection.legacyHoldDates.map(dateLabel).join('، ')));
  }
  const customer=an('section','','room-sale-section partner-preview-rooms');
  const roomsHeader=an('div','','room-sale-heading');
  roomsHeader.append(reviewOnly?an('h4','نمای مسافر'):previewHeading('h4','اتاق‌ها، قیمت و ظرفیت','bed'));
  if(!reviewOnly)roomsHeader.append(previewEditLink(id,owns,true));
  customer.append(roomsHeader,message('آزمایش قیمت و ظرفیت، فقط برای پیش‌نمایش است. رزروی ثبت نمی‌کند و موجودی را تغییر نمی‌دهد.'));
  const filters=an('form','','room-sale-form'),grid=an('div','','room-sale-fields');
  const fields=[
   input('تاریخ ورود','arrival','date',accommodationAddDays(accommodationToday(),1),accommodationToday()),
   input('تاریخ خروج','departure','date',accommodationAddDays(accommodationToday(),2),accommodationToday()),
   input('کل مهمانان','guests','number',2,1,100),
   input('تعداد واحد هم‌نوع','quantity','number',1,1,10),
  ];
  fields.forEach(([label])=>grid.append(label));
  const childLabel=an('label','سن کودکان (اختیاری)'),child=an('input');child.name='childrenAges';child.placeholder='مثلاً ۳، ۸';childLabel.append(child);
  grid.append(childLabel);
  const check=submit('نمایش قیمت برای این تاریخ‌ها'),quoteInfo=an('div'),gallery=an('div');
  const viewLabel=an('label','نسخهٔ نمایش اتاق‌ها'),view=an('select');view.name='view';
  if(active&&!reviewOnly)view.add(new Option('نسخهٔ فعال؛ همان چیزی که مسافر می‌بیند','published'));
  view.add(new Option('نسخهٔ در حال ویرایش یا بررسی','editing'));viewLabel.append(view);
  grid.prepend(viewLabel);filters.append(grid,check);
  const defaults=()=>(view.value==='published'?context.publishedRooms:context.rooms).map(room=>({room}));
  let quoteSeq=0;
  const showOptions=items=>roomOptionCards(gallery,items,{preview:true,compact:!reviewOnly});
  showOptions(defaults());
  filters.onsubmit=async event=>{
   event.preventDefault();const seq=++quoteSeq;check.disabled=true;quoteInfo.replaceChildren();
   try{
    const b=Object.fromEntries(new FormData(filters));
    b.childrenAges=b.childrenAges.trim().split(/[,،\s]+/).filter(Boolean).map(x=>Number(x.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))));
    const result=await aapi(path+'preview',b);
    if(seq===quoteSeq){
     showOptions(result.options);
     if(!reviewOnly){
      const available=result.options.filter(option=>option.available&&option.quote).length;
      quoteInfo.append(message(available?faNumber(available)+' نوع اتاق در این بازه قابل رزرو است.':'برای این تاریخ‌ها و تعداد مهمان، اتاقی قابل رزرو نیست.'));
     }
    }
   }catch(e){if(seq===quoteSeq){quoteInfo.append(message(e.message,true));showOptions(defaults());}}
   finally{if(seq===quoteSeq)check.disabled=false;}
  };
  filters.addEventListener('change',()=>{quoteSeq++;check.disabled=false;quoteInfo.replaceChildren();showOptions(defaults());});
  if(context.rooms.length||context.publishedRooms?.length)customer.append(filters);
  customer.append(quoteInfo,gallery);
  if(reviewOnly)body.replaceChildren(state,propertyPreview(context),readiness,customer);
  else{
   const overview=previewSummary(context,active),facts=previewFacts(context.property,{id,published,active});
   if(published)overview.querySelector('.partner-preview-cover').append(live);
   overview.append(visualGallery(context.name,context.property?.photos||[]));
   if(state.childElementCount)readiness.append(state);
   body.replaceChildren(previewNav([['تصاویر','home',overview],['معرفی و امکانات','sparkle',facts],['اتاق و قیمت','bed',customer],['آمادگی فروش','shield',readiness]]),
    overview,facts,customer,readiness);
  }
  if(!reviewOnly||!context.canReview)return;
  const decision=an('section','','room-sale-section');decision.append(an('h4','تصمیم بازبین'));
  const ready=context.review?.state==='pending'&&context.review.current;
  if(!ready)decision.append(message('نسخهٔ فعلی برای بررسی ثبت نشده است.'));
  if(ready || context.sale==='active'){
   const f=an('form','','room-sale-form'),label=an('label','دلیل تصمیم'),why=an('textarea');why.required=true;why.maxLength=500;why.rows=3;label.append(why);
   const actions=an('div','','room-sale-actions');
   const choices=[...(ready?[['approved','تأیید و فعال‌سازی رزرو اتاق'],['rejected','رد انتشار اتاق‌ها']]:[]),...(context.sale==='active'?[['pause','توقف فروش تازه']]:[])];
   choices.forEach(([key,caption])=>{const b=submit(caption);b.value=key;actions.append(b);});
   f.append(label,message('فعال‌سازی فقط این اقامتگاه را به فروش اتاق منتقل می‌کند. رزروهای قبلی محفوظ‌اند.'),actions);
   f.onsubmit=async event=>{
    event.preventDefault();
    const button=event.submitter,choice=button?.value;if(!choice||!why.value.trim())return;
    if(choice!=='rejected'&&!confirm(choice==='pause'?'فروش تازهٔ اتاق‌های این اقامتگاه متوقف شود؟':'رزرو بر اساس اتاق برای این اقامتگاه فعال شود؟'))return;
    for(const b of actions.children)b.disabled=true;
    try{
     await aapi(path+(choice==='pause'?'pause':'review'),{decision:choice,draftKey:context.draftKey,reason:why.value});
     set(choice==='approved'?'فروش جداگانهٔ اتاق‌ها فعال شد.':choice==='pause'?'فروش تازه متوقف شد.':'تصمیم رد ثبت شد.');
     await refresh();if(onDecision)await onDecision();
    }catch(error){set(error.message,true);}
    finally{for(const b of actions.children)b.disabled=false;}
   };
   decision.append(f);
  }
  body.append(decision);
 }
 try{await refresh();}catch(e){set(e.message,true);}
}
const humanReview=(item)=>item.review_state==='pending'?roomStatus.pending:(roomStatus[item.sale_state]||'بررسی‌شده');
export async function renderRoomReviewQueue(host){
 const wrapper=an('section','','room-sale-panel room-sale-section'),header=an('div','','room-sale-heading'),listing=an('div'),detail=an('div'),note=an('div');
 header.append(an('h3','درخواست‌های انتشار اتاق‌ها'));
 const refresh=async()=>{
  try{
   const data=await aapi('/room-review');listing.replaceChildren();
   if(!data.items.length)listing.append(message('درخواستی برای انتشار اتاق در صف نیست.'));
   for(const item of data.items){
    const row=an('div','','room-sale-heading');
    row.append(an('strong',item.title+' · '+item.city),an('span',humanReview(item)),ab('بررسی اتاق‌های '+item.title,async()=>{
     detail.replaceChildren();await renderRoomWorkspace(detail,item.id,{reviewOnly:true,onDecision:refresh});
     detail.scrollIntoView({block:'start'});
    }));
    listing.append(row);
   }
  }catch(e){listing.replaceChildren(message(e.message,true));}
 };
 header.append(ab('تازه‌سازی صف اتاق‌ها',refresh));
 wrapper.append(header,note,listing,detail);host.append(wrapper);await refresh();
}
