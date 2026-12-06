import {readDailyRoute,setDailyRoutePlace,distributeRouteTimes,dailyRouteStages,applyDailyRoute,routeMapPoints,dailyRouteRequest,routeClock,routeMinute} from './daily-route-core.mjs';
import {openGooglePlaces} from './google-places.mjs';
import {mapsAPI} from './google-maps-client.mjs';
import {roadGeometry} from './road-geometry.mjs';
import {cityPoint} from './map-data.mjs';
const nf=new Intl.NumberFormat('fa-IR');
const n=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const button=(text,action,cls='')=>{const b=n('button',text,cls);b.type='button';b.addEventListener('click',action);return b;};
export function openDailyRoute({draft,date,saveDraft,render,root}){
 const route=readDailyRoute(draft,date),focus=document.activeElement,box=n('dialog','','daily-route-dialog'),header=n('header'),body=n('div','','daily-route-body'),form=n('div','','daily-route-form'),mapPanel=n('section','','daily-route-map-panel'),mapNode=n('div','','daily-route-map'),mapStatus=n('p','یک نقطه را برای انتخاب روی نقشه مشخص کن.'),status=n('p','','daily-route-status'),footer=n('footer');
 if(route.transport==='ship')route.transport='ferry';
 let selected=0,dirty=false,revision=0,request=null,leaflet=null,layer=null,line=null;
 box.setAttribute('aria-label','مسیر روز');box.dir='rtl';mapStatus.setAttribute('role','status');status.setAttribute('role','status');
 const close=()=>{if(!dirty){box.close();return;}status.replaceChildren(n('span','تغییرات مسیر هنوز اعمال نشده‌اند. '),button('نادیده گرفتن تغییرات',()=>box.close()),button('ادامهٔ ویرایش',()=>status.replaceChildren()));};
 const cross=button('×',close,'daily-route-close');cross.setAttribute('aria-label','بستن مسیر روز');header.append(n('h2','مسیر روز · '+date),cross);mapPanel.append(n('strong','مبدأ، مقصد و توقف‌ها روی نقشه'),mapStatus,mapNode);body.append(form,mapPanel);footer.append(status,button('بررسی و اعمال مسیر روز',()=>{
  if(![...form.querySelectorAll('input,textarea')].every(e=>e.reportValidity()))return;
  try{const stages=dailyRouteStages(route),review=n('dialog','','daily-route-review');review.setAttribute('aria-label','بررسی مسیر روز');review.append(n('h3',route.nodes[0].label+' تا '+route.nodes.at(-1).label));
   const list=n('ol');for(const stop of stages)list.append(n('li',stop.time+' تا '+stop.endTime+(stop.endDayOffset?' · روز بعد':'')+' · '+stop.place+(stop.notes?' · '+stop.notes:'')));review.append(list,n('p','فقط بخش‌های همین مسیر جایگزین می‌شوند؛ فعالیت‌ها و رزروهای دیگر این روز حفظ می‌شوند. ساعت‌ها برنامهٔ دستی شما هستند.'));
   const feedback=n('p');feedback.setAttribute('role','status');review.append(feedback,button('تأیید و اعمال',()=>{
    const before=structuredClone(draft);try{const next=applyDailyRoute(draft,date,route);Object.assign(draft,next);if(!saveDraft()){Object.assign(draft,before);throw Error('ذخیرهٔ مسیر روی دستگاه ممکن نشد.');}dirty=false;render();review.close();box.close();root.querySelector('#manual-day-'+date)?.scrollIntoView({block:'start'});root.querySelector('#status').textContent='مسیر روز با ساعت‌ها و توقف‌های انتخابی اعمال شد؛ برای نگه‌داشتن در سفرهای من، ذخیرهٔ سفر را بزن.';}catch(e){feedback.textContent=e.message;}
   },'primary'),button('بازگشت به ویرایش',()=>review.close()));document.body.append(review);review.addEventListener('close',()=>review.remove(),{once:true});review.showModal();
  }catch(e){status.textContent=e.message;}
 },'primary'),button('انصراف',close));box.append(header,body,footer);document.body.append(box);box.showModal();
 box.addEventListener('cancel',e=>{e.preventDefault();close();});box.addEventListener('close',()=>{request?.abort();leaflet?.remove();box.remove();if(focus?.isConnected)focus.focus({preventScroll:true});},{once:true});
 function changed(){dirty=true;revision++;request?.abort();line?.remove();line=null;draw();}
 function field(label,value,change,type='text'){const wrap=n('label',label),input=n('input');input.type=type;input.value=value??'';if(type==='text')input.maxLength=120;input.addEventListener('input',()=>{change(input.value);changed();});wrap.append(input);return wrap;}
 function select(label,values,value,change){const wrap=n('label',label),input=n('select');for(const [v,t] of values)input.add(new Option(t,v));input.value=value;input.addEventListener('change',()=>{change(input.value);changed();});wrap.append(input);return wrap;}
 function choose(index){selected=index;mapStatus.textContent='روی نقشه محل «'+(route.nodes[index].label||'نقطهٔ '+nf.format(index+1))+'» را انتخاب کن. نام و توضیح را هم می‌توانی ویرایش کنی.';form.querySelectorAll('[data-route-node]').forEach((el,i)=>el.classList.toggle('is-picking',i===index));if(innerWidth<760)mapPanel.scrollIntoView({block:'start',behavior:'smooth'});leaflet?.invalidateSize();const point=routeMapPoints(route)[index];if(point)leaflet?.setView(point,13);}
 function draw(){
  if(!leaflet)return;layer.clearLayers();const points=routeMapPoints(route);
  points.forEach((point,index)=>{if(!point)return;const icon=L.divIcon({className:'daily-route-pin',html:'<span>'+nf.format(index+1)+'</span>',iconSize:[30,30],iconAnchor:[15,15]});L.marker(point,{icon,title:route.nodes[index].label||'نقطهٔ '+nf.format(index+1),draggable:true}).addTo(layer).on('click',()=>choose(index)).on('dragend',event=>{const p=event.target.getLatLng();setDailyRoutePlace(route.nodes[index],{label:route.nodes[index].label||'نقطهٔ '+nf.format(index+1),point:[p.lat,p.lng]});changed();renderForm();});});
  if(points.every(Boolean)&&points.length>1)L.polyline(points,{color:'#708b82',weight:2,dashArray:'5 8'}).addTo(layer);
 }
 async function calculate(trigger){
  trigger.disabled=true;const version=revision;request?.abort();const controller=new AbortController();request=controller;mapStatus.textContent='در حال دریافت مسیر جاده‌ای بدون ترافیک زنده…';
  try{
   if(!['road','walking'].includes(route.transport))throw Error('برای این روش سفر، مسیر و زمان را از بلیت تعیین کن؛ انتخاب نقاط روی نقشه فعال است.');
   if(route.nodes.some(p=>!p.label.trim()))throw Error('نام مبدأ، مقصد و توقف‌ها را کامل کن.');
   let result;try{const response=await mapsAPI('route',dailyRouteRequest(route),{signal:controller.signal});result=response.routes?.[0];}catch(error){if(controller.signal.aborted)throw error;const points=routeMapPoints(route);if(route.transport!=='road'||points.some(p=>!p))throw error;result=await roadGeometry(points);}
   if(!box.open||version!==revision||controller.signal.aborted)return;if(!result?.points?.length)throw Error('مسیر جاده‌ای دریافت نشد؛ نقاط و ساعت‌های دستی قابل ذخیره هستند.');
   line?.remove();line=L.polyline(result.points,{color:'#2478cc',weight:5}).addTo(leaflet);leaflet.fitBounds(line.getBounds(),{padding:[25,25]});mapStatus.textContent=(result.source==='google'?'Google Maps':'مسیر جاده‌ای')+' · '+nf.format(Math.round(result.km))+' کیلومتر · حدود '+nf.format(result.minutes)+' دقیقه حرکت؛ زمان‌های دستی تغییر نکردند.';
  }catch(e){if(box.open&&version===revision&&!controller.signal.aborted)mapStatus.textContent=e.message+' انتخاب نقاط و زمان‌بندی دستی همچنان فعال است.';}finally{trigger.disabled=false;}
 }
 function renderForm(){
  form.replaceChildren(n('p','ابتدا مبدأ و مقصد این روز را مشخص کن؛ سپس توقف‌های بین راه را از نقشه یا گوگل اضافه کن. ساعت رسیدن و خروج هر توقف، بازهٔ حرکت بین آن‌ها را تعیین می‌کند.'));
  for(const text of route.warnings||[])form.append(n('p',text,'builder-warning'));
  form.append(select('روش حرکت',[['road','خودرو'],['walking','پیاده'],['train','قطار'],['bus','اتوبوس'],['plane','هواپیما'],['ferry','کشتی']],route.transport,v=>route.transport=v));
  route.nodes.forEach((point,index)=>{
   const card=n('fieldset','','daily-route-node');card.dataset.routeNode=index;if(selected===index)card.classList.add('is-picking');card.append(n('legend',index===0?'مبدأ روز':index===route.nodes.length-1?'مقصد روز':'توقف '+nf.format(index)));
   card.append(field('نام یا عنوان نقطه',point.label,v=>point.label=v));const tools=n('div','','daily-route-actions');
   tools.append(button('انتخاب روی نقشه',()=>choose(index)),button('انتخاب از گوگل',()=>openGooglePlaces({city:cityPoint(point.label)?point.label:index===0?draft.details.origin:draft.daySettings?.[date]?.city||draft.details.destination,query:'',scope:'city',category:point.kind==='meal'?'restaurant':point.kind==='stay'?'lodging':'sights',onChoose:reference=>{if(!box.open||!route.nodes.includes(point))throw Error('نقطه دیگر در مسیر نیست.');setDailyRoutePlace(point,{label:reference.title,googlePlaceId:reference.googlePlaceId});changed();renderForm();}})));
   if(point.point||point.googlePlaceId)tools.append(button('پاک کردن انتخاب مکان',()=>{delete point.point;delete point.googlePlaceId;changed();renderForm();}));card.append(tools,n('small',point.googlePlaceId?'مکان گوگل انتخاب شده؛ فقط شناسه و عنوان شما نگه‌داری می‌شود.':point.point?'نقطهٔ دقیق انتخاب شده: '+point.point.map(x=>Number(x).toFixed(5)).join(', '):'نقطهٔ دقیق هنوز انتخاب نشده؛ نام شهر فعلاً به مرکز آن اشاره می‌کند.'));
   const times=n('div','','daily-route-fields');
   function clock(key,label){times.append(field(label,point[key],v=>point[key]=v,'time'),select('روزِ '+label,[['0','همین روز'],['1','روز بعد'],['2','دو روز بعد']],String(point[key+'Day']||0),v=>point[key+'Day']=Number(v)));}
   if(index>0)clock('arrival',index===route.nodes.length-1?'ساعت پایان حرکت':'ساعت رسیدن');if(index<route.nodes.length-1)clock('departure',index===0?'ساعت شروع حرکت':'ساعت خروج');card.append(times);
   if(index>0&&index<route.nodes.length-1)card.append(select('نوع توقف',[['rest','استراحت'],['visit','دیدنی و فعالیت'],['meal','غذا'],['stay','اقامت']],point.kind||'rest',v=>point.kind=v));
   const note=n('label','توضیح این نقطه'),text=n('textarea');text.rows=2;text.maxLength=500;text.value=point.notes||'';text.addEventListener('input',()=>{point.notes=text.value;dirty=true;});note.append(text);card.append(note);
   if(index<route.nodes.length-1){const detail=n('label','توضیح بخش حرکت تا نقطهٔ بعد'),input=n('textarea');input.rows=2;input.maxLength=500;input.value=point.nextNotes||'';input.addEventListener('input',()=>{point.nextNotes=input.value;dirty=true;});detail.append(input);card.append(detail);}
   if(index>0&&index<route.nodes.length-1){const order=n('div','','daily-route-actions');const move=offset=>{[route.nodes[index],route.nodes[index+offset]]=[route.nodes[index+offset],point];selected=index+offset;changed();renderForm();};const up=button('بالاتر',()=>move(-1)),down=button('پایین‌تر',()=>move(1));up.disabled=index===1;down.disabled=index===route.nodes.length-2;order.append(up,down,button('حذف توقف',()=>{route.nodes.splice(index,1);selected=0;changed();renderForm();}));card.append(order);}
   form.append(card);
  });
  const actions=n('div','','daily-route-actions');actions.append(button('افزودن توقف بین راه',()=>{if(route.nodes.length>=24){status.textContent='حداکثر ۲۲ توقف بین راه مجاز است.';return;}const point={id:crypto.randomUUID(),label:'',kind:'rest',notes:'',arrival:'',departure:'',arrivalDay:0,departureDay:0};route.nodes.splice(route.nodes.length-1,0,point);selected=route.nodes.length-2;dirty=true;try{distributeRouteTimes(route);}catch{}changed();renderForm();choose(selected);}),button('تقسیم زمان حرکت بین توقف‌ها',()=>{try{distributeRouteTimes(route);changed();renderForm();status.textContent='زمان باقی‌مانده به‌طور مساوی بین بخش‌های حرکت تقسیم شد؛ این زمان‌بندی تخمین مسیریاب نیست و قابل ویرایش است.';}catch(e){status.textContent=e.message;}}));form.append(actions,n('small','تقسیم زمان، بازهٔ شروع تا پایان را با حفظ مدت توقف‌ها بین بخش‌های حرکت تقسیم می‌کند؛ برای مدت واقعی مسیر، مسیر جاده‌ای را بررسی کن.'));
 }
 renderForm();
 if(globalThis.L){leaflet=L.map(mapNode).setView(cityPoint(route.nodes[0].label)||[32.6,53],7);layer=L.layerGroup().addTo(leaflet);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(leaflet);leaflet.on('click',event=>{const point=route.nodes[selected];setDailyRoutePlace(point,{label:point.label||'نقطهٔ '+nf.format(selected+1),point:[Number(event.latlng.lat.toFixed(6)),Number(event.latlng.lng.toFixed(6))]});changed();renderForm();mapStatus.textContent='نقطهٔ '+nf.format(selected+1)+' انتخاب شد؛ نام، توضیح و زمان آن را می‌توانی ویرایش کنی.';});draw();const points=routeMapPoints(route).filter(Boolean);if(points.length)leaflet.fitBounds(points,{padding:[25,25],maxZoom:12});requestAnimationFrame(()=>leaflet.invalidateSize());}else mapStatus.textContent='نقشه بارگیری نشد؛ ورود دستی یا انتخاب گوگل فعال است.';
 mapPanel.append(button('نمایش مسیر جاده‌ای',event=>void calculate(event.currentTarget)),n('small','خط نقطه‌چین فقط ترتیب نقاط را نشان می‌دهد؛ خط آبی، نتیجهٔ دریافت‌شده از سرویس مسیر است.'));
 cross.focus();return box;
}
export function dailyRoutePanel(args){
 const {draft,date}=args,route=readDailyRoute(draft,date),section=n('section','','daily-route-summary'),header=n('div','','daily-route-summary-head'),title=n('strong','مسیر روز'),edit=button('تعیین مسیر روز',()=>openDailyRoute(args));header.append(title,edit);section.append(header);
 const has=(draft.days[date]||[]).some(s=>s.kind==='drive');section.append(n('p',has?route.nodes[0].label+' تا '+route.nodes.at(-1).label+' · '+route.nodes[0].departure+' تا '+route.nodes.at(-1).arrival+' · '+nf.format(Math.max(0,route.nodes.length-2))+' توقف':'مبدأ، مقصد، ساعت حرکت و توقف‌های بین راه را برای این روز روی نقشه مشخص کن.'));
 if(has){const list=n('ol');for(const stop of (draft.days[date]||[]).filter((s,i)=>s.routeGroup===route.id||route.sourceIndices.includes(i))){const start=routeMinute(stop.time,stop.dayOffset),end=start===null||!stop.duration?null:start+Number(stop.duration);list.append(n('li',(stop.time||'زمان نامشخص')+(end!==null?' تا '+routeClock(end)+(end>=1440?' روز بعد':''):'')+' · '+(stop.kind==='drive'?stop.from+' تا '+stop.to:stop.place)));}section.append(list);edit.textContent='ویرایش مسیر روز';}
 return section;
}
