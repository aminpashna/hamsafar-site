import {node,samples} from './experience-gallery.mjs';
import {experienceTripCard,mountExperienceDetail,mountExperienceEditor} from './experience-views.mjs';

const get=id=>document.getElementById(id);

const numbers=new Intl.NumberFormat('fa-IR');
const form=get('experience-form');
const days=get('experience-days');
const status=get('experience-status');
const add=get('experience-add');
const types=[...get('experience-type').querySelectorAll('button')];
let selectedType='';
const source=get('experience-source');
const addDayButton=get('experience-add-day');
let items=[];

async function api(path='',options={}){
 const response=await fetch('/api/experiences'+path,options);
 const data=await response.json();
 if(!response.ok)throw Object.assign(new Error(data.error??'دسترسی به تجربیات سفر ممکن نشد.'),{status:response.status});
 return data;
}
function labelDay(index){return 'روز '+numbers.format(index+1);}
function refreshDays(){
 [...days.children].forEach((field,index)=>{
  field.querySelector('legend').textContent=labelDay(index);
  field.querySelector('textarea').setAttribute('aria-label','توقف‌های '+labelDay(index));
  field.querySelector('button').hidden=days.children.length===1;
 });
 addDayButton.disabled=days.children.length>=10;
}
function addDay(){
 const field=node('fieldset');
 const stops=node('textarea');
 stops.name='day';
 stops.required=true;
 stops.maxLength=1447;
 stops.rows=3;
 stops.placeholder='نام مکان | توضیح اختیاری';
 const remove=node('button','حذف این روز');
 remove.type='button';
 remove.addEventListener('click',()=>{field.remove();refreshDays();addDayButton.focus();});
 field.append(node('legend'),stops,remove);
 days.append(field);
 refreshDays();
 return stops;
}
function updateForm(){
 const route=form.elements.type.value==='route';
 get('experience-origin').hidden=!route;
 form.elements.origin.required=route;
 get('experience-source-note').textContent=form.elements.source.value==='ai'
  ?'برنامهٔ تولیدشده با هوش مصنوعی را اینجا وارد کن. پس از ثبت، دو پیوند جداگانه برای تأیید مشاور و همراه محلی دریافت می‌کنی.'
  :'تجربهٔ شخصی برای کاربران مجاز همسفر منتشر می‌شود.';
}
function showForm(open){
 form.hidden=!open;
 add.setAttribute('aria-expanded',String(open));
 (open?form.elements.type:add).focus();
}
function card(item,expanded=false){
 const section=node('article','','experience-card');
 const label=item.type==='route'?'سفر مسیری':'داخل‌شهری یا منطقه‌ای';
 const location=item.type==='route'?item.origin+' تا '+item.place:item.place;
 const provenance=sourceLabel(item);
 section.append(node('h3',item.title),node('p',label+' · '+location,'experience-meta'),node('p',provenance,'experience-meta'));
 if(item.summary)section.append(node('p',item.summary,'experience-summary'));
 if(item.stay)section.append(node('p','اقامت · '+item.stay,'experience-stay'));
 const itinerary=node('details');
 itinerary.open=expanded;
 itinerary.append(node('summary','برنامهٔ '+numbers.format(item.days.length)+' روزه و توقف‌ها'));
 item.days.forEach((day,index)=>{
  const list=node('ol');
  for(const stop of day){
   const [place,...notes]=stop.split('|');
   const line=node('li',notes.length?place.trim()+' · '+notes.join('|').trim():place);
   const map=node('a','نقشه');
   const query=item.type==='local'?place.trim()+'، '+item.place:place.trim();
   map.href='https://www.google.com/maps/search/?'+new URLSearchParams({api:1,query});
   map.target='_blank';map.rel='noopener';
   map.setAttribute('aria-label','نقشهٔ '+place.trim());
   line.append(map);list.append(line);
  }
  itinerary.append(node('h4',labelDay(index)),list);
 });
 section.append(itinerary);
 return section;
}
const galleryCard=experienceTripCard;
function render(){
 const visible=[...items,...samples].filter(item=>(!selectedType||item.type===selectedType)&&(!source.value||item.source===source.value));
 get('experience-results').replaceChildren(...(visible.length?visible.map(galleryCard):[node('p','تجربه‌ای برای این انتخاب ثبت نشده است.','muted')]));
}
function reviewLink(role,token,label){
 const url=new URL('./experiences.html',location.href);
 url.hash='review='+role+':'+token;
 const wrapper=node('label',label,'experience-review-link');
 const field=node('input');
 field.value=url.href;field.readOnly=true;
 field.addEventListener('focus',()=>field.select());
 wrapper.append(field);
 return wrapper;
}
async function load(){
 const {items:list,pending}=await api();
 items=list;
 render();
 get('experience-pending').hidden=!pending.length;
 get('experience-pending-list').replaceChildren(...pending.map(item=>{
  const section=card(item);
  section.append(item.advisorApproved?node('p','مشاور تأیید کرده است.'):reviewLink('advisor',item.advisorToken,'پیوند بررسی مشاور'));
  section.append(item.localApproved?node('p','همراه محلی تأیید کرده است.'):reviewLink('local',item.localToken,'پیوند بررسی همراه محلی'));
  return section;
 }));
}
async function review(role,token){
 get('experience-catalog').hidden=true;
 get('experience-review').hidden=false;
 const note=get('experience-review-status');
 const approve=get('experience-approve');
 const headers={'X-Experience-Role':role,'X-Experience-Review':token};
 try{
  const {item,canApprove}=await api('/review',{headers});
  get('experience-review-card').replaceChildren(card(item,true));
  note.textContent=canApprove?(role==='advisor'?'در نقش مشاور بررسی کن.':'در نقش همراه محلی بررسی کن.'):'برای ثبت این تأیید باید با حساب مستقلی وارد شوی.';
  approve.hidden=!canApprove;
  approve.addEventListener('click',async()=>{
   approve.disabled=true;
   try{
    await api('/review',{method:'POST',headers});
    note.textContent='تأیید ثبت شد. پس از ثبت هر دو تأیید، برنامه در تجربیات سفر دیده می‌شود.';
    approve.hidden=true;
   }catch(error){note.textContent=error.message;}
   finally{approve.disabled=false;}
  });
 }catch(error){note.textContent=error.message;}
}
async function showDetail(id,{edit=false,copyId,day=0}={}){
 document.body.classList.add('experience-reading');
 get('experience-catalog').hidden=true;
 get(edit?'experience-editor':'experience-detail').hidden=false;
 const note=get(edit?'experience-editor-status':'experience-detail-status');
 note.textContent='در حال دریافت برنامهٔ سفر…';
 try{
  let list=[];
  if(!window.HamsafarAndroid)list=(await api().catch(()=>({items:[]}))).items;
  const item=list.find(entry=>entry.id===id)??samples.find(sample=>sample.id===id)??(await api('/detail?'+new URLSearchParams({id}))).item;
  document.title=(edit?'ویرایش · ':'')+item.title+' | همسفر';
  if(edit)mountExperienceEditor({item,container:get('experience-editor-content'),status:note,copyId,initialDay:day});
  else{
   mountExperienceDetail({item,container:get('experience-detail-content'),status:note,copyId});
   const related=[...list,...samples].filter(other=>other.id!==item.id).slice(0,3);
   get('experience-related-list').replaceChildren(...related.map(galleryCard));get('experience-related').hidden=!related.length;
  }
  note.textContent='';
 }catch(error){note.textContent=error.message;}
}

