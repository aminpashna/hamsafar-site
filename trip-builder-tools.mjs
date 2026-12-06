import {fetchPlannerStayRoster,mappedStayURL,rankMappedStays} from './planner-stays.mjs';
import {dailyRoutePanel} from './daily-route.mjs';
import {openItineraryEditor,editDayButton} from './itinerary-editor.mjs';
import {manualSession,manualDates} from './manual-model.mjs';
import {builderKinds,newBuilderStop,stopCity,builderVenueChoices,bookBuilderChoices,replaceBuilderPlace,applyBuilderSuggestion,builderScheduleIssues,localBuilderIdeas} from './trip-builder-core.mjs';
import {openGooglePlaces} from './google-places.mjs';
import {googleSearchFallback} from './google-maps-client.mjs';
import {venueById,venueURL} from './venue-catalog.mjs';
import {readVenueReservations,venueReservationStorageKey} from './venue-reservations.mjs';
import {venueMoney} from './venue-ui.mjs';
const nf=new Intl.NumberFormat('fa-IR');
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const button=(text,action)=>{const b=node('button',text);b.type='button';b.addEventListener('click',action);return b;};
function dialog(title){
 const last=document.activeElement,box=node('dialog','','builder-dialog'),header=node('header'),body=node('div','','builder-dialog-body'),status=node('p','','builder-feedback');status.setAttribute('role','status');
 const close=button('×',()=>box.close());close.className='builder-dialog-close';close.setAttribute('aria-label','بستن '+title);header.append(node('h2',title),close);box.append(header,body,status);box.setAttribute('aria-label',title);document.body.append(box);box.addEventListener('close',()=>{box.remove();if(last?.isConnected)last.focus({preventScroll:true});},{once:true});box.showModal();close.focus();return {box,body,status};
}
const category=stop=>stop.kind==='stay'?'lodging':stop.kind==='meal'?'restaurant':'sights';
function chooseGoogle(args,stop){
 const {draft,date,saveDraft,render,stops}=args;
 openGooglePlaces({city:stop.placeCity||stopCity(draft,date),category:category(stop),query:stop.googlePlaceId?'':stop.place||'',scope:'city',onChoose:reference=>{
  if(!stops.includes(stop))throw Error('این مرحله دیگر در برنامه نیست.');
  const updated=replaceBuilderPlace(stop,reference);for(const key of Object.keys(stop))delete stop[key];Object.assign(stop,updated);saveDraft();render();
 }});
}
function reserveDialog(args,index){
 const {draft,date,stops,saveDraft,render}=args,selection=index===undefined?stops.map((stop,index)=>({stop,index})).filter(({stop})=>['meal','stay'].includes(stop.kind)):[{stop:stops[index],index}];
 const {box,body,status}=dialog(index===undefined?'انتخاب و رزرو این روز':'انتخاب و رزرو این بخش');
 body.append(node('p','رزرو آزمایشی است؛ پرداخت یا درخواست واقعی برای میزبان ارسال نمی‌شود. گزینه‌ها را بررسی کن و فقط بخش‌هایی را که می‌خواهی تأیید کن.','venue-demo-note'));
 if(index===undefined){
  const missingMeal=!stops.some(s=>s.kind==='meal'),missingStay=date!==Object.keys(draft.days).filter(d=>d>=draft.details.start&&d<=draft.details.end).sort().at(-1)&&!stops.some(s=>s.kind==='stay');
  if(missingMeal||missingStay){
   body.append(button('افزودن بخش خالی '+[missingMeal?'غذا':'',missingStay?'اقامت':''].filter(Boolean).join(' و '),()=>{
    if(missingMeal)stops.push({...newBuilderStop(draft,date,'meal'),time:'13:00'});
    if(missingStay)stops.push({...newBuilderStop(draft,date,'stay'),time:'21:00'});
    saveDraft();render();box.close();reserveDialog(args);
   }));
   body.append(node('small','این دکمه فقط بخش خالی اضافه می‌کند؛ ساعت، مکان و رزرو را بعد از بررسی خودت تأیید می‌کنی.'));
  }
 }
 if(!selection.length){body.append(node('p','برای رزرو این روز، ابتدا مرحله‌ای از نوع وعدهٔ غذا یا اقامت اضافه کن.'));return;}
 const controls=[];
 for(const {stop,index:at} of selection){
  const fieldset=node('fieldset','','builder-booking-choice'),legend=node('legend',(stop.kind==='stay'?'اقامت':'غذا')+' · '+(stop.place||stopCity(draft,date)));fieldset.append(legend);
  const choices=builderVenueChoices(draft,date,stop);
  if(!choices.length){
   if(stop.kind==='stay'){
    const city=stop.placeCity||stopCity(draft,date), mapped=node('div','','builder-step-suggestions');
    mapped.append(node('p','در حال بررسی نقشهٔ اقامتگاه‌های همسفر…'));fieldset.append(mapped);
    void fetchPlannerStayRoster().then(rows=>{
     if(!mapped.isConnected)return;
     const ranked=rankMappedStays(rows,city,draft.details.lodging);
     mapped.replaceChildren(node('p',ranked.length?'اولویت از نقشهٔ همسفر؛ برای قیمت و رزرو با خود اقامتگاه هماهنگ کن.':'از نقشهٔ همسفر گزینهٔ مناسب پیدا نشد؛ پیشنهادهای گوگل را ببین.'));
     for(const stay of ranked){const profile=node('a',stay.name+(stay.approximate?' (پین تقریبی)':''));profile.href=mappedStayURL(stay.id);profile.target='_blank';profile.rel='noopener';mapped.append(profile);}
    });
   }else fieldset.append(node('p','در فهرست داخلی این شهر برای تعداد مهمان‌های شما گزینه‌ای نداریم؛ مکان‌های گوگل را انتخاب کن و رزرو را با ارائه‌دهنده هماهنگ کن.'));
   fieldset.append(button('انتخاب از مکان‌های گوگل',()=>{box.close();chooseGoogle(args,stop);}));
   const external=node('a','مشاهدهٔ گزینه‌های بیشتر در گوگل');external.href=googleSearchFallback({city:stopCity(draft,date),category:stop.kind==='stay'?'اقامتگاه':'رستوران'});external.target='_blank';external.rel='noopener';fieldset.append(external);body.append(fieldset);continue;
  }
  const row=node('label','','builder-check'),check=node('input');check.type='checkbox';check.checked=index!==undefined||!stop.place?.trim()||!!stop.venueId;
  row.append(check,node('span','انتخاب پیشنهاد همسفر برای این بخش'));fieldset.append(row);
  const select=node('select');select.setAttribute('aria-label','مکان رزرو '+(stop.place||builderKinds[stop.kind]));for(const venue of choices)select.add(new Option(venue.name,venue.id));if(choices.some(v=>v.id===stop.venueId))select.value=stop.venueId;
  const preview=node('div','','builder-venue-preview'),image=node('img'),copy=node('div'),price=node('strong'),detail=node('a','عکس و جزئیات');image.loading='lazy';copy.append(price,detail);preview.append(image,copy);
  const update=()=>{const v=venueById(select.value);image.src=v.photos[0];image.alt='تصویر نمایشی '+v.name;price.textContent=venueMoney(v.price*(v.kind==='food'?(Number(draft.details.travelers)||1):1))+' · '+(v.kind==='stay'?'یک شب':'کل مهمانان');detail.href=venueURL(v.id,{date,guests:draft.details.travelers||1,planId:draft.id});};select.addEventListener('change',update);update();
  fieldset.append(select,preview);body.append(fieldset);controls.push({check,select,index:at,stop});
 }
 if(controls.length)body.append(button(index===undefined?'ثبت رزروهای آزمایشی انتخاب‌شده':'انتخاب و ثبت رزرو آزمایشی',()=>{
  try{
   const chosen=controls.filter(c=>c.check.checked);if(chosen.some(c=>stops[c.index]!==c.stop))throw Error('برنامه تغییر کرده؛ فهرست رزرو را دوباره باز کن.');
   const before=structuredClone(draft),oldReservations=localStorage.getItem(venueReservationStorageKey),result=bookBuilderChoices(draft,date,chosen.map(c=>({index:c.index,venueId:c.select.value})));
   Object.assign(draft,result.draft);if(!saveDraft()){
    Object.assign(draft,before);try{if(oldReservations===null)localStorage.removeItem(venueReservationStorageKey);else localStorage.setItem(venueReservationStorageKey,oldReservations);}catch{}
    throw Error('ذخیرهٔ برنامه روی دستگاه ممکن نشد.');
   }render();box.close();
   args.root.querySelector('#status').textContent=nf.format(result.records.length)+' رزرو آزمایشی برای همین محدوده ثبت شد.';
  }catch(error){status.textContent=error.message;}
 }));
}
async function completeStep(args){
 const {stop,draft,date,stops,saveDraft,render}=args;
 if(['meal','stay'].includes(stop.kind)){reserveDialog(args,args.index);return;}
 const {box,body,status}=dialog('تکمیل این بخش');
 body.append(node('p','فقط همین بخش تغییر می‌کند؛ ساعت، مدت، یادداشت و بقیهٔ مرحله‌ها حفظ می‌شوند.'));
 if(stop.kind==='drive'){
  const from=stop.from||draft.daySettings?.[date]?.from||draft.details.origin,to=stop.to||stopCity(draft,date);
  body.append(node('p','مسیر پیشنهادی: '+from+' تا '+to));body.append(button('تکمیل اطلاعات مسیر',()=>{if(!stops.includes(stop))return;stop.from=from;stop.to=to;stop.place||='حرکت از '+from+' به '+to;saveDraft();render();box.close();}));return;
 }
 const controller=new AbortController();box.addEventListener('close',()=>controller.abort(),{once:true});
 const deadline=setTimeout(()=>controller.abort(),28000);
 const city=stopCity(draft,date),time=stop.time||'09:00',duration=Math.min(360,Math.max(45,Number(stop.duration)||90));
 const local=localBuilderIdeas(city,{time,duration});
 const list=node('div','','builder-step-suggestions');body.append(list,button('جست‌وجو در مکان‌های گوگل',()=>{box.close();chooseGoogle(args,stop);}));
 function show(items){
  list.replaceChildren();const used=new Set();for(const item of items){if(!item.name||used.has(item.name)||item.category==='جابه‌جایی'||stops.some(s=>s!==stop&&s.place===item.name))continue;used.add(item.name);
   list.append(button(item.name,()=>{if(!stops.includes(stop))return;const next=applyBuilderSuggestion(stop,item);for(const key of Object.keys(stop))delete stop[key];Object.assign(stop,next);saveDraft();render();box.close();}));if(used.size>=6)break;
  }if(!used.size)list.append(node('p','پیشنهاد مناسبی دریافت نشد؛ می‌توانی مکان را دستی وارد کنی یا از گوگل انتخاب کنی.'));
 }
 show(local);status.textContent='در حال بررسی پیشنهادهای تکمیلی…';
 try{
  const response=await fetch('/api/city-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({city,time,date,duration,knownPlaces:local.map(x=>x.name).slice(0,8),prompt:'فقط برای یک مرحله از نوع '+(builderKinds[stop.kind]||'بازدید')+'، نزدیک '+(stop.place||city)+' پیشنهاد بده. ساعت و برنامهٔ دیگر تغییر نکند.'}),signal:controller.signal});
  if(!response.ok)throw Error();const data=await response.json();if(!controller.signal.aborted){show((data.plans??[]).flatMap(p=>p.items??[]));status.textContent='یک پیشنهاد را برای همین بخش انتخاب کن.';}
 }catch{if(box.isConnected)status.textContent=local.length?'پیشنهادهای محلی نمایش داده شده‌اند؛ پیشنهاد آنلاین فعلاً دریافت نشد.':'پیشنهاد آنلاین در دسترس نیست؛ ورود دستی یا انتخاب گوگل فعال است.';}
 finally{clearTimeout(deadline);}
}
export function builderStopActions(args){
 const {stop,field,node:make,saveDraft,render,draft,date,stops,openPlan}=args,box=node('div','','builder-stop-tools'),actions=node('div','','stop-actions');
 if(stop.kind==='drive'){
  const routeFields=node('div','','fields');for(const [key,label] of [['from','از'],['to','به']]){const input=node('input');input.maxLength=120;routeFields.append(field(label,input,stop,key));}
  const mode=node('select');for(const [value,title] of [['road','خودرو'],['walking','پیاده'],['train','قطار'],['plane','هواپیما'],['bus','اتوبوس'],['ferry','کشتی']])mode.add(new Option(title,value));routeFields.append(field('روش جابه‌جایی',mode,stop,'transport'));box.append(routeFields);
 }else actions.append(button('انتخاب مکان از گوگل',()=>chooseGoogle(args,stop)));
 actions.append(button('تکمیل این بخش',()=>void completeStep(args)));
 if(['meal','stay'].includes(stop.kind))actions.append(button('رزرو این بخش',()=>reserveDialog(args,args.index)));
 box.append(actions);
 const venue=venueById(stop.venueId),record=readVenueReservations().find(r=>r.id===stop.reservationId);
 if(venue){const chosen=node('a','مکان انتخاب‌شده: '+venue.name);chosen.href=venueURL(venue.id,{date,guests:draft.details.travelers||1,planId:draft.id});box.append(chosen);if(record)box.append(node('small',record.status==='cancelled'?'رزرو آزمایشی لغو شده':record.code+' · رزرو آزمایشی بدون پرداخت'));}
 return box;
}
export function builderDayFields({date,draft,saveDraft}){
 draft.daySettings??={};const previous=new Date(Date.parse(date)-86400000).toISOString().slice(0,10),state=draft.daySettings[date]??={city:draft.details.destination,from:draft.daySettings[previous]?.city||draft.details.origin};
 const box=node('div','','fields builder-day-settings');for(const [key,label] of [['city','شهر این روز'],['from','شروع مسیر این روز'],['title','عنوان دلخواه روز']]){const wrapper=node('label',label),input=node('input');input.maxLength=100;input.value=state[key]||'';input.addEventListener('input',()=>{state[key]=input.value;saveDraft();});wrapper.append(input);box.append(wrapper);}return box;
}
export function builderDayActions(args){
 const {draft,date,stops,saveDraft,render}=args,box=node('div','','builder-day-tools'),picker=node('select');picker.setAttribute('aria-label','نوع مرحلهٔ جدید');for(const [key,label] of Object.entries(builderKinds))picker.add(new Option(label,key));picker.value='visit';
 box.append(dailyRoutePanel(args));
 const fullEdit=editDayButton(manualDates(draft.details).indexOf(date),()=>{
  try{const snapshot=manualSession(draft);openItineraryEditor({snapshot,days:snapshot.plan.map((day,i)=>({day,entries:snapshot.sharedEntries[i]})),dayIndex:manualDates(draft.details).indexOf(date),onSave:next=>{
   const before=structuredClone(draft);Object.assign(draft,next.manualDraft);if(!saveDraft()){Object.assign(draft,before);throw Error('ذخیرهٔ ویرایش روی دستگاه ممکن نشد.');}
   for(const [key,value] of Object.entries(draft.details)){const input=args.root.querySelector('#trip-details').elements.namedItem(key);if(input)input.value=value;}render();
  }});}catch(e){args.root.querySelector('#status').textContent=e.message;}
 });box.append(fullEdit);
 const add=button('افزودن بخش انتخابی',()=>{stops.push(newBuilderStop(draft,date,picker.value));saveDraft();render();});
 box.append(picker,add,button('رزروهای این روز',()=>reserveDialog(args)));
 const issues=builderScheduleIssues(stops);if(issues.length)box.append(node('p','زمان بعضی بخش‌ها هم‌پوشانی دارد یا از پایان روز می‌گذرد؛ ساعت و مدت را بررسی کن.','builder-warning'));
 return box;
}
