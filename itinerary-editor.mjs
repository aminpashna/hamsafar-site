import {beginItineraryEdit,editKinds,editClock,parseEditClock,changeEditDate,insertEditDay,deleteEditDay,addEditEntry,updateEditTime,moveEditEntry,removeEditEntry,setEditPlace,changeEditKind,itineraryEditWarnings,finishItineraryEdit} from './itinerary-editor-core.mjs';
import {openGooglePlaces} from './google-places.mjs';
import {venueById,venuesInCity,venueURL} from './venue-catalog.mjs';
import {cityPoint} from './map-data.mjs';
import {openItineraryEditChoice} from './itinerary-alternatives.mjs';
const nf=new Intl.NumberFormat('fa-IR');
const n=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
function button(text,action,className=''){const b=n('button',text,className);b.type='button';b.addEventListener('click',action);return b;}
export function editDayButton(index,onClick){const b=button('',onClick,'itinerary-edit-icon');b.title='ویرایش روز '+nf.format(index+1);b.setAttribute('aria-label',b.title);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m15 5 4 4M4 20l5-1L20 8a2.8 2.8 0 0 0-4-4L5 15z"/></svg>';return b;}
export function openItineraryEditor(options){return openItineraryEditChoice(options,openManualItineraryEditor);}
function openManualItineraryEditor({snapshot,days,dayIndex=0,entryIndex,onSave}){
 const draft=beginItineraryEdit(snapshot,days),focus=document.activeElement,box=n('dialog','','itinerary-editor-dialog'),header=n('header'),body=n('div','','itinerary-editor-body'),footer=n('footer'),status=n('p','','itinerary-editor-status');status.setAttribute('role','status');
 let selected=Math.max(0,Math.min(dayIndex,draft.days.length-1)),closed=false;
 const close=()=>{if(!draft.changed){box.close();return;}status.replaceChildren(n('span','تغییرات ذخیره نشده‌اند. '),button('نادیده گرفتن تغییرات',()=>box.close()),button('ادامهٔ ویرایش',()=>{status.replaceChildren();}));};
 const cross=button('×',close,'itinerary-editor-close');cross.setAttribute('aria-label','بستن ویرایش برنامهٔ سفر');header.append(n('h2','ویرایش برنامهٔ سفر'),cross);
 box.setAttribute('aria-label','ویرایش برنامهٔ سفر');box.dir='rtl';box.append(header,body,footer);document.body.append(box);
 const save=button('ذخیرهٔ تغییرات',async()=>{
  if(![...box.querySelectorAll('input,select')].every(input=>input.reportValidity()))return;
  try{
   const next=finishItineraryEdit(draft),review=n('dialog','','itinerary-review-dialog');next.editMethod='manual';review.setAttribute('aria-label','بررسی تغییرات پیش از ذخیره');
   review.append(n('h3','بررسی تغییرات پیش از ذخیره'),n('p',nf.format(next.plan.length)+' روز · از '+next.input.start+' تا '+next.input.end));
   const list=n('ul');for(const [i,row] of draft.days.entries())list.append(n('li','روز '+nf.format(i+1)+' · '+row.day.date+' · '+row.day.city+' · '+nf.format(row.entries.length)+' بخش'));review.append(list);
   for(const text of itineraryEditWarnings(draft))review.append(n('p',text));const error=n('p');error.setAttribute('role','status');
   const confirm=button('تأیید و ذخیره',async()=>{try{confirm.disabled=true;await onSave(next);draft.changed=false;review.close();box.close();}catch(e){error.textContent=e.message;}finally{confirm.disabled=false;}},'primary');
   review.append(error,confirm,button('بازگشت به ویرایش',()=>review.close()));document.body.append(review);review.addEventListener('close',()=>review.remove(),{once:true});review.showModal();confirm.focus();
  }catch(e){status.textContent=e.message;}
 },'primary');footer.append(status,save,button('انصراف',close));
 box.addEventListener('cancel',e=>{e.preventDefault();close();});box.addEventListener('close',()=>{closed=true;box.remove();if(focus?.isConnected)focus.focus({preventScroll:true});},{once:true});
 const dirty=()=>{draft.changed=true;};
 function field(label,value,onChange,{type='text',required=false,min,max,step}={}){const wrap=n('label',label),input=n('input');input.type=type;input.value=value??'';input.required=required;if(min!==undefined)input.min=min;if(max!==undefined)input.max=max;if(step!==undefined)input.step=step;input.maxLength=type==='text'?500:100;
  input.addEventListener(type==='date'?'change':'input',()=>{try{onChange(input.value,input);input.setCustomValidity('');dirty();}catch(e){input.setCustomValidity(e.message);status.textContent=e.message;}});wrap.append(input);return {wrap,input};}
 const select=(label,items,value,change)=>{const wrap=n('label',label),input=n('select');for(const [v,t] of items)input.add(new Option(t,v));input.value=value;input.addEventListener('change',()=>{change(input.value);dirty();});wrap.append(input);return {wrap,input};};
 function confirmAction(text,action){status.replaceChildren(n('span',text+' '),button('تأیید',()=>{try{action();status.replaceChildren();render();}catch(e){status.textContent=e.message;}}),button('انصراف',()=>status.replaceChildren()));}
 function mapPicker(entry,row){
  const child=n('dialog','','itinerary-point-dialog'),map=n('div','','itinerary-point-map'),feedback=n('p','برای انتخاب نقطه روی نقشه بزن.'),end=button('×',()=>child.close(),'itinerary-editor-close');end.setAttribute('aria-label','بستن انتخاب نقطه');child.setAttribute('aria-label','انتخاب نقطه روی نقشه');child.append(n('h3','انتخاب نقطه روی نقشه'),end,map,feedback);document.body.append(child);child.showModal();
  if(!globalThis.L){child.addEventListener('close',()=>child.remove(),{once:true});feedback.textContent='نقشه بارگیری نشد؛ مختصات را دستی وارد کن یا مکان‌های گوگل را انتخاب کن.';return;}
  let point=entry.point?[...entry.point]:null;const center=point||cityPoint(row.day.city)||[32.6,53];const leaflet=L.map(map).setView(center,point?15:cityPoint(row.day.city)?12:5);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:19}).addTo(leaflet);let marker=point?L.marker(point).addTo(leaflet):null;
  leaflet.on('click',event=>{point=[Number(event.latlng.lat.toFixed(6)),Number(event.latlng.lng.toFixed(6))];if(marker)marker.setLatLng(point);else marker=L.marker(point).addTo(leaflet);feedback.textContent=point.join(', ');});
  child.append(button('انتخاب این نقطه',()=>{if(!point){feedback.textContent='ابتدا یک نقطه انتخاب کن.';return;}setEditPlace(entry,{point,map:point.join(','),placeCity:row.day.city});row.routeChanged=true;dirty();child.close();render();}));
  child.addEventListener('close',()=>{leaflet.remove();child.remove();},{once:true});requestAnimationFrame(()=>leaflet.invalidateSize());
 }
 function render(){
  if(closed)return;body.replaceChildren();const row=draft.days[selected];
  const intro=n('p','همهٔ جزئیات را دستی تغییر بده. تغییرات فقط با «ذخیرهٔ تغییرات» اعمال می‌شوند؛ بازنویسی خودکار انجام نمی‌شود. ذخیره در سفر زنده، راهنمایی جاری را متوقف می‌کند؛ بعد از بررسی دوباره «بزن بریم» را بزن.');body.append(intro);
  body.append(field('نام سفر',draft.title,v=>draft.title=v,{required:true}).wrap);
  const nav=n('div','','itinerary-editor-daybar'),chooser=select('روز سفر',draft.days.map((r,i)=>[String(i),'روز '+nf.format(i+1)+' · '+r.day.date+' · '+r.day.city]),String(selected),v=>{selected=Number(v);render();body.scrollTop=0;});nav.append(chooser.wrap);
  nav.append(button('افزودن روز قبل',()=>{try{selected=insertEditDay(draft,selected);render();}catch(e){status.textContent=e.message;}}),button('افزودن روز بعد',()=>{try{selected=insertEditDay(draft,selected+1);render();}catch(e){status.textContent=e.message;}}),button('کپی این روز',()=>{try{const copied=structuredClone(row);selected=insertEditDay(draft,selected+1);const id=draft.days[selected].id,date=draft.days[selected].day.date;draft.days[selected]={...copied,id,originalDate:null,day:{...copied.day,date},routeChanged:true};for(const e of draft.days[selected].entries){delete e.reservationCode;delete e.reservationId;}render();}catch(e){status.textContent=e.message;}}));
  const del=button('حذف این روز',()=>confirmAction('روز و تمام بخش‌هایش حذف می‌شوند و تاریخ روزهای بعد یک روز عقب می‌رود. رزروها جداگانه باقی می‌مانند.',()=>{selected=deleteEditDay(draft,selected);}),'itinerary-editor-danger');del.disabled=draft.days.length<=1;nav.append(del);body.append(nav);
  const details=n('div','','itinerary-editor-fields');details.append(field('تاریخ این روز',row.day.date,(v,input)=>{changeEditDate(draft,selected,v);render();},{type:'date',required:true}).wrap,field('عنوان دلخواه روز',row.day.title||'',v=>row.day.title=v).wrap,field('شروع مسیر این روز',row.day.from,v=>{row.day.from=v;row.routeChanged=true;},{required:true}).wrap,field('شهر این روز',row.day.city,v=>{row.day.city=v;row.routeChanged=true;},{required:true}).wrap);body.append(details,n('small','با تغییر تاریخ این روز، تاریخ روزهای بعد به همان اندازه جابه‌جا می‌شود. افزودن و حذف روز، پایان سفر را هم تغییر می‌دهد.'));
  const warnings=n('ul','','itinerary-editor-warnings');for(const text of itineraryEditWarnings(draft))warnings.append(n('li',text));body.append(warnings);
  const list=n('div','','itinerary-editor-stages');body.append(list);
  row.entries.forEach((entry,index)=>{
   const card=n('section','','itinerary-editor-stage');card.dataset.editStage=index;
   const heading=n('div','','itinerary-editor-stagehead');heading.append(n('h3','بخش '+nf.format(index+1)+' · '+(editKinds[entry.kind]||entry.kind||'فعالیت')));
   heading.append(button('بالا',()=>{moveEditEntry(draft,selected,index,selected,Math.max(0,index-1));render();}),button('پایین',()=>{moveEditEntry(draft,selected,index,selected,Math.min(row.entries.length-1,index+1));render();}),button('حذف بخش',()=>confirmAction('این بخش از برنامه حذف شود؟ رزرو آن خودکار لغو نمی‌شود.',()=>removeEditEntry(draft,selected,index)),'itinerary-editor-danger'));card.append(heading);
   const fields=n('div','','itinerary-editor-fields');const kinds=Object.entries(editKinds);if(!editKinds[entry.kind])kinds.push([entry.kind,entry.kind]);fields.append(select('نوع بخش',kinds,entry.kind,v=>{changeEditKind(entry,v);if(v==='drive')entry.leg=[row.day.from,row.day.city];row.routeChanged=true;render();}).wrap,field('عنوان بخش',entry.title,v=>entry.title=v,{required:true}).wrap);
   const time=field('ساعت شروع',editClock(entry.minute),()=>{}, {type:'time'}),offset=field('روزِ زمان (۰ = همین روز)',Number.isFinite(entry.minute)?Math.floor(entry.minute/1440):0,()=>{}, {type:'number',min:0,max:6}),duration=field('مدت (دقیقه؛ خالی = نامشخص)',entry.length,()=>{}, {type:'number',min:1,max:10080,step:1});
   const shift=select('اثر تغییر ساعت و مدت',[['no','فقط همین بخش'],['yes','جابه‌جایی ساعت بخش‌های بعدی']],'no',()=>{});
   const saveTime=()=>{try{const minute=parseEditClock(time.input.value,Number(offset.input.value));updateEditTime(draft,selected,index,minute,duration.input.value===''?null:Number(duration.input.value),shift.input.value==='yes');status.textContent='ساعت و مدت در پیش‌نویس اعمال شد؛ برای ثبت نهایی ذخیره را بزن.';render();}catch(e){status.textContent=e.message;}};
   fields.append(time.wrap,offset.wrap,duration.wrap,shift.wrap);card.append(fields,button('اعمال ساعت و مدت',saveTime));
   // Keep in-progress time edits when the final Save is used directly, with no silent loss.
   let renderedMinute=entry.minute,renderedLength=entry.length;
   const commitPendingTime=()=>{const minute=parseEditClock(time.input.value,Number(offset.input.value)),length=duration.input.value===''?null:Number(duration.input.value);if(minute!==renderedMinute||length!==renderedLength){updateEditTime(draft,selected,index,minute,length,shift.input.value==='yes');renderedMinute=minute;renderedLength=length;}};
   card.syncTime=()=>{time.input.value=editClock(entry.minute);offset.input.value=Number.isFinite(entry.minute)?Math.floor(entry.minute/1440):0;duration.input.value=entry.length??'';renderedMinute=entry.minute;renderedLength=entry.length;};
   card.commitPendingTime=commitPendingTime;
   const placeFields=n('div','','itinerary-editor-fields');
   if(entry.leg){
    const updateLeg=(at,value)=>{entry.leg[at]=value;if(at===0){delete entry.fromPoint;delete entry.fromGooglePlaceId;}else{delete entry.toPoint;delete entry.point;delete entry.googlePlaceId;entry.map=value;}if(at===0&&row.entries.find(e=>e.leg)===entry)row.day.from=value;if(at===1&&row.entries.filter(e=>e.leg).at(-1)===entry)row.day.city=value;row.routeChanged=true;};placeFields.append(field('مبدأ این بخش',entry.leg[0],v=>updateLeg(0,v),{required:true}).wrap,field('مقصد این بخش',entry.leg[1],v=>updateLeg(1,v),{required:true}).wrap,select('وسیلهٔ حرکت',[['road','خودرو'],['walking','پیاده'],['plane','هواپیما'],['train','قطار'],['bus','اتوبوس'],['ferry','کشتی']],entry.transport||'road',v=>{entry.transport=v;row.routeChanged=true;}).wrap);
   }else{
    placeFields.append(field('مکان یا نشانی دستی',entry.googlePlaceId?'':entry.map||'',v=>{setEditPlace(entry,{map:v,placeCity:row.day.city});row.routeChanged=true;}).wrap,field('شهر مکان',entry.placeCity||row.day.city,v=>{entry.placeCity=v;row.routeChanged=true;}).wrap);
    const pick=button('انتخاب مکان از گوگل',()=>{
     commitAllTimes();openGooglePlaces({city:entry.placeCity||row.day.city,category:entry.kind==='stay'?'lodging':entry.kind==='meal'?'restaurant':'sights',query:'',scope:'city',onChoose:reference=>{if(closed||!row.entries.includes(entry))throw Error('این بخش دیگر قابل ویرایش نیست.');setEditPlace(entry,{googlePlaceId:reference.googlePlaceId,title:reference.title,placeCity:row.day.city});row.routeChanged=true;dirty();render();}});
    });card.append(pick,button('انتخاب نقطه روی نقشه',()=>{commitAllTimes();mapPicker(entry,row);}));
    if(entry.googlePlaceId)card.append(n('small','یک مکان گوگل انتخاب شده است؛ تغییر نشانی دستی، آن انتخاب را جایگزین می‌کند.'));
    if(entry.venueId){const venue=venueById(entry.venueId);if(venue){const a=n('a','مکان انتخاب‌شده: '+venue.name);a.href=venueURL(venue.id,{date:row.day.date,planId:snapshot.id,guests:snapshot.data.travelers});a.target='_blank';a.rel='noopener';card.append(a);}}
    if(['meal','stay'].includes(entry.kind)){
     const venues=venuesInCity(entry.placeCity||row.day.city,entry.kind==='stay'?'stay':'food',Number(snapshot.data.travelers)||1);
     const venuePicker=select('انتخاب از رزرو در همسفر',[['','انتخاب مکان'],...venues.map(v=>[v.id,v.name])],entry.venueId||'',v=>{if(!v)return;const venue=venueById(v);setEditPlace(entry,{venueId:v,venueChoices:[v],title:venue.name,point:[...venue.point],map:venue.point.join(','),placeCity:venue.city});row.routeChanged=true;render();});card.append(venuePicker.wrap,n('small',venues.length?'انتخاب مکان در این ویرایش، رزرو جدید ثبت نمی‌کند؛ جزئیات و رزرو را بعد از ذخیره بررسی کن.':'گزینهٔ داخلی مناسبی نداریم؛ مکان‌های گوگل یا ورود دستی را استفاده کن.'));
    }
   }
   card.append(placeFields,field('یادداشت این بخش',entry.manualNote||'',v=>entry.manualNote=v).wrap);
   const destination=select('انتقال به روز دیگر',[['','انتخاب روز'],...draft.days.map((r,i)=>[String(i),'روز '+nf.format(i+1)+' · '+r.day.city]).filter(([i])=>Number(i)!==selected)],'',v=>{if(v==='')return;commitAllTimes();const to=Number(v);moveEditEntry(draft,selected,index,to,draft.days[to].entries.length);render();});card.append(destination.wrap);list.append(card);
  });
  if(!row.entries.length)list.append(n('p','این روز هنوز بخشی ندارد؛ از پایین یک بخش اضافه کن.'));
  const addKind=select('نوع بخش جدید',Object.entries(editKinds),'visit',()=>{});const add=n('div','','itinerary-editor-add');add.append(addKind.wrap,button('افزودن بخش',()=>{commitAllTimes();const at=addEditEntry(draft,selected,addKind.input.value);render();body.querySelector(`[data-edit-stage="${at}"]`)?.scrollIntoView({block:'nearest'});}));body.append(add);
  function commitAllTimes(){for(const card of list.children)card.commitPendingTime?.();for(const card of list.children)card.syncTime?.();}
  // Capture before the final save or any structural action can rebuild the form.
  box.commitTimes=commitAllTimes;
 }
 box.addEventListener('click',event=>{if(event.target.closest('button')&&event.target!==cross){try{box.commitTimes?.();}catch(e){status.textContent=e.message;event.preventDefault();event.stopImmediatePropagation();}}},true);
 box.addEventListener('change',event=>{if(event.target.tagName==='SELECT'||event.target.type==='date'){try{box.commitTimes?.();}catch(e){status.textContent=e.message;event.stopImmediatePropagation();}}},true);
 render();box.showModal();cross.focus();if(Number.isInteger(entryIndex))requestAnimationFrame(()=>body.querySelector(`[data-edit-stage="${entryIndex}"]`)?.scrollIntoView({block:'center'}));
 return box;
}
