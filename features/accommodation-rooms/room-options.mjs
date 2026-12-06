import {an,ab,faNumber,money,cancellationText} from '../../accommodation-ui.mjs';
import {roomKinds,roomMealLabel,roomPlanCancellation} from '../../accommodation-room-model.mjs';

export const roomStatus = {legacy:'فروش فعلی اقامتگاه',active:'رزرو اتاق فعال',paused:'فروش اتاق متوقف',draft:'پیش‌نویس',
 pending:'منتظر بررسی تیم همسفر',approved:'تأییدشده',rejected:'نیازمند اصلاح'};

export function quotedRoomNightlyRange(option){
 const quotes=option.plans?.length?option.plans.map(offer=>offer.quote):[option.quote];
 const rates=quotes.flatMap(q=>q?.nights.map(n=>n.unitPrice)??[]).filter(n=>Number.isSafeInteger(n)&&n>0);
 return rates.length?{min:Math.min(...rates),max:Math.max(...rates)}:null;
}
function displayNightlyRange(range){
 return range.min===range.max?money(range.min):faNumber(range.min)+' تا '+money(range.max);
}

function comparisonHeader(labels,kind){
 const header=an('div','','room-comparison-head '+kind);
 header.setAttribute('aria-hidden','true');
 for(const label of labels)header.append(an('span',label));
 return header;
}
function compactRoomDialog(room,media,info,price){
 const photos=room.photos||[],dialog=an('dialog','','room-sale-photos room-compact-dialog');
 const heading=an('h3',room.title);
 heading.id='room-details-'+room.id;
 dialog.setAttribute('aria-labelledby',heading.id);
 const top=an('div','','room-compact-dialog-top');
 const close=ab('×',()=>dialog.close(),'room-compact-close');
 close.setAttribute('aria-label','بستن جزئیات اتاق');
 top.append(an('span','معرفی اتاق'),close);
 const body=an('div','','room-compact-dialog-body'),paper=an('div','','room-compact-dialog-info');
 paper.append(heading);
 if(price)paper.append(price.cloneNode(true));
 if(info.childElementCount)paper.append(info);
 dialog.append(top,body);
 let show,opener;
 if(photos.length){
  const gallery=an('figure','','room-compact-gallery'),stage=an('div','','room-compact-stage');
  const cover=an('img'),caption=an('figcaption'),fallback=an('p','این عکس بارگیری نشد.');
  fallback.hidden=true;
  cover.addEventListener('error',()=>{cover.hidden=true;fallback.hidden=false;});
  stage.append(cover,fallback);gallery.append(stage,caption);
  const controls=an('div','','room-compact-gallery-controls');
  const thumbs=an('div','','room-compact-thumbs');thumbs.setAttribute('role','group');thumbs.setAttribute('aria-label','عکس‌های اتاق');
  let index=0;
  const buttons=photos.map((photo,n)=>{
   const image=an('img');image.src=photo.url;image.alt='';image.loading='lazy';
   const thumb=ab('',()=>show(n));thumb.append(image);
   thumb.setAttribute('aria-label','نمایش عکس '+faNumber(n+1)+(photo.caption?'، '+photo.caption:''));
   thumbs.append(thumb);return thumb;
  });
  show=n=>{
   index=(n+photos.length)%photos.length;const photo=photos[index];
   cover.hidden=false;fallback.hidden=true;cover.src=photo.url;cover.alt=photo.caption||'عکس '+room.title;
   caption.textContent=faNumber(index+1)+' از '+faNumber(photos.length)+(photo.caption?' · '+photo.caption:'');
   buttons.forEach((b,i)=>b.setAttribute('aria-current',i===index?'true':'false'));
  };
  if(photos.length>1){
   controls.append(ab('عکس قبلی',()=>show(index-1)),ab('عکس بعدی',()=>show(index+1)));
   gallery.append(controls,thumbs);
   dialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(index+(e.key==='ArrowLeft'?1:-1));}});
  }
  body.append(gallery);
 }
 body.append(paper);
 if(!photos.length)body.classList.add('room-compact-no-gallery');
 dialog.addEventListener('close',()=>opener?.focus());
 const open=event=>{opener=event.currentTarget;show?.(0);dialog.showModal();close.focus();};
 if(photos.length){
  const photoLink=ab(faNumber(photos.length)+' عکس',open,'room-compact-photo-button');
  photoLink.setAttribute('aria-label','عکس‌ها و جزئیات '+room.title);media.append(photoLink);
 }
 const detailLink=ab('جزئیات اتاق',open,'room-compact-details-button');
 detailLink.setAttribute('aria-label','جزئیات: '+room.title);
 media.append(dialog);
 return detailLink;
}

