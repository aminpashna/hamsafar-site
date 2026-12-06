const get=id=>document.getElementById(id);
const number=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1});
const status=get('market-status');
function node(tag,value=''){
 const el=document.createElement(tag);
 el.textContent=value;
 return el;
}
async function api(path='',body){
 const response=await fetch('/api/guides'+path,body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {});
 const data=await response.json();
 if(!response.ok) throw Object.assign(new Error(data.error),{status:response.status});
 return data;
}
async function act(button,action,message){
 button.disabled=true;
 try{await action();await load();status.textContent=message;}
 catch(error){status.textContent=error.message;}
 finally{button.disabled=false;}
}
function details(route){
 const card=node('article');
 card.className='guide-card';
 card.append(node('h3',route.title),node('p',route.origin+' تا '+route.destination+' · '+route.name),
  node('p',route.plan),node('p','پشتیبانی راهنما · '+route.support));
 return card;
}
function routeCard(route){
 const card=details(route);
 const label=route.experienced?'تجربه‌شده و تأییدشده':route.traveled?'سابقهٔ سفر به گفتهٔ راهنما':'مسیر پیشنهادی';
 card.append(node('p',label+' · امتیاز مسیر '+(route.routeRating===null?'هنوز ثبت نشده':number.format(route.routeRating))+
  ' · امتیاز پشتیبانی '+(route.guideRating===null?'هنوز ثبت نشده':number.format(route.guideRating))));
 if(!route.mine){
  const button=node('button','انتخاب این مسیر');
  button.addEventListener('click',()=>act(button,()=>api('/select',{route:route.id}),'مسیر به سفرهای انتخاب‌شده اضافه شد.'));
  card.append(button);
 }
 return card;
}
function tripCard(trip){
 const card=details(trip);
 card.append(node('p','راه تماس راهنما · '+trip.contact));
 if(trip.finished){card.append(node('p','سفر تکمیل شد · مسیر '+number.format(trip.route_score)+' از ۵ · پشتیبانی '+number.format(trip.guide_score)+' از ۵'));return card;}
 const form=node('form');
 for(const [name,label] of [['routeScore','امتیاز مسیر'],['guideScore','امتیاز پشتیبانی']]){
  const wrap=node('label',label);
  const select=node('select');
  select.name=name;
  select.required=true;
  const placeholder=node('option','انتخاب امتیاز');
  placeholder.value='';
  select.append(placeholder);
  for(let i=1;i<=5;i++){const option=node('option',number.format(i)+' از ۵');option.value=String(i);select.append(option);}
  wrap.append(select);form.append(wrap);
 }
 const submit=node('button','ثبت تکمیل سفر و امتیازها');
 form.append(submit);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const data=new FormData(form);
  act(submit,()=>api('/complete',{trip:trip.id,routeScore:Number(data.get('routeScore')),guideScore:Number(data.get('guideScore'))}),'تکمیل سفر و هر دو امتیاز ثبت شد.');
 });
 card.append(form);return card;
}
async function load(){
 const {routes,trips,income}=await api();
 get('market-routes').replaceChildren(...(routes.length?routes.map(routeCard):[node('p','هنوز مسیری منتشر نشده است.')]));
 const upcoming=trips.filter(trip=>!trip.finished);
 const completed=trips.filter(trip=>trip.finished);
 get('market-trips').replaceChildren(...(upcoming.length?upcoming.map(tripCard):[node('p','هنوز سفری برای هماهنگی نداری.')]));
 get('market-completed').replaceChildren(...(completed.length?completed.map(tripCard):[node('p','هنوز سفر راهنمادار تکمیل‌شده‌ای ثبت نکرده‌ای.')]));
 get('market-income').textContent=number.format(income.completed)+' سفر تکمیل‌شده · '+number.format(income.total)+' تومان سهم ثبت‌شده';
}
if(window.HamsafarAndroid){get('app-web').hidden=false;}
else {
 get('guide-market').hidden=false;
 load().catch(error=>{
  status.textContent=error.message;
  if(error.status===401){
   const signin=get('market-signin');
   signin.querySelector('a').href='/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.search+location.hash);
   signin.hidden=false;
  }
 });
 const form=get('guide-publish');
 const params=new URLSearchParams(location.search);
 const kind=params.has('opportunity')?'opportunity':params.has('experience')?'experience':'route';
 if(kind==='experience'){
  form.closest('details').open=true;
  form.closest('details').querySelector('summary').textContent='ثبت پیش‌نویس تجربهٔ گردشگری';
 }
 if(kind==='opportunity'){
  const section=form.closest('details');
  section.open=true;
  section.querySelector('summary').textContent='خلق فرصت گردشگری';
  form.elements.title.placeholder='مثلاً گشت بازار و چشیدن غذاهای محلی';
  form.elements.plan.placeholder='مدت، ظرفیت پیشنهادی، محل شروع و مراحل فعالیت را بنویس.';
  form.elements.support.placeholder='بگو چه خدماتی ارائه می‌دهی و مسافر چطور با تو هماهنگ کند.';
  form.querySelector('button').textContent='ذخیرهٔ پیش‌نویس فرصت';
 }
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(form));
  act(form.querySelector('button'),async()=>{await api('',{...data,kind});location.href='./travel-partners.html#partner-review';},'پیش‌نویس ذخیره شد.');
 });
}
