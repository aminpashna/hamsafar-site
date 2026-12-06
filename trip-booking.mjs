import {subscriberTool} from './membership.mjs';
import {creditURL} from './travel-credit-core.mjs';
const get = id=>document.getElementById(id);
import {services} from './ready-trips.mjs';

const labels = {...services,stay:'اقامت',meal:'میز رستوران'};
const date = new Intl.DateTimeFormat('fa-IR',{dateStyle:'long',timeZone:'UTC'});
const number = new Intl.NumberFormat('fa-IR');
let trip;

export function bookingOptions(plan,all,chosen = []) {
 return Object.keys(labels).filter(id=>id!=='stay' || plan.some(day=>day.night))
  .map(id=>({id,label:labels[id],checked:all || chosen.includes(id)}));
}

export function bookingText({title,plan,travelers,budget,notes},selected) {
 const days = plan.map(day=>date.format(new Date(day.date+'T00:00:00Z'))+' · '+day.city+
  (day.returnTo ? ' و بازگشت به '+day.returnTo : ''));
 return ['سلام، برای هماهنگی «'+title+'» درخواست دارم.',
  number.format(Number(travelers))+' نفر',...days,
  'خدمات درخواستی: '+selected.map(id=>labels[id]).join('، '),
  budget ? 'بودجهٔ کل پیشنهادی: '+number.format(budget)+' میلیون تومان' : '',
  notes ? 'توضیحات: '+notes : '',
  'لطفاً ظرفیت، مبلغ نهایی و شرایط لغو را اعلام کنید.'
 ].filter(Boolean).join('\n');
}

function clearDraft() {
 get('trip-booking-draft').hidden = true;
 get('trip-booking-status').textContent = '';
 get('travel-service-status').textContent = '';
}

export function setTripBooking(data) {
 trip = data;
 if(get('booking-credit-link'))get('booking-credit-link').href=creditURL((Number(data.budget)||24)*1000000,data.title);
 clearDraft();
 get('trip-booking').open = false;
 for(const input of document.querySelectorAll('[data-travel-service]')) input.checked=data.all || data.chosen.includes(input.value);
 get('trip-booking-options').replaceChildren(...bookingOptions(data.plan,data.all,data.chosen).map(({id,label,checked})=>{
  const wrapper = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.name = 'service';
  input.value = id;
  input.checked = checked;
  wrapper.append(input,' '+label);
  return wrapper;
 }));
}

get('trip-booking-form').addEventListener('input',clearDraft);
get('trip-booking-form').addEventListener('submit',async event=>{
 event.preventDefault();
 if (!trip) return;
 const selected = new FormData(event.currentTarget).getAll('service');
 if (!selected.length) {
  get('trip-booking-status').textContent = 'برای درخواست رزرو حداقل یک خدمت انتخاب کن. می‌توانی بدون رزرو هم سفر را شروع کنی.';
  return;
 }
 const current=trip;
 try{
  const result=await subscriberTool({kind:'booking',trip:current,selected});
  if(trip!==current)return;
  get('trip-booking-text').value=result.text;
  get('trip-booking-draft').hidden=false;
  get('trip-booking-status').textContent='پیش‌نویس آماده شد؛ رزرو نهایی پس از تأیید تأمین‌کننده است.';
 }catch(error){get('trip-booking-status').textContent=error.message;}
});

get('trip-booking-copy').addEventListener('click',async ()=>{
 const message = get('trip-booking-text');
 try {
  await navigator.clipboard.writeText(message.value);
  get('trip-booking-status').textContent = 'متن درخواست کپی شد.';
 } catch {
  message.select();
  get('trip-booking-status').textContent = 'متن انتخاب شد. می‌توانی از منوی دستگاه آن را کپی کنی.';
 }
});

get('trip-booking-share').hidden = typeof navigator.share !== 'function';
get('trip-booking-share').addEventListener('click',async ()=>{
 try { await navigator.share({text:get('trip-booking-text').value}); }
 catch (error) {
  if (error.name !== 'AbortError') get('trip-booking-status').textContent = 'اشتراک‌گذاری ممکن نشد. متن را کپی کن.';
 }
});

// Both service entry points edit the same request so selections never drift.
function bookingCheckbox(id) {
 return [...get('trip-booking-options').querySelectorAll('input')].find(input=>input.value===id);
}
for(const input of document.querySelectorAll('[data-travel-service]')) input.addEventListener('change',()=>{
 const matching=bookingCheckbox(input.value);
 if(matching) matching.checked=input.checked;
 clearDraft();
});
get('trip-booking-options').addEventListener('change',()=>{
 for(const input of document.querySelectorAll('[data-travel-service]')) input.checked=bookingCheckbox(input.value)?.checked??false;
});
get('travel-service-request').addEventListener('click',()=>{
 if(!trip) return;
 const selected=[...document.querySelectorAll('[data-travel-service]:checked')];
 if(!selected.length) {get('travel-service-status').textContent='حداقل یک خدمت انتخاب کن.';return;}
 get('trip-booking').open=true;
 get('trip-booking-form').requestSubmit();
 get('trip-booking').scrollIntoView({block:'nearest'});
});