export function roomRateChoices(option,{onSelect,preview=false,compact=true,confirmPlan=false}={}){
 const room=option.room;
 const plans=option.plans?.length?option.plans:[{quote:option.quote,ratePlan:option.quote.ratePlan||{title:'نرخ استاندارد'},key:option.key,remaining:option.remaining,available:true}];
 const optionsList=an('section','','room-rate-choices');
 optionsList.append(an('h4',plans.length>1?'مقایسهٔ طرح‌های همین اتاق':'طرح رزرو'));
 const planCards=compact?an('div','',confirmPlan?'room-rate-table':'room-compact-rate-grid'):optionsList;
 if(confirmPlan)planCards.append(comparisonHeader(['طرح رزرو','مبلغ اقامت','شرایط طرح','انتخاب'],'room-quote-head'));
 for(const offer of plans){
  const plan=offer.ratePlan, choice=an('div','','room-rate-option');
  const summary=an('div','','room-rate-summary');summary.append(an('strong',plan.title));
  if(plan.meal)summary.append(an('span',roomMealLabel(plan.meal),'room-sale-chip'));
  const planInfo=an('div','','room-rate-column room-rate-name');planInfo.append(summary);
  if(plan.description)planInfo.append(an('p',plan.description,'room-sale-text'));
  if(confirmPlan){choice.classList.add('room-rate-row');choice.append(planInfo);}
  else choice.append(...planInfo.children);
  if(!offer.quote){
   choice.append(an('p',offer.message||'در تاریخ انتخابی قابل رزرو نیست.','room-sale-unavailable room-rate-failed'));
   planCards.append(choice);continue;
  }
  const q=offer.quote;
  const price=an('div','','room-rate-column room-rate-price'),policy=an('div','','room-rate-column room-rate-policy');
  price.append(an('strong',money(q.total)+' برای کل بازه','room-sale-total'),
   an('span',faNumber(q.room.quantity)+' واحد · '+faNumber(q.nights.length)+' شب'));
  if(Number.isFinite(offer.remaining))policy.append(an('p',faNumber(offer.remaining)+' واحد قابل رزرو در همهٔ شب‌ها'));
  policy.append(an('p',plan.cancellation==='nonrefundable'?'غیرقابل‌استرداد':cancellationText(q.rules),'room-sale-policy'));
  const rates=an('details');rates.append(an('summary','ریز نرخ هر شب'));
  for(const night of q.nights)rates.append(an('p',new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(night.date+'T12:00:00Z'))+
   ': '+money(night.price)+(q.room.quantity>1?' ('+money(night.unitPrice)+' برای هر واحد)':'')));
  if(confirmPlan){price.append(rates);choice.append(price,policy);}
  else choice.append(...price.children,...policy.children,rates);
  if(onSelect&&!preview){
   const label=confirmPlan?(plans.length>1?'انتخاب این طرح':'ادامه با این قیمت'):(plans.length>1?'انتخاب این طرح':'انتخاب '+room.title);
   const b=ab(label,event=>onSelect({...offer,room},event.currentTarget),'primary');
   b.setAttribute('aria-pressed','false');
   b.dataset.roomSelect='';
   if(plans.length>1)b.setAttribute('aria-label','انتخاب '+plan.title+' برای '+room.title);
   if(confirmPlan){const action=an('div','','room-rate-column room-rate-action');action.append(b);choice.append(action);}
   else choice.append(b);
  }
  planCards.append(choice);
 }
 if(compact)optionsList.append(planCards);
 if(plans.length>1)optionsList.append(an('p','همهٔ طرح‌ها از موجودی مشترک همین اتاق استفاده می‌کنند.','room-sale-policy'));
 return optionsList;
}