addDay();
updateForm();
add.addEventListener('click',()=>showForm(form.hidden));
get('experience-cancel').addEventListener('click',()=>showForm(false));
addDayButton.addEventListener('click',()=>addDay().focus());
form.elements.type.addEventListener('change',updateForm);
form.elements.source.addEventListener('change',updateForm);
for(const button of types) button.addEventListener('click',()=>{
 selectedType=button.dataset.type;
 types.forEach(filter=>filter.setAttribute('aria-pressed',String(filter===button)));
 render();
});
source.addEventListener('change',render);
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const data=new FormData(form);
 const payload={...Object.fromEntries(data),days:data.getAll('day')};
 delete payload.day;
 const submit=event.submitter;
 submit.disabled=true;
 try{
  await api('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  form.reset();days.replaceChildren();addDay();updateForm();showForm(false);
  status.textContent=payload.source==='ai'?'برنامه ثبت شد. پیوندهای بررسی در بخش برنامه‌های در انتظار تأیید قرار دارند.':'تجربهٔ فردی منتشر شد.';
  try{await load();}
  catch{status.textContent='تجربه ثبت شد. برای دیدن فهرست به‌روز، صفحه را تازه کن.';}
 }catch(error){status.textContent=error.message;}
 finally{submit.disabled=false;}
});
const match=/^#review=(advisor|local):([a-f0-9-]{36})$/.exec(location.hash);
const params=new URLSearchParams(location.search);
const selected=params.get('trip');
if(params.get('source')==='sample')source.value='sample';
if(match)review(match[1],match[2]);
else if(selected)showDetail(selected,{edit:params.get('view')==='edit',copyId:params.get('copy'),day:params.get('day')});
else {
 get('experience-catalog').hidden=false;
 render();
 if(window.HamsafarAndroid){
  const online=node('a','دیدن و ثبت تجربه‌ها در نسخهٔ آنلاین');
  online.href='https://hamsafar.mohsen31439.chatgpt.site/experiences.html#trip-experiences';
  add.replaceWith(online);
 }else{
  if(params.has('create'))showForm(true);
  load().catch(error=>{
   status.textContent=error.message;
   if(!params.has('create'))return;
   const signin=node('a','ورود به حساب همسفر');
   signin.href='/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.search+location.hash);
   signin.target='_top';
   if(error.status===401)status.append(' ',signin);
  });
 }
}
if(match)window.addEventListener('hashchange',()=>location.reload());
