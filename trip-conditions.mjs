import {conditionContext,weatherLabel,weatherAdvice,trafficSummary} from './trip-conditions-core.mjs';
const el=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const fa=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:0});
const clock=value=>Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit'}).format(new Date(value)):'نامشخص';
export function createTripConditions(){
 const panel=el('details','','trip-conditions');panel.open=true;panel.hidden=true;
 const summary=el('summary','آب‌وهوا و وضعیت جاده');panel.append(summary);
 const content=el('div','','trip-conditions-body'),header=el('div','','trip-conditions-actions');
 const scope=el('span'),refresh=el('button','به‌روزرسانی');refresh.type='button';header.append(scope,refresh);
 const cards=el('div','','trip-weather-cards'),advice=el('p','','trip-weather-advice'),road=el('p','','trip-road-summary'),meta=el('p','','trip-weather-meta');
 advice.setAttribute('role','status');
 const sources=el('small','','trip-weather-sources'),met=el('a','هوا: MET Norway');met.href='https://www.met.no/en';met.target='_blank';met.rel='noopener';
 const roads=el('a','وضعیت رسمی راه‌ها: ۱۴۱');roads.href='https://141.ir/';roads.target='_blank';roads.rel='noopener';
 sources.append(met,el('span',' · CC BY 4.0 · '),roads);
 const note=el('small','هوا، پیش‌بینی ساعت‌های نزدیک در نقاط بررسی‌شده است؛ تأیید بازبودن جاده یا نبود حادثه نیست.','trip-weather-note');
 content.append(header,cards,advice,road,meta,note,sources);panel.append(content);
 let context={samples:[]},visible=false,revision=0,controller=null,pending=false,points=[],checkedAt=0,key='',lastRequest=0,timer,requestError='';
 function draw(){
  cards.replaceChildren();
  for(const sample of context.samples.filter(s=>s.role!=='route')){
   const card=el('article','','trip-weather-card'),weather=points.find(p=>p.point?.join(',')===sample.point.join(','));
   card.dataset.weatherResult=weather?.reason??weather?.state??'loading';
   card.append(el('small',sample.role==='origin'?'مبدأ':'مقصد'),el('strong',sample.label));
   if(weather?.state==='ready'){
    const label=weatherLabel(weather.symbol);card.append(el('div',label.icon+' '+fa.format(weather.temperature)+'°','trip-weather-temperature'),el('span',label.text));
    card.append(el('small','باد '+(Number.isFinite(weather.windKmh)?fa.format(weather.windKmh)+' کیلومتر/ساعت':'نامشخص')));
   }else card.append(el('span',pending?'در حال دریافت…':weather?.reason==='FORECAST_TIME'?'پیش‌بینی تازه در دسترس نیست':weather?.reason?.startsWith('HTTP_')?'سرویس هواشناسی پاسخ نداد ('+fa.format(Number(weather.reason.slice(5)))+')':'اطلاعات در دسترس نیست'));
   cards.append(card);
  }
  const overall=weatherAdvice(points,context.samples.length),adviceText=pending&&!points.length?'در حال بررسی پیش‌بینی هوا…':requestError||overall.text;
  const existingText=[...advice.childNodes].filter(n=>n.nodeType!==1||!n.hasAttribute('data-message-dismiss')).map(n=>n.textContent).join('');
  if(existingText!==adviceText)advice.textContent=adviceText;advice.dataset.level=overall.level;
  const traffic=trafficSummary(context.route,{live:context.live});road.textContent='وضعیت جاده · '+traffic.text;road.dataset.level=traffic.level;
  if(traffic.updatedAt)road.textContent+=' ('+clock(new Date(traffic.updatedAt).toISOString())+')';
  const ready=points.filter(p=>p.state==='ready'),valid=ready.map(p=>Date.parse(p.validAt)).filter(Number.isFinite),models=ready.map(p=>Date.parse(p.modelUpdatedAt)).filter(Number.isFinite);
  meta.textContent=checkedAt?'بررسی: '+clock(new Date(checkedAt).toISOString())+(valid.length?' · زمان پیش‌بینی: '+clock(new Date(Math.min(...valid)).toISOString()):'')+(models.length?' · مدل: '+new Intl.DateTimeFormat('fa-IR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(Math.min(...models)):'')+(context.samples.some(s=>s.role==='route')?' · شامل نمونه‌های میانی مسیر':' · فقط مبدأ و مقصد'):'';
  scope.textContent=context.scope??'';refresh.disabled=pending;
 }
 async function load(force=false){
  if(!visible||!panel.open||!context.samples.length||pending||!force&&Date.now()-lastRequest<300000)return;
  const current=++revision,requested=context.samples.map(s=>s.point);controller?.abort();const requestController=new AbortController();controller=requestController;lastRequest=Date.now();pending=true;requestError='';draw();
  const timeout=setTimeout(()=>requestController.abort(),14000);
  try{
   const response=await fetch('/api/trip-weather',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({points:requested}),cache:'no-store',signal:requestController.signal});
   if(!response.ok){if(current===revision)requestError='دریافت اطلاعات هوا با خطای '+fa.format(response.status)+' متوقف شد؛ دوباره تلاش کن.';throw Error('Weather unavailable');}const data=await response.json();
   if(current!==revision)return;points=Array.isArray(data.points)?data.points:[];checkedAt=Number.isFinite(data.checkedAt)?data.checkedAt:Date.now();
  }catch{if(current!==revision)return;points=[];checkedAt=Date.now();}
  finally{clearTimeout(timeout);if(current===revision){pending=false;draw();}}
 }
 function schedule(){clearTimeout(timer);if(visible&&panel.open)timer=setTimeout(()=>{void load();schedule();},60000);}
 refresh.addEventListener('click',()=>void load(true));
 panel.addEventListener('toggle',()=>{if(panel.open)void load();schedule();});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&visible){draw();void load();}});
 return {panel,setContext(options){
  const next=conditionContext(options);next.live=!!options.live;
  const nextKey=JSON.stringify(next.samples);
  context=next;panel.hidden=!next.samples.length;
  if(key!==nextKey){key=nextKey;revision++;controller?.abort();pending=false;points=[];checkedAt=0;lastRequest=0;requestError='';}
  draw();void load();
 },setVisible(value){visible=!!value;draw();if(visible)void load();schedule();}};
}