export function roomOptionCards(container, options, {onSelect,preview=false,compact=false,onChooseRoom,chosenRoomId}={}){
 container.replaceChildren();container.classList.add('room-sale-grid');
 container.classList.toggle('room-sale-compact-grid',compact);
 const compare=compact&&!!onChooseRoom;
 container.classList.toggle('room-availability-table',compare);
 if(compare&&options.length)container.append(comparisonHeader(['نوع اتاق','ظرفیت','نرخ شبانه','انتخاب'],'room-availability-head'));
 for(const option of options){
  const room=option.room, d=room.details||{}, card=an('article','','room-sale-card');
  if(compact)card.classList.add('room-sale-compact');
  if(compare)card.classList.add('room-availability-row');
  const media=an('div','','room-sale-media');
  if(room.photos?.length){
   const image=an('img');image.src=room.photos[0].url;image.loading='lazy';image.alt=room.photos[0].caption||'عکس '+room.title;
   image.onerror=()=>{image.replaceWith(an('p','عکس بارگیری نشد.','room-sale-no-photo'));};
   media.append(image);
   if(!compact){
   const dialog=an('dialog','','room-sale-photos');dialog.setAttribute('aria-label','گالری '+room.title);
   const cover=an('img'),description=an('p'),controls=an('div','','room-sale-actions');
   let index=0,from;
   function show(i){
    index=(i+room.photos.length)%room.photos.length;const photo=room.photos[index];
    cover.src=photo.url;cover.alt=photo.caption||room.title;
    description.textContent=faNumber(index+1)+' از '+faNumber(room.photos.length)+(photo.caption?' · '+photo.caption:'');
   }
   const close=ab('بستن عکس‌ها',()=>dialog.close());
   controls.append(close);
   if(room.photos.length>1)controls.append(ab('عکس قبلی',()=>show(index-1)),ab('عکس بعدی',()=>show(index+1)));
   dialog.append(controls,cover,description);
   dialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(index+(e.key==='ArrowLeft'?1:-1));}});
   dialog.addEventListener('close',()=>from?.focus());
   const gallery=ab((compact?'':'گالری ')+faNumber(room.photos.length)+' عکس',event=>{
    from=event.currentTarget;show(0);dialog.showModal();close.focus();
   });
   gallery.setAttribute('aria-label','باز کردن عکس‌های '+room.title);
   media.append(gallery,dialog);
   }
  }else media.append(an('p','بدون عکس اختصاصی','room-sale-no-photo'));
  const details=an('div','','room-sale-copy');
  details.append(an('span',roomKinds[room.kind]||'واحد اقامتی','room-sale-chip'),an('h3',room.title));
  const all=an('div','','room-sale-copy-more');let previewPrice,choose,quickFacts;
  if(d.description){if(compact)all.append(an('h4','توضیحات اتاق'));all.append(an('p',d.description,'room-sale-text'));}
  if(d.specialFeatures)all.append(an('strong','امکانات ویژهٔ اتاق'),an('p',d.specialFeatures,'room-sale-text'));
  const facts=[d.maxGuests?'تا '+faNumber(d.maxGuests)+' نفر برای هر واحد':'',d.beds,d.bathroom,d.area?faNumber(d.area)+' مترمربع':'',d.view].filter(Boolean);
  if(compact){
   const quick=[d.maxGuests?'تا '+faNumber(d.maxGuests)+' نفر':'',d.area?faNumber(d.area)+' مترمربع':''].filter(Boolean);
   quickFacts=an('div','','room-availability-capacity');
   if(quick.length)quickFacts.append(...quick.map(text=>an('p',text,'room-compact-facts')));
   if(!compare)details.append(quickFacts);
   if(d.beds)details.append(an('p','تخت: '+d.beds,'room-compact-facts room-compact-beds'));
   const checked=!!option.plans?.length||!!option.quote||option.available===false;
   const range=checked?quotedRoomNightlyRange(option):room.nightlyPriceRange;
   const onlyBase=!range&&!checked&&preview&&room.basePrice;
   if(range){
    const price=an('div','','room-compact-price');
    price.append(an('strong',displayNightlyRange(range)),an('span',checked?'هر شب، برای یک واحد در تاریخ انتخابی':'هر شب، برای یک واحد · برآورد '+faNumber(range.days)+' روز آینده'));
    if(!compare)details.append(price);
    previewPrice=price;
   }else if(onlyBase){
    const price=an('div','','room-compact-price');price.append(an('strong',money(room.basePrice)),an('span','نرخ پایهٔ هر شب برای یک واحد'));details.append(price);previewPrice=price;
   }else if(!checked){
    const unknown=an('p','قیمت پس از انتخاب تاریخ','room-sale-policy room-compact-price');
    if(!compare)details.append(unknown);
    previewPrice=unknown;
   }
  }
  if(facts.length)all.append(an('p',facts.join(' · ')));
  if(d.maxAdults||d.maxChildren!=null)all.append(an('p',[d.maxAdults?'تا '+faNumber(d.maxAdults)+' بزرگسال':'',d.maxChildren!=null?'تا '+faNumber(d.maxChildren)+' کودک':''].filter(Boolean).join(' · ')));
  if(d.amenities?.length){if(compact)all.append(an('h4','امکانات اتاق'));const list=an('ul','','room-sale-tags');d.amenities.forEach(x=>list.append(an('li',x,'room-sale-chip')));all.append(list);}
  if(compact)details.append(compactRoomDialog(room,media,all,previewPrice));
  else details.append(...all.children);
  if(option.plans?.length||option.quote){
   const optionsList=roomRateChoices(option,{onSelect,preview,compact});
   if(compact){card.append(media,details,optionsList);container.append(card);continue;}
   details.append(optionsList);
  }else if(option.available===false){
   details.append(an('p',option.message||'در تاریخ انتخابی قابل رزرو نیست.','room-sale-unavailable'));
  }else if(compact){
   if(onChooseRoom){
    const selected=room.id===chosenRoomId;
    card.classList.toggle('is-chosen',selected);
    choose=ab(selected?'اتاق انتخاب شد':'انتخاب اتاق',()=>onChooseRoom(room),'primary room-compact-pick');
    choose.setAttribute('aria-label',(selected?'اتاق انتخاب شد: ':'انتخاب اتاق: ')+room.title);
    choose.setAttribute('aria-pressed',String(selected));
   }
  }else{
   if(room.basePrice)details.append(an('strong','نرخ پایه هر شب: '+money(room.basePrice)));
   if(room.ratePlans?.length>1||room.ratePlans?.[0]?.id!=='standard'&&room.ratePlans?.length){
    const list=an('ul','','room-sale-tags');
    for(const plan of room.ratePlans)list.append(an('li',plan.title+' · '+roomMealLabel(plan.meal)+' · '+roomPlanCancellation[plan.cancellation],'room-sale-chip'));
    details.append(list);
   }
  }
  if(preview&&'missing' in room)details.append(an('p',room.missing.length?'نیازمند تکمیل: '+room.missing.join('، '):'فیلدهای اصلی تکمیل شده‌اند.','room-sale-policy'));
  if(compare){
   const info=an('div','','room-availability-ident');info.append(media,details);
   const action=an('div','','room-availability-action');if(choose)action.append(choose);
   card.append(info,quickFacts,previewPrice||an('p','قیمت با تاریخ مشخص می‌شود.'),action);
  }else card.append(media,details);
  container.append(card);
 }
 if(!options.length)container.append(an('p',preview?'هنوز اتاقی برای پیش‌نمایش ثبت نشده است.':'هنوز گزینه‌ای برای نمایش نیست.','room-sale-empty'));
}
