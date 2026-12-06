import {suggestTrips,tripRequest} from './trip-request.mjs';
const form=document.getElementById('suggestion-form');
const status=document.getElementById('suggestion-status');
const results=document.getElementById('suggestion-results');
const modes={road:'جاده‌ای',plane:'هوایی',train:'ریلی'};
const number=new Intl.NumberFormat('fa-IR');
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});

function card(plan,trip){
 const article=node('article','','suggestion-card');
 const image=node('img');
 image.src='./photos/'+({کاشان:'group-kashan',شیراز:'group-shiraz',اصفهان:'group-isfahan',استانبول:'group-istanbul',چالوس:'group-chalus',یزد:'group-yazd'}[plan.destination]??'discover-nature')+'.webp';
 image.alt='';image.loading='lazy';
 const body=node('div','','suggestion-body');
 const list=node('ol');
 list.append(...plan.itinerary.map(day=>node('li',day)));
 const label=plan.destination+'، '+plan.country+' · '+modes[plan.transport]+' · '+number.format(Number(trip.days))+' روز';
 const details=node('details');
 details.append(node('summary',Number(trip.days)>14?'برنامهٔ مرحله‌به‌مرحله':'برنامهٔ روزبه‌روز'),list);
 body.append(node('h2',plan.title),node('p',label),node('p',plan.reason),
  node('p',number.format(plan.cost)+' میلیون تومان · برآورد کل گروه','suggestion-budget'),details);
 if(Number(trip.days)<=30){
  const link=node('a','باز کردن در برنامه‌ریز','road-cta');
  link.href='./?'+new URLSearchParams({experience:plan.title,origin:trip.origin,destination:plan.destination,stops:plan.itinerary.join('، ').slice(0,320),suggestedDate:trip.date,suggestedDays:trip.days,suggestedTravelers:trip.travelers,suggestedBudget:trip.budget,suggestedTransport:plan.transport});
  body.append(link);
 }
 article.append(image,body);
 return article;
}

function localSuggestions(trip){
 const notes=trip.notes??'';
 if(/فقط.*(?:هوایی|پرواز|هواپیما|ریلی|قطار|خارجی|خارج از کشور)|(?:بدون|نمی‌خواهم|نمیخوام).*?(?:جاده|ماشین|خودرو)/u.test(notes))return [];
 const end=new Date(Date.parse(trip.date)+(Number(trip.days)-1)*86400000).toISOString().slice(0,10);
 const {items}=suggestTrips(tripRequest({...trip,start:trip.date,end,transport:'road',tripType:'round'}));
 return items.map(place=>({title:'سفر به '+place.name,destination:place.name,country:'ایران',transport:'road',
  reason:[place.first,...place.reasons].filter(Boolean).join(' · '),cost:place.cost,
  itinerary:Number(trip.days)===1?['رفت، گشت در '+place.name+' و بازگشت']:['رفت و گشت در '+place.name,'ادامهٔ گردش و بازگشت به '+trip.origin]}));
}

form.addEventListener('submit',async event=>{
 event.preventDefault();
 const trip=Object.fromEntries(new FormData(form));
 const button=event.submitter;
 button.disabled=true;
 results.replaceChildren();
 status.textContent='همسفر در حال چیدن پیشنهادهاست…';
 try{
  const response=await fetch('/api/trip-suggestions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(trip),signal:AbortSignal.timeout(29000)});
  const data=await response.json();
  if(!response.ok)throw Error(data.error);
  const plans=data.source==='local'?localSuggestions(trip):data.plans;
  results.replaceChildren(...plans.map(plan=>card(plan,trip)));
  status.textContent=plans.length?number.format(plans.length)+' پیشنهاد سفر · هزینه‌ها تقریبی‌اند و بلیت و شرایط ورود باید بررسی شوند.':data.note||'پیشنهادی متناسب با این شرایط پیدا نشد.';
 }catch(error){status.textContent=error.name==='TimeoutError'?'آماده‌کردن پیشنهادها طول کشید. دوباره تلاش کن.':error.message;}
 finally{button.disabled=false;}
});
