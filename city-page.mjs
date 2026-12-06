import {savePlannerSession} from './planner-sessions.mjs';
import {tripRequest} from './trip-request.mjs';
import {readCityRequest,cityPlans,nextCityDate} from './city-plan.mjs';
import {clockLabel,mapSearch} from './travel-guide.mjs';

const get = id=>document.getElementById(id);
const number = new Intl.NumberFormat('fa-IR');
const date = new Intl.DateTimeFormat('fa-IR',{dateStyle:'long',timeZone:'UTC'});
let plans = [];
let current = 0;
let duration = 0;
let travelDate = '';
let city = 'تهران';
let intent = [];
const groups = {couple:'گردش دونفره',family:'گردش خانوادگی',children:'گردش همراه کودک'};

function element(tag,text) {
 const node = document.createElement(tag);
 node.textContent = text;
 return node;
}

function render() {
 get('city-go-status').textContent='';
 const {district,items,free,missing,description} = plans[current];
 get('city-title').textContent = 'گردش در '+district+'، '+city;
 const when = travelDate ? date.format(new Date(travelDate+'T00:00:00Z'))+' · ' : '';
 get('city-summary').textContent = when+number.format(duration)+' دقیقه وقت کل'+(free ? ' · '+number.format(free)+' دقیقه زمان آزاد' : '');
 get('city-intent').textContent = intent.join(' · ');
 get('city-description').textContent = description ?? '';
 get('city-description').hidden = !description;
 get('city-missing').textContent = missing.length ? 'در این برنامه جا نشد: '+missing.join('، ') : '';
 get('city-timeline').replaceChildren(...items.map(item=>{
  const row = element('li','');
  const heading = element('strong',item.name);
  const hours = element('span',clockLabel(item.start)+' تا '+clockLabel(item.end));
  const category = element('p',item.category+' · '+number.format(item.end-item.start)+' دقیقه');
  if(item.note) category.append(element('small',item.note));
  row.append(hours,heading,category);
  if (item.category !== 'جابه‌جایی') {
   const map = element('a','باز کردن روی نقشه');
   map.href = mapSearch(item.name+'، '+city);
   map.target = '_blank';
   map.rel = 'noopener';
   row.append(map);
  }
  return row;
 }));
 get('city-alternative').hidden = plans.length<2;
 get('city-result').hidden = false;
 document.dispatchEvent(new CustomEvent('hamsafar-city-plan-ready',{detail:{city,date:travelDate,items}}));
 get('city-result').scrollIntoView({block:'start'});
}

get('city-go').addEventListener('click',()=>{
 const selected=plans[current];
 if(!selected?.items.length)return;
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const date=travelDate||today;
 const input={origin:city,destination:city,start:date,end:date,travelers:'1',destinationDays:'1',
  departure:get('city-start').value,transport:'road',tripType:'oneway',lodging:'هر نوع اقامتگاه'};
 const entries=selected.items.map(item=>{
  const transfer=item.category==='جابه‌جایی';
  return {kind:transfer?'rest':/غذا|ناهار|رستوران|خوراک|شام|کافه/u.test(item.category)?'meal':'visit',
   title:item.name+(item.note?' · '+item.note:''),minute:item.start,length:item.end-item.start,
   map:transfer?null:item.name+'، '+city};
 });
 const id=crypto.randomUUID();
 try{
  savePlannerSession({id,title:get('city-title').textContent,input,data:input,request:tripRequest(input),
   plan:[{date,from:city,city}],sharedEntries:[entries],budget:0,road:true,cityOuting:true});
 }catch{
  get('city-go-status').textContent='گردش برای شروع زنده ذخیره نشد. فضای مرورگر را بررسی کن.';
  return;
 }
 location.href='./index.html?'+new URLSearchParams({resume:id,liveDay:'0'});
});

get('city-form').addEventListener('submit',async event=>{
 event.preventDefault();
 const prompt = get('city-prompt').value.trim();
 const request = readCityRequest(prompt);
 intent = [groups[request.group],request.party ? number.format(request.party)+' نفر' : '',request.quiet ? 'حال‌وهوای آرام' : '',...request.liked].filter(Boolean);
 duration = request.duration ?? Number(get('city-duration').value);
 travelDate = get('city-date').value || nextCityDate(request.weekday);
 const [hour,minute] = get('city-start').value.split(':').map(Number);
 get('city-result').hidden = true;
 if (duration<30 || duration>480) {
  get('city-status').textContent = 'مدت گردش را بین ۳۰ دقیقه تا ۸ ساعت وارد کن.';
  return;
 }
 if (hour*60+minute+duration>1440) {
  get('city-status').textContent = 'برای گردش در همان روز، ساعت شروع را جلوتر یا مدت را کوتاه‌تر کن.';
  return;
 }
 city = get('city-choice').value.trim();
 if(!city){get('city-status').textContent='نام شهر را وارد کن.';return;}
 plans = cityPlans({...request,city,time:get('city-start').value,duration});
 let notice='';
 if(!window.HamsafarAndroid) {
  const form=get('city-form'), fields=[...form.elements].filter(field=>!field.disabled);
  const knownPlaces=[...new Set(plans.flatMap(plan=>plan.items.filter(item=>item.category!=='جابه‌جایی').map(item=>item.name)))];
  fields.forEach(field=>{field.disabled=true;});
  get('city-status').textContent='در حال چیدن برنامه با توجه به درخواستت…';
  try{
   const response=await fetch('/api/city-plan',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({prompt:prompt||'یک برنامهٔ گردش شهری متناسب با تاریخ، ساعت شروع و مدت انتخابی پیشنهاد بده.',city,time:get('city-start').value,date:travelDate,duration,knownPlaces}),
    signal:AbortSignal.timeout(28000)
   });
   const result=await response.json();
   if(!response.ok) throw Error(result.error);
   if(result.source!=='local'){
    plans=result.plans;
    city=result.city;
    intent=[result.intent].filter(Boolean);
   }
  }catch(error){
   notice=(error.message==='Failed to fetch'||error.name==='TimeoutError'?'اتصال به برنامه‌ریز هوشمند برقرار نشد.':error.message||'اتصال به برنامه‌ریز هوشمند برقرار نشد.');
  }finally{
   fields.forEach(field=>{field.disabled=false;});
  }
 } else {
  notice='برای برنامه‌ریزی هوشمند، همین بخش را در نسخهٔ آنلاین باز کن.';
 }
 if (!plans.length) {
  get('city-status').textContent = notice || 'در این محدوده گزینهٔ ثبت‌شده‌ای پیدا نشد.';
  return;
 }
 get('city-status').textContent = notice ? notice+' برنامهٔ محلی همسفر نمایش داده شد.' : '';
 current = 0;
 render();
});

get('city-choice').addEventListener('change',()=>{get('city-result').hidden = true; get('city-status').textContent = '';});

get('city-alternative').addEventListener('click',()=>{
 current = (current+1)%plans.length;
 render();
});

const experience=new URLSearchParams(location.search);
if(experience.has('experience')){
 const place=experience.get('destination')??'';
 const prompt=get('city-prompt');
 prompt.value=('گردش در '+place+' با الهام از «'+experience.get('experience')+'». توقف‌ها: '+(experience.get('stops')??'')+(experience.has('preference')?' · '+experience.get('preference'):'')).slice(0,prompt.maxLength>0?prompt.maxLength:400);
 requestAnimationFrame(()=>get('city-form').scrollIntoView({block:'start'}));
}
