import {normalize} from './planner.mjs';

const get = id => document.getElementById(id);
const key = 'raftani-companion-v1';
const steps = [
 {field:'name', label:'اسم', question:'دوست داری چی صدات کنم؟', options:[]},
 {field:'group', label:'همراهان', question:'معمولاً با کی سفر می‌ری؟', choices:{family:'با خانواده',friends:'با دوستان',couple:'دونفره',solo:'تنهایی'}},
 {field:'mood', label:'حال‌وهوای سفر', question:'چه جور مقصدی بیشتر به دلت می‌شینه؟', choices:{quiet:'آرام و خلوت',nature:'طبیعت‌گردی',history:'گردش تاریخی',any:'فرقی نداره'}},
 {field:'days', label:'مدت سفر', question:'معمولاً چقدر وقت داری؟', choices:{1:'یک روز',2:'دو روز و یک شب'}},
 {field:'budget', label:'بودجهٔ کل گروه', question:'برای کل گروه چند میلیون تومان در نظر می‌گیری؟', options:['۵','۸','۱۲','بدون محدودیت']},
 {field:'near', label:'مسافت', question:'ترجیح می‌دی مسیر کوتاه باشه؟', choices:{yes:'نزدیک‌تر باشه',no:'فرقی نداره'}}
];
let profile = {};
let index = 0;
let saved = false;
const chat = get('chat');
const form = get('chat-form');
const input = get('chat-input');
const options = get('chat-options');
const status = get('profile-status');

function message(value, mine = false) {
 const item = document.createElement('li');
 item.textContent = value;
 if (mine) item.className = 'mine';
 chat.append(item);
 chat.scrollTop = chat.scrollHeight;
}

function decode(step, text) {
 const clean = normalize(text.trim());
 if (step.choices) {
  const exact = Object.entries(step.choices).find(([, label]) => normalize(label) === clean);
  if (exact) return exact[0];
  const patterns = {
   group:{family:/خانواد|بچه|همسر و/,friends:/دوست|رفیق/,couple:/دونفر|دو نفر|همسر/,solo:/تنها/},
   mood:{quiet:/خلوت|آرام/,nature:/جنگل|طبیعت|کوه|دریا/,history:/تاریخ|موزه/,any:/تفاوت|فرقی/},
   days:{1:/^(1|یه روز|یک روزه)$/,2:/^(2|دو روز|دو روزه|یک شب)$/},
   near:{yes:/^آره$|^بله$|نزدیک|کوتاه/,no:/^نه$|^خیر$|فرقی|مهم نیست/}
  };
  return Object.entries(patterns[step.field]).find(([, pattern]) => pattern.test(clean))?.[0];
 }
 if (step.field === 'name') return clean && text.trim().slice(0,45);
 if (/^(بدون محدودیت|نمی دانم|نمی دونم)$/.test(clean)) return '';
 const match = clean.match(/^(\d+(?:\.\d+)?)\s*(?:میلیون(?: تومان)?)?$/);
 if (match && Number(match[1]) > 0 && Number.isFinite(Number(match[1]))) return match[1];
}

function show() {
 const step = steps[index];
 form.hidden = !step;
 get('profile').hidden = Boolean(step);
 options.replaceChildren();
 if (!step) {
  const summary = get('profile-summary');
  summary.replaceChildren();
  for (const item of steps) {
   const label = document.createElement('dt');
   const value = document.createElement('dd');
   label.textContent = item.label;
   value.textContent = item.choices?.[profile[item.field]] ?? profile[item.field];
   if (item.field === 'budget') value.textContent = profile.budget ? new Intl.NumberFormat('fa-IR').format(Number(profile.budget)) + ' میلیون تومان' : 'بدون محدودیت';
   summary.append(label,value);
  }
  get('save-profile').hidden = saved;
  return;
 }
 message(step.question);
 for (const label of Object.values(step.choices ?? step.options)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => answer(label));
  options.append(button);
 }
}

function answer(text) {
 const step = steps[index];
 if (!step) return;
 const value = decode(step,text);
 if (value === undefined || (step.field === 'name' && !value)) {
  status.textContent = step.field === 'budget' ? 'بودجه را مثل «۸» یا «۸٫۵ میلیون» بنویس.' : 'یکی از گزینه‌ها را بزن یا جواب کوتاه‌تری بنویس.';
  return;
 }
 status.textContent = '';
 input.value = '';
 message(text,true);
 profile[step.field] = value;
 index++;
 if (index === steps.length) message(profile.name + '، حالا می‌تونم با سلیقهٔ تو پیشنهاد سفر بدم.');
 show();
}

form.addEventListener('submit', event => {
 event.preventDefault();
 answer(input.value);
});

get('use-profile').addEventListener('click', () => {
 sessionStorage.setItem('hamsafar-trip-profile',JSON.stringify(profile));
 location.href = './index.html';
});

get('save-profile').addEventListener('click', () => {
 try {
  localStorage.setItem(key,JSON.stringify(profile));
  window.dispatchEvent(new Event("raftani-profile-updated"));
  saved = true;
  status.textContent = 'پروفایل در همین مرورگر ذخیره شد.';
  show();
 } catch {
  status.textContent = 'این مرورگر اجازهٔ ذخیره‌کردن نداد.';
 }
});

function restart() {
 index = 0;
 chat.replaceChildren();
 input.value = '';
 status.textContent = '';
 show();
 input.focus();
}

get('edit-profile').addEventListener('click', () => {
 saved = false;
 restart();
});

get('forget-profile').addEventListener('click', () => {
 try {
  localStorage.removeItem(key);
  window.dispatchEvent(new Event("raftani-profile-updated"));
 } catch {
  status.textContent = 'پاک‌کردن پروفایل ذخیره‌شده در این مرورگر ممکن نشد.';
  return;
 }
 profile = {};
 saved = false;
 restart();
 status.textContent = 'پروفایل پاک شد.';
});

try {
 const old = JSON.parse(localStorage.getItem(key));
 if (old && steps.every(step => typeof old[step.field] === 'string' && (!step.choices || Object.hasOwn(step.choices,old[step.field])))) {
  profile = old;
  index = steps.length;
  saved = true;
  message('خوش برگشتی ' + profile.name + '!');
 }
} catch {}
show();
