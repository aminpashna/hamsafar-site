const form=document.getElementById('rated-restaurant-search');
const region=document.getElementById('rated-restaurant-results');
const list=document.getElementById('rated-restaurant-list');
const status=document.getElementById('rated-restaurant-status');
const submit=form.querySelector('button[type=submit]');
const digit=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2});
function node(tag,text){const a=document.createElement(tag);if(text)a.textContent=text;return a;}
function external(label,url){
 const a=node('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function safeURL(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
}
function updateMode(){
 const road=form.elements.mode.value==='road';
 document.getElementById('rated-city-fields').hidden=road;
 document.getElementById('rated-road-fields').hidden=!road;
 for(const field of ['city','origin','destination']){
  form.elements[field].disabled=field==='city'?road:!road;
  form.elements[field].required=!form.elements[field].disabled;
 }
}
form.elements.mode.addEventListener('change',updateMode);
updateMode();
function resultCard(place){
 const row=node('li'),title=node('h3',place.name);
 const score=node('p','امتیاز '+digit.format(place.rating)+' از ۵'+(Number.isFinite(place.ratingCount)?' · '+digit.format(place.ratingCount)+' نظر':''));
 const attributions=node('div');
 for(const provider of place.attributions??[]){
  if(!provider.name)continue;
  const href=safeURL(provider.url);
  attributions.append(href?external(provider.name,href):node('span',provider.name));
 }
 row.append(title,score);
 if(place.address)row.append(node('p',place.address));
 const maps=safeURL(place.url)||'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:place.name,query_place_id:place.id});
 row.append(external('مشاهده در Google Maps',maps));
 if(attributions.childElementCount){attributions.className='rated-attributions';row.append(attributions);}
 return row;
}
form.addEventListener('submit',async e=>{
 e.preventDefault();
 if(submit.disabled||!form.reportValidity())return;
 submit.disabled=true;
 status.textContent='در حال دریافت نتیجه‌های زنده از گوگل…';
 list.replaceChildren();region.hidden=true;
 const body=Object.fromEntries(new FormData(form));
 try{
  const r=await fetch('./api/maps/rated-restaurants',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(32000)});
  if(r.status===401){
   status.textContent='برای جست‌وجوی زنده وارد حساب همسفر شو. ';
   const signin=node('a','ورود به حساب همسفر');
   signin.href='/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.search+'#rated-restaurants');
   status.append(signin);return;
  }
  const data=await r.json();
  if(!r.ok)throw Error(data.error||'گوگل پاسخ نداد.');
  const places=(Array.isArray(data.places)?data.places:[]).filter(p=>p.name&&p.rating>4.5&&p.rating<=5);
  if(!places.length){status.textContent='در این جست‌وجو گوگل رستورانِ بالاتر از ۴٫۵ پیدا نکرد. این به معنی نبود رستوران در منطقه نیست.';return;}
  list.replaceChildren(...places.map(resultCard));region.hidden=false;
  status.textContent=digit.format(places.length)+' نتیجه از گوگل. '+(body.mode==='road'?'قبل از حرکت، فاصلهٔ رستوران تا مسیر را بررسی کن.':'نتیجه‌ها فهرست کامل شهر نیستند.');
 }catch(error){status.textContent=error.name==='TimeoutError'?'دریافت نتیجه از گوگل طول کشید. دوباره تلاش کن.':error.message==='Failed to fetch'?'دریافت نتیجه از گوگل ممکن نشد.':error.message;}
 finally{submit.disabled=false;}
});
if(location.hash==='#rated-restaurants')document.getElementById('rated-restaurants').open=true;
