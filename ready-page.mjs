import {packages,services,packageSchedule,readyKey} from './ready-trips.mjs';
import {clockLabel} from './travel-guide.mjs';
const get = id=>document.getElementById(id);
const form = get('ready-form');
const dateFormat = new Intl.DateTimeFormat('fa-IR',{dateStyle:'long',timeZone:'UTC'});
const number = new Intl.NumberFormat('fa-IR');
let selected = '';
let latestDraft;

function node(tag,text='') {
 const result = document.createElement(tag);
 result.textContent = text;
 return result;
}

function select(id,restore) {
 selected = id;
 const trip = packages[id];
 get('package-title').textContent = trip.title;
 get('package-desc').textContent = trip.description;
 for (const checkbox of form.querySelectorAll('[name=service]')) {
  checkbox.checked = restore ? restore.chosen.includes(checkbox.value) : ['stay','meal'].includes(checkbox.value) || (checkbox.value === 'guide' && id === 'heritage');
 }
 if (restore) {
  get('ready-date').value = restore.date;
  get('ready-people').value = restore.people;
  get('ready-budget').value = restore.budget;
  get('ready-note').value = restore.note;
 }
 updateSchedule();
 get('ready-detail').hidden = false;
 document.dispatchEvent(new CustomEvent('hamsafar-ready-selected',{detail:{id:selected}}));
 get('ready-draft').hidden = true;
 get('ready-status').textContent = '';
 get('ready-detail').scrollIntoView({block:'start'});
}

function selection() {
 return [...form.querySelectorAll('[name=service]:checked')].map(input=>input.value);
}

function updateSchedule() {
 get('package-days').replaceChildren(...[0,1].map(day=>{
  const card = node('article');card.id='ready-day-'+day;
  const list = node('ul');
  for (const row of packageSchedule(selected,day,selection())) list.append(node('li',clockLabel(row.minute)+' · '+row.title));
  card.append(node('h3',day ? 'روز دوم' : 'روز اول'),list);
  return card;
 }));
}

get('ready-cards').replaceChildren(...Object.entries(packages).map(([id,trip])=>{
 const card = node('article');
 const open = node('button','دیدن برنامه');
 open.type = 'button';
 open.setAttribute('aria-label','دیدن برنامهٔ '+trip.title);
 open.addEventListener('click',()=>select(id));
 card.append(node('span',trip.tag),node('h3',trip.title),node('p',trip.description),open);
 return card;
}));

try {
 const saved = JSON.parse(localStorage.getItem(readyKey));
 if (saved && Object.hasOwn(packages,saved.id) && Array.isArray(saved.chosen)) select(saved.id,saved);
} catch {}

form.addEventListener('input',()=>{
 get('ready-draft').hidden = true;
 get('ready-status').textContent = '';
 updateSchedule();
});

form.addEventListener('submit',event=>{
 event.preventDefault();
 const draft = {id:selected,date:get('ready-date').value,people:get('ready-people').value,
  budget:get('ready-budget').value,note:get('ready-note').value.trim(),chosen:selection()};
 if (!draft.chosen.length) {
  get('ready-status').textContent = 'حداقل یک خدمت را برای هماهنگی انتخاب کن.';
  return;
 }
 const trip = packages[selected];
 get('ready-message').value = [
  'سلام، لطفاً برای بستهٔ «'+trip.title+'» از تهران به کاشان، دو روز و یک شب هماهنگی کنید.',
  dateFormat.format(new Date(draft.date+'T00:00:00Z'))+' · '+number.format(Number(draft.people))+' نفر',
  'خدمات درخواستی: '+draft.chosen.map(id=>services[id]).join('، '),
  draft.budget && 'بودجهٔ پیشنهادی گروه: '+number.format(Number(draft.budget))+' میلیون تومان',
  draft.note && 'توضیحات: '+draft.note,
  'لطفاً ظرفیت، قیمت نهایی و شرایط لغو را پیش از پرداخت اعلام کنید.'
 ].filter(Boolean).join('\n');
 get('ready-draft').hidden = false;
 get('ready-status').textContent = 'درخواست آماده است. برای هماهنگی می‌توانی متن را برای تأمین‌کننده بفرستی.';
 latestDraft = draft;
 try { localStorage.setItem(readyKey,JSON.stringify(draft)); } catch {}
});

get('ready-load').addEventListener('click',event=>{
 try { sessionStorage.setItem('hamsafar-open-ready',JSON.stringify(latestDraft)); }
 catch {
  event.preventDefault();
  get('ready-status').textContent = 'باز کردن برنامه ممکن نشد. متن درخواست را کپی کن.';
 }
});
get('ready-copy').addEventListener('click',async ()=>{
 const message = get('ready-message');
 try { await navigator.clipboard.writeText(message.value); get('ready-status').textContent = 'درخواست کپی شد.'; }
 catch { message.select(); get('ready-status').textContent = 'متن انتخاب شد. از منوی دستگاه کپی‌اش کن.'; }
});
get('ready-share').hidden = typeof navigator.share !== 'function';
get('ready-share').addEventListener('click',async ()=>{
 try { await navigator.share({text:get('ready-message').value}); }
 catch (error) { if (error.name !== 'AbortError') get('ready-status').textContent = 'اشتراک‌گذاری ممکن نشد. متن را کپی کن.'; }
});
