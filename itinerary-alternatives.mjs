import {fetchPlannerStayRoster} from './planner-stays.mjs';
import {alternativeContext,normalizeAlternativeProposals} from './itinerary-alternatives-model.mjs';
import {applyItineraryAlternative} from './itinerary-alternatives-core.mjs';
import {editClock,editKinds} from './itinerary-editor-core.mjs';
import {routeAlternativeContext,normalizeRouteAlternatives} from './route-alternatives-model.mjs';
import {applyRouteAlternative} from './route-alternatives-core.mjs';
import {openAlternativeMap} from './alternative-map.mjs';
import {startAILoading} from './ai-loading.mjs';
const alternativeNumber=new Intl.NumberFormat('fa-IR');
const el=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
function action(text,callback,className=''){const b=el('button',text,className);b.type='button';b.onclick=callback;return b;}
export function openItineraryEditChoice(options,manual){
 const snapshot=structuredClone(options.snapshot),days=structuredClone(options.days),focus=document.activeElement;
 const box=el('dialog','','itinerary-editor-dialog itinerary-alternatives-dialog'),head=el('header'),modebar=el('nav','','itinerary-ai-modebar'),body=el('div','','itinerary-editor-body'),foot=el('footer'),status=el('p','','itinerary-editor-status');
 status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 let controller=null,proposals=[],previews=[],selected=0,saving=false,mode='route',proposalNotice='',generation=0,mapPreview=null,stopLoading=null;
 const close=()=>{if(!saving)box.close();};
 const cross=action('×',close,'itinerary-editor-close');cross.setAttribute('aria-label','بستن انتخاب ویرایش');
 const heading=el('h2','ویرایش برنامهٔ سفر');head.append(heading,cross);modebar.hidden=true;modebar.setAttribute('aria-label','نوع ویرایش هوشمند');box.dir='rtl';box.setAttribute('aria-label','انتخاب روش ویرایش برنامهٔ سفر');box.append(head,modebar,body,foot);document.body.append(box);
 const manualButton=()=>action('ویرایش دستی',()=>{box.close();manual(options);});
 const controls=(...buttons)=>foot.replaceChildren(status,...buttons,action('انصراف',close));
 function cancelGeneration(){generation++;controller?.abort();stopLoading?.();stopLoading=null;body.removeAttribute('aria-busy');}
 function modeHeading(){
  const route=mode==='route';heading.textContent=route?'ویرایش مسیر و شهرهای سفر':'ویرایش دیدنی‌ها و اقامت';box.dataset.editMode=mode;
  modebar.hidden=false;modebar.replaceChildren();
  for(const [value,label] of [['route','تغییر مسیر و شهرها'],['daily','تغییر دیدنی‌ها و اقامت']]){
   const button=action(label,()=>{if(mode!==value){mode=value;void generate();}},value===mode?'primary':'');
   button.setAttribute('aria-pressed',String(value===mode));modebar.append(button);
  }
 }
 function choose(){
  cancelGeneration();modebar.hidden=true;heading.textContent='ویرایش برنامهٔ سفر';delete box.dataset.editMode;
  body.replaceChildren(el('p','چطور می‌خواهی برنامهٔ سفرت را ویرایش کنی؟'));
  const choices=el('div','','itinerary-edit-choices'),hand=el('section'),ai=el('section');
  hand.append(el('h3','ویرایش دستی'),el('p','روزها، ساعت‌ها و جزئیات را خودت تغییر بده.'),manualButton());
  ai.append(el('h3','ویرایش با هوش مصنوعی'),el('p','برنامهٔ روزانه یا کل مسیر سفر را با سه پیشنهاد تازه بازطراحی کن. جایگزینی فقط با تأیید تو انجام می‌شود.'),action('ویرایش با هوش مصنوعی',chooseAI,'primary'));
  choices.append(hand,ai);body.append(choices);controls();
 }
 function chooseAI(){
  cancelGeneration();modebar.hidden=true;heading.textContent='ویرایش با هوش مصنوعی';delete box.dataset.editMode;status.textContent='';
  body.replaceChildren(el('h3','می‌خواهی مسیر عوض شود یا دیدنی‌ها و اقامت؟'));
  const choices=el('div','','itinerary-edit-choices'),daily=el('section'),route=el('section');
  daily.append(el('h3','فقط تغییر برنامهٔ روزانه'),el('p','مسیر و شهرهای بین‌راه ثابت می‌مانند. دیدنی‌ها، غذا و اقامت‌های قابل‌تغییر جایگزین می‌شوند.'),action('فقط دیدنی‌ها و اقامت را عوض کن',()=>{mode='daily';void generate();},'primary'));
  route.append(el('h3','تغییر مسیر و شهرهای بین‌راه'),el('p','جاده و شهرهای بین‌راه عوض می‌شوند؛ برنامهٔ روزها و شب‌مانی‌ها دوباره ساخته می‌شود. مبدأ، مقصد اصلی، تاریخ‌ها و سقف رانندگی حفظ می‌شوند.'),action('مسیرهای متفاوت پیشنهاد بده',()=>{mode='route';void generate();},'primary'));
  choices.append(route,daily);body.append(choices);controls(action('بازگشت',choose),manualButton());
 }
 async function generate(){
  cancelGeneration();controller=new AbortController();const current=generation,requestMode=mode,signal=controller.signal;
  const stillCurrent=()=>box.open&&generation===current;
  proposals=[];previews=[];proposalNotice='';status.textContent='';modeHeading();
  const stop=startAILoading(body,{title:mode==='route'?'هوش مصنوعی در حال طراحی مسیرهای تازه است…':'هوش مصنوعی در حال بازطراحی برنامهٔ روزانه است…',messages:mode==='route'?['در حال بررسی مسیر رفت و برگشت، شهرهای بین‌راه و سقف رانندگی…','طراحی پیشنهادهای متفاوت و تطبیق روزها و شب‌مانی‌ها ممکن است کمی زمان ببرد.','هنوز در حال آماده‌سازی پیشنهادها هستیم؛ برنامهٔ فعلی تو محفوظ است.']:['در حال آماده‌سازی سه پیشنهاد برای دیدنی‌ها، غذا و اقامت…','پیشنهادها با روزها و زمان‌بندی سفر فعلی تطبیق داده می‌شوند.','هنوز در حال آماده‌سازی پیشنهادها هستیم؛ برنامهٔ فعلی تو محفوظ است.']});stopLoading=stop;controls(manualButton());
  try{
   const context=requestMode==='route'?routeAlternativeContext(snapshot,days):alternativeContext(snapshot,days);context.mode=requestMode;
   const response=await fetch(requestMode==='route'?'/api/route-alternatives':'/api/itinerary-alternatives',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(context),signal});
   const data=await response.json();if(!stillCurrent())return;if(!response.ok)throw Error(data.error||'دریافت پیشنهادها ممکن نشد.');
   if(data.mode!==requestMode)throw Error('پاسخ با نوع ویرایش انتخاب‌شده سازگار نبود؛ دوباره تلاش کن.');
   const normalized=mode==='route'?normalizeRouteAlternatives(data.proposals,context):normalizeAlternativeProposals(data.proposals,context);
   const roster=mode==='route'?await fetchPlannerStayRoster():[];
   proposals=[];previews=[];let invalid='';for(const proposal of normalized){try{const next=mode==='route'?applyRouteAlternative(snapshot,days,proposal,roster):applyItineraryAlternative(snapshot,days,proposal);proposals.push(proposal);previews.push(next);}catch(error){invalid=error.message;}}
   if(mode==='route'?!proposals.length:proposals.length<3)throw Error(invalid||'برنامهٔ متفاوت دریافت نشد؛ دوباره تلاش کن.');
   proposalNotice=mode==='route'?data.notice||'':'';
   if(!stillCurrent())return;box.dataset.source=data.source||'openai';selected=0;render();
  }catch(error){if(!stillCurrent()||error.name==='AbortError')return;body.replaceChildren(el('p','برنامهٔ فعلی همچنان محفوظ است.'));status.textContent=error.message;controls(action('تلاش دوباره',()=>void generate(),'primary'),action('انتخاب نوع ویرایش',chooseAI),manualButton());}
  finally{if(stillCurrent()){stop();stopLoading=null;}}
 }
 function render(){
  status.textContent='';const proposal=proposals[selected],next=previews[selected],routeMode=mode==='route';
  modeHeading();body.replaceChildren(el('p','پیشنهاد '+alternativeNumber.format(selected+1)+' از '+alternativeNumber.format(proposals.length),'itinerary-alternative-counter'),el('h3',proposal.title),el('p',proposal.summary));
  body.append(action('نمایش روی نقشه',()=>{mapPreview=openAlternativeMap({snapshot:next,title:'پیشنهاد '+alternativeNumber.format(selected+1)+' · '+proposal.title});},'itinerary-preview-map-button'));
  body.append(el('p',(routeMode?proposal.source:box.dataset.source)==='internal'?'پیشنهاد از شبکهٔ داخلی همسفر':'پیشنهاد هوش مصنوعی همسفر'),el('p',routeMode?'مسیر، توقف‌ها، شب‌مانی‌ها و زمان‌بندی دوباره طراحی شده‌اند. تاریخ‌ها، مقصد اصلی، روزهای مقصد و سقف رانندگی حفظ شده‌اند. زمان‌های رانندگی برآورد مسیریاب‌اند؛ رزروهای قبلی خودکار تغییر یا لغو نمی‌شوند.':'تاریخ‌ها، مسیرهای حرکت و ساعت‌ها حفظ شده‌اند. زمان جابه‌جایی محلی و دسترسی مکان‌های تازه را پیش از حرکت بررسی کن. رزروهای قبلی خودکار تغییر نمی‌کنند.'));
  if(proposalNotice)body.append(el('p',proposalNotice));
  if(!routeMode){
   const reminder=el('section','','itinerary-route-reminder');
   reminder.append(el('strong','در این حالت مسیر و شهرهای بین‌راه ثابت‌اند.'),action('می‌خواهم مسیر عوض شود',()=>{mode='route';void generate();},'primary'));body.append(reminder);
  }
  const differences=el('ul','','itinerary-alternative-changes');
  if(routeMode){
   const chain=rows=>[rows[0]?.from,...rows.flatMap(row=>row.legs.map(leg=>leg.to))].filter(Boolean).join('، ');
   differences.append(el('li','مسیر رفت تازه: '+chain(proposal.daily.outbound)));if(proposal.daily.inbound.length)differences.append(el('li','مسیر برگشت تازه: '+chain(proposal.daily.inbound)));
   for(const [direction,label] of [['outbound','رفت'],['inbound','برگشت']]){
    const value=proposal.comparison?.[direction];if(!value||!value.minutes)continue;
    const previous=proposal.comparison?.[direction==='outbound'?'previousOutbound':'previousInbound'];
    const duration=minutes=>alternativeNumber.format(Math.floor(minutes/60))+' ساعت و '+alternativeNumber.format(minutes%60)+' دقیقه';
    differences.append(el('li',label+': '+alternativeNumber.format(value.km)+' کیلومتر · '+duration(value.minutes)+(previous?.minutes?'؛ مسیر فعلی: '+alternativeNumber.format(previous.km)+' کیلومتر · '+duration(previous.minutes):'')));
    const added=proposal.comparison?.[direction==='outbound'?'addedOutbound':'addedInbound'];if(added?.length)differences.append(el('li','شهرهای تازهٔ '+label+': '+added.join('، ')));
   }
   differences.append(el('li','شب‌مانی‌ها: '+next.plan.filter(day=>day.night).map(day=>day.city).join('، ')));
  }else for(const change of proposal.changes)differences.append(el('li','روز '+alternativeNumber.format(change.day+1)+': '+days[change.day].entries[change.index].title+'؛ جایگزین: '+change.title));body.append(differences);
  for(const [di,day] of next.plan.entries()){
   const section=el('section','','itinerary-alternative-day');section.append(el('h3','روز '+alternativeNumber.format(di+1)+' · '+day.date+' · '+day.city));const list=el('ol');
   for(const [index,entry] of next.sharedEntries[di].entries()){
    const changed=routeMode||proposal.changes.some(c=>c.day===di&&c.index===index),item=el('li','','itinerary-alternative-entry'+(changed?' is-changed':''));
    item.append(el('strong',[editClock(entry.minute),entry.title].filter(Boolean).join(' · ')));
    if(changed)item.append(el('span','انتخاب جدید · '+editKinds[entry.kind]));
    if(entry.map)item.append(el('span',entry.map));if(entry.length)item.append(el('span',alternativeNumber.format(entry.length)+' دقیقه'));if(entry.manualNote)item.append(el('span',entry.manualNote));list.append(item);
   }section.append(list);body.append(section);
  }
  body.append(el('p','این پیشنهاد جایگزین برنامهٔ اصلی شود؟'));
  const accept=action('بله، جایگزین و ذخیره کن',async()=>{
   if(saving)return;saving=true;box.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='در حال ذخیرهٔ برنامهٔ تأییدشده…';
   try{await options.onSave(next);box.close();}catch(error){status.textContent=error.message;}finally{saving=false;box.querySelectorAll('button').forEach(b=>b.disabled=false);}
  },'primary');
  const reject=action(selected<proposals.length-1?'نه، پیشنهاد بعدی':'نه، حفظ برنامهٔ اصلی',()=>{
   if(selected<proposals.length-1){selected++;render();}else{body.replaceChildren(el('h3','همهٔ پیشنهادها را بررسی کردی'),el('p','هیچ پیشنهادی ثبت نشد و برنامهٔ اصلی حفظ شد.'));status.textContent='';controls(action('مرور دوبارهٔ پیشنهادها',()=>{selected=0;render();}),action('دریافت پیشنهادهای تازه',()=>void generate()),action('انتخاب نوع ویرایش',chooseAI),manualButton());}
  });controls(accept,reject);if(selected)foot.append(action('پیشنهاد قبلی',()=>{selected--;render();}));foot.append(action('انتخاب نوع ویرایش',chooseAI));body.scrollTop=0;accept.focus({preventScroll:true});
 }
 box.addEventListener('cancel',e=>{if(saving)e.preventDefault();});box.addEventListener('close',()=>{mapPreview?.close();cancelGeneration();box.remove();if(focus?.isConnected)focus.focus({preventScroll:true});},{once:true});
 choose();box.showModal();
}
