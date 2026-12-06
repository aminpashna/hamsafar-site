import {cleanTaste,cleanFeedback,tasteKey,feedbackKey} from './taste-data.mjs';
import {normalize} from './planner.mjs';
export function readTaste() {try{return cleanTaste(JSON.parse(localStorage.getItem(tasteKey)));}catch{return {};}}
export function readFeedback() {try{return cleanFeedback(JSON.parse(localStorage.getItem(feedbackKey)));}catch{return [];}}
export function saveFeedback(name,value) {
 const normalized=normalize(name).trim();
 const feedback=readFeedback().filter(item=>normalize(item.name).trim()!==normalized);
 feedback.push({name:normalized,value});
 localStorage.setItem(feedbackKey,JSON.stringify(cleanFeedback(feedback)));
 window.dispatchEvent(new Event('raftani-profile-updated'));
}
export function setupTaste(main,sync) {
 const form=document.getElementById('taste-form'),status=document.getElementById('taste-status');
 function fill() {
  form.reset();
  for(const [name,value] of Object.entries(readTaste())) if(form.elements[name]) form.elements[name].value=value;
  document.getElementById('taste-memory').textContent=readFeedback().length?'نظر ذخیره‌شده دربارهٔ '+new Intl.NumberFormat('fa-IR').format(readFeedback().length)+' مقصد در پیشنهادهای بعدی استفاده می‌شود.':'بعد از سفر می‌توانی بگویی مقصد را دوست داشتی یا نه.';
 }
 function apply(automatic=false) {
  const profile=readTaste();
  for(const name of ['budget','pace','transport','lodging','travelers','party','hours','food']) {
   if(profile[name]&&main.elements[name]&&(!automatic||name!=='budget'||!main.elements[name].value)) main.elements[name].value=profile[name];
  }
  if(profile.name&&!main.elements.organizerName.value) main.elements.organizerName.value=profile.name;
  sync();
  if(!automatic) status.textContent='سلیقهٔ ذخیره‌شده در فرم سفر اعمال شد؛ مقصد و تاریخ را انتخاب کن.';
 }
 fill();
 if(!main.elements.destination.value&&!main.elements.prompt.value) apply(true);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const raw=Object.fromEntries(new FormData(form));
  raw.budget=normalize(raw.budget).trim();
  if(raw.budget&&(!Number.isFinite(Number(raw.budget))||Number(raw.budget)<=0||Number(raw.budget)>1000000)) {status.textContent='بودجه را به میلیون تومان وارد کن یا خالی بگذار.';return;}
  try {
   const taste={name:'مسافر',group:'family',mood:'any',days:'1',budget:'',near:'no',...cleanTaste(raw)};
   if(!taste.name) taste.name='مسافر';
   localStorage.setItem(tasteKey,JSON.stringify(taste));
   window.dispatchEvent(new Event('raftani-profile-updated'));
   status.textContent='سلیقه‌ات روی همین دستگاه ذخیره شد و در پیشنهادها استفاده می‌شود.';
  }catch{status.textContent='ذخیره روی این دستگاه ممکن نشد.';}
 });
 document.getElementById('taste-apply').addEventListener('click',()=>apply());
 document.getElementById('taste-forget').addEventListener('click',()=>{
  try{localStorage.removeItem(tasteKey);localStorage.removeItem(feedbackKey);fill();window.dispatchEvent(new Event('raftani-profile-updated'));status.textContent='سلیقه و بازخوردهای ذخیره‌شده پاک شدند.';}
  catch{status.textContent='پاک‌کردن سلیقه ممکن نشد.';}
 });
}
