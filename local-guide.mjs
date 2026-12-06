import {subscriberTool,verifyPaid} from './membership.mjs';
import {normalize} from './planner.mjs';
import {mapSearch} from './travel-guide.mjs';

const get = id => document.getElementById(id);
const number = new Intl.NumberFormat('fa-IR');
const date = new Intl.DateTimeFormat('fa-IR',{dateStyle:'long',timeZone:'UTC'});
let days = [];
let travelers = '';

export function contactNumbers(phone) {
 const cleaned = normalize(phone).replace(/[ ()-]/g,'').trim();
 return /^\+?\d{7,15}$/.test(cleaned) ? cleaned : '';
}

export function meetingLink(value) {
 try {
  const url = new URL(value);
  if (url.protocol === 'https:' && url.hostname && !url.username && !url.password) return url.href;
 } catch {}
 return '';
}

export function requestText({city,day,travelers,kind,time,length,note}) {
 return ['سلام، برای سفر به '+city+' در '+day+' دنبال راهنمای محلی هستم.',
  'مشاورهٔ '+kind+'، '+length+' دقیقه، برای '+travelers+' نفر'+(time ? '، ترجیحاً ساعت '+time : '')+'.',
  note && 'موضوع مشاوره: '+note,
  'لطفاً زمان‌های آزاد، هزینه و شیوهٔ هماهنگی را بفرمایید.'].filter(Boolean).join('\n');
}

function selected() {
 return days[Number(get('guide-day').value)];
}

function key() {
 return 'hamsafar-local-guide:'+normalize(selected().city.trim());
}

function updateContact(contact = {}) {
 for (const field of ['name','phone','video']) get('guide-'+field).value = contact[field] ?? '';
 const phone = contactNumbers(contact.phone ?? '');
 const video = meetingLink(contact.video ?? '');
 const text = get('guide-text');
 text.hidden = !phone;
 text.href = phone ? 'sms:'+phone : '#';
 const call = get('guide-call');
 const join = get('guide-join');
 call.hidden = !phone;
 join.hidden = !video;
 call.href = phone ? 'tel:'+phone : '#';
 join.href = video || '#';
 call.textContent = contact.name && phone ? 'تماس تلفنی با '+contact.name : 'تماس تلفنی';
}

function refresh() {
 const day = selected();
 if (!day) return;
 get('guide-search').href = mapSearch('راهنمای محلی گردشگری '+day.city);
 get('guide-status').textContent = '';
 get('guide-draft').hidden = true;
 try { updateContact(JSON.parse(localStorage.getItem(key())) ?? {}); }
 catch { updateContact(); }
}

export function setGuidePlan(plan,count) {
 days = plan;
 travelers = count;
 get('guide-day').replaceChildren(...plan.map((day,index)=>{
  const option = document.createElement('option');
  option.value = String(index);
  option.textContent = 'روز '+number.format(index+1)+' · '+day.city;
  return option;
 }));
 refresh();
}

get('guide-day').addEventListener('change',refresh);
document.addEventListener('hamsafar-active-day',event=>{
 const index = days.findIndex(day=>day.date === event.detail.date && day.city === event.detail.city);
 if (index < 0 || Number(get('guide-day').value) === index) return;
 get('guide-day').value = String(index);
 refresh();
});

get('guide-contact-form').addEventListener('submit',async event=>{
 event.preventDefault();
 if (!selected()) return;
 try{await verifyPaid();}catch(error){get('guide-status').textContent=error.message;return;}
 const name = get('guide-name').value.trim();
 const phoneInput = get('guide-phone').value.trim();
 const videoInput = get('guide-video').value.trim();
 const phone = contactNumbers(phoneInput);
 const video = meetingLink(videoInput);
 if ((phoneInput && !phone) || (videoInput && !video)) {
  get('guide-status').textContent = 'شمارهٔ تلفن معتبر یا لینک ویدئویی با https وارد کن.';
  return;
 }
 try {
  const contact = {name,phone,video};
  if (name || phone || video) localStorage.setItem(key(),JSON.stringify(contact));
  else localStorage.removeItem(key());
  updateContact(contact);
  get('guide-status').textContent = name || phone || video ? 'اطلاعات راهنما ذخیره شد.' : 'اطلاعات راهنما پاک شد.';
 } catch { get('guide-status').textContent = 'ذخیره روی این دستگاه ممکن نشد.'; }
});

get('guide-request').addEventListener('submit',async event=>{
 event.preventDefault();
 const day = selected();
 if (!day) return;
 try{
  const result=await subscriberTool({kind:'guide',details:{city:day.city,day:date.format(new Date(day.date+'T00:00:00Z')),travelers:number.format(Number(travelers)),kind:get('guide-kind').value,time:get('guide-time').value,length:get('guide-length').value,note:get('guide-note').value.trim()}});
  if(selected()!==day)return;
  get('guide-message').value=result.text;
  get('guide-draft').hidden=false;
  get('guide-status').textContent='متن آماده است و می‌توانی آن را برای راهنما بفرستی.';
 }catch(error){get('guide-status').textContent=error.message;}
});

get('guide-copy').addEventListener('click',async ()=>{
 const message = get('guide-message');
 try {
  if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(message.value);
  else { message.select(); if (!document.execCommand('copy')) throw new Error(); }
  get('guide-status').textContent = 'متن درخواست کپی شد.';
 } catch {
  message.select();
  get('guide-status').textContent = 'متن انتخاب شد. از منوی دستگاه آن را کپی کن.';
 }
});
get('guide-share').hidden = typeof navigator.share !== 'function';
get('guide-share').addEventListener('click',async ()=>{
 try { await navigator.share({text:get('guide-message').value}); }
 catch (error) { if (error.name !== 'AbortError') get('guide-status').textContent = 'اشتراک‌گذاری ممکن نشد. از کپی متن استفاده کن.'; }
});
