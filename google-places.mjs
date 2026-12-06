import {mapsAPI,mapsConfig,googlePlaceLink,googlePlaceReference,googleSearchFallback} from './google-maps-client.mjs';
import {cityPoint} from './map-data.mjs';
import {validLiveFix} from './live-route.mjs';
import {otherPlaces} from './itinerary-places.mjs';
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const nf=new Intl.NumberFormat('fa-IR');
export const placeCategories={restaurant:'رستوران',lodging:'اقامتگاه',cafe:'کافه',fuel:'پمپ‌بنزین',parking:'پارکینگ',medical:'درمانگاه و داروخانه',sights:'دیدنی‌ها'};
let dialog,context={},request,lastFocus,liveFix=null,livePolyline='',browserMap=false;
function css(){if(!document.querySelector('link[data-google-maps-style]')){const l=node('link');l.rel='stylesheet';l.href='./google-maps.css';l.dataset.googleMapsStyle='';document.head.append(l);}}
export function setGoogleLiveContext({fix,encodedPolyline}={}){if(fix!==undefined)liveFix=fix;if(encodedPolyline!==undefined)livePolyline=encodedPolyline;}
const button=(text,action)=>{const b=node('button',text);b.type='button';b.addEventListener('click',action);return b;};
const external=(text,href)=>{const a=node('a',text);a.href=href;a.target='_blank';a.rel='noopener';return a;};
function attribution(parent,place){
 parent.append(node('small','Google Maps','google-attribution'));
 for(const a of place?.attributions??[])if(a.url)parent.append(external(a.name,a.url));
}
function current(){return dialog.querySelector('[role=status]');}
function results(){return dialog.querySelector('.google-places-results');}
function close(){request?.abort();dialog.close();results().replaceChildren();lastFocus?.focus({preventScroll:true});}
function emptyPlaces(){const empty=node('div','','google-places-empty');empty.append(node('span','⌖','google-places-empty-icon'),node('strong','توقف بعدی‌ات را پیدا کن'),node('p','نوع مکان و محدوده را انتخاب کن؛ از غذا و قهوه تا اقامت و دیدنی‌ها.'));results().replaceChildren(empty);}
function mount(){
 css();dialog=node('dialog','','google-places-dialog places-discovery');dialog.setAttribute('aria-label','مکان‌های گوگل برای سفر');
 const header=node('header');const titles=node('div','','google-places-heading');titles.append(node('small','برای توقف بعدی'),node('h2','کشف مکان‌های نزدیک'));const dismiss=button('×',close);dismiss.className='google-places-close';dismiss.setAttribute('aria-label','بستن کشف مکان‌های نزدیک');header.append(titles,dismiss);
 const form=node('form');form.className='google-places-form';
 const query=node('input');query.type='search';query.name='query';query.maxLength=200;query.placeholder='نام مکان یا شهر؛ مثلاً باغ فین';query.setAttribute('aria-label','جست‌وجوی مکان');const searchLabel=node('label','جای خاصی مدنظرت هست؟','google-places-search');searchLabel.append(query);
 const categories=node('fieldset','','google-place-categories');categories.append(node('legend','دنبال چه می‌گردی؟'));const choices=node('div','','google-place-chips');
 for(const [value,title] of Object.entries(placeCategories)){const label=node('label','','google-place-chip');const radio=node('input');radio.type='radio';radio.name='category';radio.value=value;radio.checked=value==='restaurant';label.append(radio,node('span',title));choices.append(label);}categories.append(choices);
 const scopes=node('fieldset','','google-place-scopes');scopes.append(node('legend','کجا جست‌وجو کنیم؟'));const scopeGrid=node('div','','google-place-scope-grid');
 for(const [value,title] of [['city','شهر سفر'],['gps','نزدیک من'],['route','در مسیر']]){const label=node('label','','google-place-scope');const radio=node('input');radio.type='radio';radio.name='scope';radio.value=value;radio.checked=value==='city';label.append(radio,node('span',title));scopeGrid.append(label);}scopes.append(scopeGrid);
 const radius=node('select');radius.name='radius';radius.setAttribute('aria-label','فاصلهٔ جست‌وجو');for(const r of [2000,5000,10000,25000])radius.add(new Option(nf.format(r/1000)+' کیلومتر',r));radius.value='10000';const radiusLabel=node('label','فاصلهٔ جست‌وجو','google-place-radius');radiusLabel.append(radius);
 const onlyOpen=node('label','فقط مکان‌های باز','google-place-open-filter');const checked=node('input');checked.type='checkbox';checked.name='openNow';onlyOpen.prepend(checked);
 const filters=node('div','','google-place-extra-filters');filters.append(radiusLabel,onlyOpen);
 const submit=node('button','پیدا کردن مکان‌ها');submit.type='submit';submit.className='google-places-submit';form.append(categories,scopes,searchLabel,filters,submit);
 const status=node('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.className='google-places-status';
 const list=node('div','','google-places-results');
 const footer=node('footer');footer.append(node('span','اطلاعات مکان‌ها از Google Maps؛ ساعت فعالیت و خدمات ممکن است تغییر کند. '),external('حریم خصوصی و نقشه','./maps-info.html'));
 const refinement=node('details','','google-place-refinement');refinement.append(node('summary','تغییر محدوده و فیلترها'));const fields=node('div','','google-place-refinement-fields');fields.append(...form.children);refinement.append(fields);form.append(refinement);
 const summary=node('p','','google-place-context');summary.hidden=true;
 dialog.append(header,summary,form,status,list,footer);document.body.append(dialog);
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 form.addEventListener('submit',async event=>{event.preventDefault();await search();});
 form.addEventListener('change',event=>{if(event.target.name!=='scope')return;const scope=form.elements.scope.value;query.placeholder=scope==='city'?'نام مکان یا شهر؛ مثلاً باغ فین':'نام مکان یا جست‌وجوی دلخواه (اختیاری)';radius.disabled=scope==='route';});
}
function gps(){return new Promise((resolve,reject)=>{
 if(validLiveFix(liveFix))return resolve(liveFix.point);
 if(!navigator.geolocation)return reject(Error('این دستگاه موقعیت مکانی را در دسترس نمی‌گذارد.'));
 navigator.geolocation.getCurrentPosition(p=>{const fix={point:[p.coords.latitude,p.coords.longitude],accuracy:p.coords.accuracy,timestamp:p.timestamp};validLiveFix(fix)?resolve(fix.point):reject(Error('موقعیت دقیق و تازه دریافت نشد. دوباره تلاش کن.'));},()=>reject(Error('اجازهٔ موقعیت مکانی را بده و GPS را روشن کن.')),{enableHighAccuracy:true,timeout:12000,maximumAge:10000});
});}
async function search(){
 request?.abort();const controller=new AbortController();request=controller;
 const form=dialog.querySelector('form'),data=new FormData(form),scope=data.get('scope'),category=data.get('category');
 let query=String(data.get('query')||'').trim(),center;
 current().textContent='در حال جست‌وجو…';results().replaceChildren();
 const submit=form.querySelector('[type=submit]');if(matchMedia('(max-width:600px)').matches)form.elements.query.blur();submit.disabled=true;submit.textContent='در حال پیدا کردن مکان‌ها…';results().setAttribute('aria-busy','true');
 try{
  const config=await mapsConfig();browserMap=!!config.browserKey;if(!config.configured)throw Error('اتصال گوگل هنوز تنظیم نشده است.');
  if(!config.authenticated){const e=Error('برای جست‌وجوی مکان‌ها وارد حساب همسفر شو.');e.status=401;throw e;}
  if(scope==='gps')center=await gps();
  else if(scope==='route'){if(!livePolyline)throw Error('ابتدا مسیر زندهٔ گوگل باید آماده شود.');}
  else {center=context.center??cityPoint(context.city||'');if(!query&&!center)query=placeCategories[category]+' در '+(context.city||'');}
  // The selected city biases proximity; do not append a conflicting city to an explicit search.
  if(context.mode==='alternatives'&&!center&&!context.city&&!query)throw Error('شهر این توقف مشخص نشده است؛ برنامهٔ سفر را بررسی کن.');
  const value=await mapsAPI('places',{category,query,center,radius:Number(data.get('radius')),openNow:data.get('openNow')==='on',...(scope==='route'?{encodedPolyline:livePolyline}:{})},{signal:controller.signal});
  if(controller!==request||!dialog.open)return;
  value.places=otherPlaces(value.places,context.exclude);
  results().replaceChildren(...value.places.map(p=>card(p,category)));if(!value.places.length){const empty=node('div','','google-places-empty');empty.append(node('strong','در این محدوده چیزی پیدا نشد'),node('p','فاصله را بیشتر کن یا نوع مکان را تغییر بده.'));results().append(empty);}
  current().textContent=value.places.length?nf.format(value.places.length)+' مکان پیدا شد.':'مکانی در این محدوده پیدا نشد؛ نوع یا فاصله را تغییر بده.';
 }catch(error){if(controller!==request||controller.signal.aborted)return;current().textContent=error.message;if(error.status===401)results().append(external('ورود به حساب همسفر','./account.html'));else if(error.status>=403){const alternative=node('div','','google-places-empty');alternative.append(node('strong','جست‌وجو را در خودِ Google Maps ادامه بده'),node('p','نمایش نتایج و افزودن توقف از این بخش، تا رفع دسترسی سرویس گوگل آماده نیست. این دکمه همان جست‌وجو را در گوگل باز می‌کند.'),external('جست‌وجو در Google Maps',googleSearchFallback({category:placeCategories[category],query:String(data.get('query')||'').trim(),city:scope==='city'?context.city:'',center})));results().append(alternative);}}
 finally{if(controller===request){submit.disabled=false;submit.textContent='پیدا کردن مکان‌ها';results().removeAttribute('aria-busy');if(dialog.open)dialog.scrollTo({top:Math.max(0,current().offsetTop-dialog.querySelector('header').offsetHeight-12),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}}
}
function card(place,category){
 const item=node('article','','google-place-card');const heading=node('div','','google-place-card-heading');heading.append(node('small',placeCategories[category]||'مکان'),node('h3',place.name||'مکان در گوگل'));item.append(heading,node('p',place.address,'google-place-address'));
 const meta=node('div','','google-place-badges');meta.append(node('span',place.rating!==null?'★ '+nf.format(place.rating)+(place.ratingCount!==null?' · '+nf.format(place.ratingCount)+' نظر':''):'بدون امتیاز','google-place-rating'),node('span',place.openNow===true?'اکنون باز است':place.openNow===false?'اکنون بسته است':'ساعت نامشخص','google-place-opening '+(place.openNow===true?'is-open':'')));item.append(meta);
 const actions=node('div','','google-place-actions');const googleLink=external('در گوگل ببین',place.url||googlePlaceLink(place.id));
 if(browserMap&&place.point)actions.append(button('نمایش روی نقشهٔ همسفر',()=>{close();document.dispatchEvent(new CustomEvent('hamsafar-google-place-show',{detail:{place}}));}));
 const details=node('div','','google-place-details');details.hidden=true;
 actions.append(button('عکس و جزئیات',async event=>{
  if(!details.hidden){details.hidden=true;return;}
  const b=event.currentTarget;b.disabled=true;details.hidden=false;details.textContent='دریافت جزئیات…';
  try{const data=await mapsAPI('place',{id:place.id});if(!item.isConnected)return;drawDetails(details,data.place);}catch(e){details.textContent=e.message;}finally{b.disabled=false;}
 }));
 if(context.onChoose){const choose=button(context.replacement?'انتخاب برای '+context.label:context.live?'افزودن و بازگشت به برنامه':'افزودن به این روز',()=>{
  if(item.querySelector('.google-place-choice'))return;
  const form=node('form','','google-place-choice');const label=node('label','عنوان دلخواه تو برای این توقف');const name=node('input');name.required=true;name.maxLength=120;name.value=context.replacement?context.label+' انتخابی من':'توقف '+(placeCategories[category]||'انتخاب‌شده');label.append(name);
  const duration=node('input');duration.type='number';duration.min=5;duration.max=1440;duration.value=category==='lodging'?'480':category==='restaurant'?'60':'45';duration.setAttribute('aria-label','مدت توقف به دقیقه');
  const save=node('button',context.replacement?'تأیید جایگزینی':context.live?'ذخیره و بازگشت به برنامه':'افزودن توقف');save.type='submit';
  form.append(label);if(context.replacement)form.append(node('p','این مکان جایگزین پیشنهاد فعلی می‌شود؛ ساعت و مدت این توقف حفظ می‌شود.'));else form.append(node('label','مدت توقف (دقیقه)'),duration);form.append(save,button('انصراف',()=>form.remove()));
  form.addEventListener('submit',async e=>{e.preventDefault();save.disabled=true;try{const reference=googlePlaceReference({id:place.id,label:name.value,kind:category==='lodging'?'stay':['restaurant','cafe'].includes(category)?'meal':category==='sights'?'visit':'rest',duration:duration.value});await context.onChoose(reference);close();}catch(error){current().textContent=error.message;save.disabled=false;}});item.append(form);name.focus();
 });choose.className='google-place-add';actions.prepend(choose);}
 actions.append(googleLink);item.append(actions,details);attribution(item,place);return item;
}
function drawDetails(target,place){
 target.replaceChildren();if(!place)return;
 if(place.phone)target.append(external('تماس: '+place.phone,'tel:'+place.phone.replace(/[^+0-9]/g,'')));
 if(place.website)target.append(external('وب‌سایت مکان',place.website));
 for(const hour of place.hours)target.append(node('p',hour));
 for(const photo of place.photos){const figure=node('figure'),img=node('img');img.alt='تصویر '+place.name;img.loading='lazy';img.src='/api/maps/photo?'+new URLSearchParams({name:photo.name});img.addEventListener('error',()=>{img.remove();figure.prepend(node('p','دریافت این تصویر ممکن نشد.'));},{once:true});figure.append(img);const caption=node('figcaption');for(const a of photo.authors)caption.append(a.url?external(a.name,a.url):node('span',a.name));figure.append(caption);target.append(figure);}
 for(const review of place.reviews){const quote=node('blockquote');quote.append(node('p',review.text),review.authorUrl?external(review.author,review.authorUrl):node('cite',review.author));if(review.url)quote.append(external('نظر در گوگل',review.url));target.append(quote);}
 attribution(target,place);
}
export function openGooglePlaces(options={}){
 if(!dialog)mount();request?.abort();context=options;lastFocus=document.activeElement;
 const f=dialog.querySelector('form');f.reset();f.elements.query.value=options.query||'';f.elements.category.value=options.category||'restaurant';f.elements.scope.value=options.scope||'city';f.elements.radius.value=String(options.radius||10000);
 const alternatives=options.mode==='alternatives';dialog.classList.toggle('places-alternatives',alternatives);
 const refinement=f.querySelector('.google-place-refinement');refinement.open=!alternatives;refinement.querySelector('summary').hidden=!alternatives;
 const summary=dialog.querySelector('.google-place-context');summary.hidden=!alternatives;summary.textContent=[placeCategories[options.category]||'مکان',options.city,options.label?'جایگزین برای '+options.label:''].filter(Boolean).join(' · ');
 dialog.querySelector('h2').textContent=alternatives?'پیشنهادهای دیگر برای '+options.label:'کشف مکان‌های نزدیک';
 current().textContent=options.live?'با افزودن مکان، سفر زنده متوقف و برنامه برای شروع دوباره به‌روز می‌شود.':'شهر این روز یا موقعیت فعلی را انتخاب کن و جست‌وجو را بزن.';
 emptyPlaces();const submit=f.querySelector('[type=submit]');submit.disabled=false;submit.textContent='پیدا کردن مکان‌ها';results().removeAttribute('aria-busy');f.elements.radius.disabled=f.elements.scope.value==='route';dialog.querySelector('.google-places-heading small').textContent=options.city?'برای کشف '+options.city:'برای توقف بعدی';if(!dialog.open)dialog.showModal();dialog.scrollTop=0;if(alternatives||matchMedia('(max-width:600px)').matches)dialog.querySelector('.google-places-close').focus({preventScroll:true});else f.elements.query.focus();
 if(options.placeId){current().textContent='دریافت اطلاعات تازهٔ مکان…';const token=new AbortController();request=token;mapsAPI('place',{id:options.placeId},{signal:token.signal}).then(({place})=>{if(token!==request||!dialog.open)return;results().replaceChildren(card(place,options.category||'sights'));current().textContent='اطلاعات تازه از Google Maps';}).catch(e=>{if(!token.signal.aborted)current().textContent=e.message;});}
 else if(options.search)void search();
}

// A text-only route view also works before a browser Maps key is configured.
// Google route geometry is never drawn on the fallback OpenStreetMap canvas.
export async function openGoogleRoute({points,destination,travelMode='DRIVE',url}){
 css();const box=node('dialog','','google-places-dialog');box.setAttribute('aria-label','مسیر و زمان رسیدن گوگل');
 const heading=node('header');heading.append(node('h2','مسیر و ترافیک گوگل'),button('بستن',()=>box.close()));
 const content=node('div','در حال دریافت مسیر و زمان رسیدن…');content.setAttribute('role','status');box.append(heading,content);document.body.append(box);box.showModal();
 const controller=new AbortController();box.addEventListener('close',()=>{controller.abort();box.remove();},{once:true});
 try{
  const result=await mapsAPI('route',{points,destination,travelMode},{signal:controller.signal});if(!box.open)return;
  content.replaceChildren();
  result.routes.forEach((route,index)=>{const card=node('article','','google-place-card');card.append(node('h3',index?'مسیر جایگزین '+nf.format(index):'مسیر پیشنهادی'),node('p',nf.format(route.minutes)+' دقیقه · '+nf.format(Math.round(route.km))+' کیلومتر'+(route.traffic?' · با وضعیت ترافیک':' · بدون برآورد ترافیک')),node('p',route.description));if(route.staticMinutes!==null&&route.traffic)card.append(node('small','زمان پایه بدون ترافیک: '+nf.format(route.staticMinutes)+' دقیقه'));const list=node('ol');for(const step of route.steps)list.append(node('li',step.instruction));const details=node('details');details.append(node('summary','راهنمای بخش‌های مسیر'),list);card.append(details,button('مکان‌های این مسیر',()=>{setGoogleLiveContext({encodedPolyline:route.encodedPolyline});box.close();openGooglePlaces({scope:'route'});}));if(url)card.append(' ',external('شروع مسیریابی در گوگل',url));attribution(card);content.append(card);});
  content.append(node('p','زمان رسیدن تخمینی است. پوشش ترافیک به منطقه و وضعیت سرویس بستگی دارد.'));
 }catch(error){if(controller.signal.aborted)return;content.textContent=error.message;if(error.status===401)content.append(' ',external('ورود به همسفر','./account.html'));}
}
