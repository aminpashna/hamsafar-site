import {node,detailUrl,sourceLabel,destinationCover,authorBadge} from './experience-gallery.mjs';
import {mapEmbedURL} from './map-links.mjs';
import {normalizeExperience,addExperienceStop,removeExperienceStop,readExperienceCopy,saveExperienceCopy,experienceSession} from './experience-copy.mjs';
import {savePlannerSession} from './planner-sessions.mjs';
import {mountStudioPlayer} from './studio-player.mjs';
import {creditURL} from './travel-credit-core.mjs';
const fa=new Intl.NumberFormat('fa-IR');
const labelDay=index=>'روز '+fa.format(index+1);
const title=stop=>stop.split('|')[0].trim();
function action(tag,text,className=''){const element=node(tag,text,className);if(tag==='button')element.type='button';return element;}
function viewURL(item,{edit=false,copy,day}={}){const url=detailUrl(item);if(edit)url.searchParams.set('view','edit');if(copy)url.searchParams.set('copy',copy);if(day!==undefined)url.searchParams.set('day',day);return url;}
function mapQuery(item,place){return item.type==='local'?[place,item.place].join('، '):place;}
function mapView(item,place=item.place){const frame=node('iframe','','experience-plan-map');frame.title='نقشهٔ '+place;frame.loading='lazy';frame.src=mapEmbedURL({kind:'place',query:mapQuery(item,place)});frame.referrerPolicy='no-referrer';return frame;}
function counts(item){return fa.format(item.days.length)+' روز · '+fa.format(item.days.flat().length)+' مکان';}
function publicNote(item){return item.summary||item.days.flat().slice(0,3).map(title).join('، ');}
export function experienceTripCard(item){
 const card=node('article','','experience-trip-card');
 const link=action('a','','experience-trip-link');link.href=detailUrl(item);link.setAttribute('aria-label','دیدن برنامهٔ '+item.title);
 const photo=node('div','','experience-trip-photo');photo.append(destinationCover(item),node('span',sourceLabel(item),'experience-source-badge'),authorBadge(item));
 const info=node('div','','experience-trip-info');
 info.append(node('span',item.type==='route'?item.origin+' ← '+item.place:item.place,'experience-trip-location'),node('h3',item.title),node('p',counts(item),'experience-trip-counts'),node('p',publicNote(item),'experience-trip-summary'),node('span','دیدن برنامهٔ سفر ←','experience-trip-cta'));
 link.append(photo,info);card.append(link);return card;
}
export function startExperience(item,notice,id=crypto.randomUUID(),personal=false,day=0){
 try{savePlannerSession(experienceSession(item,id,{personal}));location.href='./index.html?'+new URLSearchParams({resume:id,liveDay:String(day)});}
 catch{notice.textContent='برنامه ذخیره نشد. فضای ذخیره‌سازی مرورگر را بررسی کن.';}
}
function shareButton(item,status){const button=action('button','کپی پیوند','experience-secondary');button.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(new URL(detailUrl(item).pathname+detailUrl(item).search+detailUrl(item).hash,location.hostname==='appassets.androidplatform.net'?'https://hamsafar.mohsen31439.chatgpt.site':location.origin).href);status.textContent='پیوند سفر کپی شد.';}catch{status.textContent='نشانی این صفحه را از نوار مرورگر کپی کن.';}});return button;}
export function mountExperienceDetail({item,container,status,copyId}){
 document.body.classList.add('experience-plan-reading');
 const saved=copyId?readExperienceCopy(copyId,item.id):null;
 const trip=saved?.item??item;document.title=trip.title+' | همسفر';
 const hero=node('section','','experience-plan-hero');
 const image=node('div','','experience-plan-cover');image.append(destinationCover(trip));
 const info=node('div','','experience-plan-intro');
 info.append(node('p',saved?'نسخهٔ شخصی من':sourceLabel(trip),'experience-eyebrow'),node('h1',trip.title),node('p',trip.type==='route'?trip.origin+' ← '+trip.place:trip.place,'experience-plan-location'),node('p',counts(trip),'experience-plan-counts'),authorBadge(item));
 if(trip.summary)info.append(node('p',trip.summary,'experience-plan-summary'));
 if(trip.stay)info.append(node('p','اقامت · '+trip.stay,'experience-plan-stay'));
 const actions=node('div','','experience-plan-actions');
 const edit=action('a','ویرایش و شخصی‌سازی','experience-secondary');edit.href=viewURL(item,{edit:true,copy:copyId});
 const live=action('button','بزن بریم','experience-primary');live.addEventListener('click',()=>startExperience(trip,status,saved?.id,!!saved));
 actions.append(live,edit,shareButton(item,status));if(trip.studioDemo)actions.append(Object.assign(action('a','داستان و رادیوی این سفر','experience-secondary'),{href:'#studio-story-'+trip.id}));info.append(actions);hero.append(image,info);
 if(trip.studioDemo){const note=node('p','سناریوی نمایشی؛ این سفر سابقهٔ اجرای تأییدشده یا رزرو قطعی نیست.');info.append(note);if(trip.sampleCost)info.append(node('p','هزینهٔ نمونه برای گروه دو نفره: '+fa.format(trip.sampleCost)+' تومان · مبلغ نمایشی'),Object.assign(node('a','اعتبار سفر و محاسبهٔ اقساط'),{href:creditURL(trip.sampleCost,trip.title,{experience:trip.id})}));}
 const layout=node('div','','experience-plan-layout');
 const itinerary=node('section','','experience-day-overview');itinerary.setAttribute('aria-label','برنامهٔ روزبه‌روز');
 itinerary.append(node('h2','برنامهٔ سفر'),node('p','هر روز را باز کن تا مکان‌ها و جزئیاتش را ببینی.','experience-muted'));
 trip.days.forEach((stops,index)=>{
  const day=node('details','','experience-day-row');const summary=node('summary');
  const thumbnail=node('span','','experience-day-thumb');thumbnail.append(destinationCover(trip));
  const meta=node('span','','experience-day-meta');meta.append(node('small',labelDay(index)+' · '+fa.format(stops.length)+' مکان'),node('strong',stops.slice(0,2).map(title).join(' و ')),node('span',stops.map(title).join(' · ')));
  summary.append(thumbnail,meta,node('span','⌄','experience-day-arrow'));day.append(summary);
  const list=node('ol','','experience-day-stops');
  for(const stop of stops){const [place,...notes]=stop.split('|');const line=node('li');const map=action('a',place.trim());map.href='https://www.google.com/maps/search/?'+new URLSearchParams({api:1,query:mapQuery(trip,place.trim())});map.target='_blank';map.rel='noopener noreferrer';line.append(map);if(notes.length)line.append(node('p',notes.join('|').trim()));list.append(line);}
  const editDay=action('a','ویرایش مکان‌های این روز','experience-day-edit');editDay.href=viewURL(item,{edit:true,copy:copyId,day:index});day.append(list,editDay);itinerary.append(day);
 });
 const aside=node('aside','','experience-plan-aside');aside.append(node('h2','مقصد روی نقشه'),mapView(trip),node('p','برای مشاهدهٔ محل هر توقف، روز مورد نظر را باز کن.','experience-muted'));
 layout.append(itinerary,aside);container.replaceChildren(hero,layout);mountStudioPlayer(trip,container);
}
export function mountExperienceEditor({item,container,status,copyId,initialDay=0}){
 document.body.classList.add('experience-plan-reading','experience-plan-editing');
 const existing=copyId?readExperienceCopy(copyId,item.id):null;
 const id=existing?.id??crypto.randomUUID();
 let draft=normalizeExperience(existing?.item??item),selected=Math.max(0,Math.min(draft.days.length-1,Number(initialDay)||0)),dirty=false;
 const heading=node('div','','experience-editor-heading');
 const back=action('a','← برنامهٔ سفر','experience-secondary');back.href=viewURL(item,{copy:existing?.id});
 heading.append(back,node('h1','سفرت را به سلیقهٔ خودت بچین'),node('p','مکان‌ها را به نسخهٔ شخصی‌ات اضافه یا از آن حذف کن. نسخهٔ شخصی روی همین دستگاه ذخیره می‌شود.','experience-muted'));
 const layout=node('div','','experience-editor-layout');
 const panel=node('section','','experience-editor-panel');
 const tabs=node('div','','experience-editor-days');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','روزهای سفر');
 const dayPanel=node('div','','experience-editor-day-panel');dayPanel.id='experience-edit-day';dayPanel.setAttribute('role','tabpanel');dayPanel.tabIndex=0;
 const list=node('ol','','experience-editor-stops');
 const dayTitle=node('h2');const dayNote=node('p','','experience-muted');
 const mapPanel=node('aside','','experience-editor-map');const map=mapView(draft);map.loading='eager';
 mapPanel.append(node('h2','مکان انتخاب‌شده روی نقشه'),map,node('p','نام مکان و شهر را بررسی کن؛ نقشه به اینترنت نیاز دارد.','experience-muted'));
 const addForm=node('form','','experience-stop-form');
 const toggle=action('button','＋ افزودن مکان','experience-add-stop');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','experience-stop-fields');
 const fields=node('div','','experience-stop-fields');fields.id='experience-stop-fields';fields.hidden=true;
 const placeLabel=node('label','نام مکان');const place=node('input');place.name='place';place.maxLength=180;place.required=true;place.placeholder='مثلاً باغ فین';placeLabel.append(place);
 const noteLabel=node('label','زمان یا توضیح (اختیاری)');const note=node('input');note.name='note';note.maxLength=240;note.placeholder='مثلاً ساعت ۱۰، بازدید یک‌ساعته';noteLabel.append(note);
 const submit=node('button','افزودن به این روز','experience-primary');submit.type='submit';fields.append(placeLabel,noteLabel,submit);addForm.append(toggle,fields);
 toggle.addEventListener('click',()=>{fields.hidden=!fields.hidden;toggle.setAttribute('aria-expanded',String(!fields.hidden));if(!fields.hidden)place.focus();});
 const footer=node('div','','experience-editor-actions');
 const save=action('button','ذخیره در سفرهای من','experience-primary');const done=action('a','دیدن برنامهٔ ویرایش‌شده','experience-secondary');done.hidden=!existing;done.href=viewURL(item,{copy:id});
 const live=action('button','بزن بریم','experience-secondary');footer.append(save,done,live);
 function focusMap(stop){map.src=mapEmbedURL({kind:'place',query:mapQuery(draft,title(stop))});map.title='نقشهٔ '+title(stop);}
 function render(){
  tabs.replaceChildren(...draft.days.map((_,index)=>{const tab=action('button',labelDay(index),'experience-editor-tab');tab.id='experience-edit-tab-'+index;tab.setAttribute('role','tab');tab.setAttribute('aria-selected',String(index===selected));tab.setAttribute('aria-controls',dayPanel.id);tab.tabIndex=index===selected?0:-1;tab.addEventListener('click',()=>{selected=index;render();focusMap(draft.days[index][0]);});return tab;}));
  dayPanel.setAttribute('aria-labelledby','experience-edit-tab-'+selected);
  dayTitle.textContent=labelDay(selected)+' · '+draft.place;dayNote.textContent=fa.format(draft.days[selected].length)+' مکان در این روز';
  list.replaceChildren(...draft.days[selected].map((stop,index)=>{
   const row=node('li','','experience-editor-stop');const marker=node('span',fa.format(index+1),'experience-stop-number');
   const text=action('button','','experience-stop-select');text.append(node('strong',title(stop)));const detail=stop.split('|').slice(1).join('|').trim();if(detail)text.append(node('small',detail));text.setAttribute('aria-label','نمایش '+title(stop)+' روی نقشه');text.addEventListener('click',()=>{focusMap(stop);list.querySelectorAll('li').forEach(e=>e.classList.toggle('is-selected',e===row));});
   const remove=action('button','×','experience-stop-remove');remove.setAttribute('aria-label','حذف '+title(stop));remove.addEventListener('click',()=>{try{draft=removeExperienceStop(draft,selected,index);dirty=true;status.textContent='مکان حذف شد؛ برای نگهداری تغییرات، ذخیره را بزن.';render();focusMap(draft.days[selected][0]);}catch(error){status.textContent=error.message;}});
   row.append(marker,text,remove);return row;
  }));
 }
 tabs.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;const buttons=[...tabs.children],index=buttons.indexOf(event.target);if(index<0)return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowLeft'?1:-1)+buttons.length)%buttons.length;buttons[next].click();tabs.children[next].focus();});
 addForm.addEventListener('submit',event=>{event.preventDefault();try{draft=addExperienceStop(draft,selected,place.value,note.value);dirty=true;focusMap(draft.days[selected].at(-1));addForm.reset();render();status.textContent='مکان اضافه شد؛ برای نگهداری تغییرات، ذخیره را بزن.';place.focus();}catch(error){status.textContent=error.message;}});
 function saveDraft(){
  // Save the runnable plan first: a failed write must not claim success.
  savePlannerSession(experienceSession(draft,id,{personal:true}));saveExperienceCopy(id,item.id,draft);dirty=false;
  const url=viewURL(item,{edit:true,copy:id,day:selected});history.replaceState(null,'',url);done.hidden=false;back.href=viewURL(item,{copy:id});status.textContent='نسخهٔ شخصی ذخیره شد و در «سفرهای من» هم در دسترس است.';
 }
 save.addEventListener('click',()=>{try{saveDraft();}catch{status.textContent='ذخیره انجام نشد. فضای مرورگر را بررسی کن.';}});
 live.addEventListener('click',()=>{try{saveDraft();startExperience(draft,status,id,true,selected);}catch{status.textContent='ذخیره انجام نشد؛ دوباره تلاش کن.';}});
 window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
 dayPanel.append(dayTitle,dayNote,list,addForm);panel.append(tabs,dayPanel,footer);layout.append(panel,mapPanel);container.replaceChildren(heading,layout);render();focusMap(draft.days[selected][0]);
}
