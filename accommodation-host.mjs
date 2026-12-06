import {installPartnerReturn} from './features/partners/editor-return.mjs';
import {mountRoomDrafts} from './features/accommodation-rooms/room-drafts-editor.mjs';
import {encodeStayPhoto} from './accommodation-image-upload.mjs';
import {venueLeafletIcon} from './venue-marker.mjs';
import {accommodationTypes,accommodationAmenities,accommodationNormalize,accommodationValidate,accommodationToday,accommodationAddDays} from './accommodation-model.mjs';
import {an,ab,aapi,aerror,money,dateLabel,stateLabels,mountAccommodationCalendar,renderBooking,cancellationText} from './accommodation-ui.mjs';
installPartnerReturn();
const form=document.getElementById('stay-form'),editor=document.getElementById('stay-editor'),errorBox=document.getElementById('stay-host-error'),status=document.getElementById('stay-host-status');
const stayPageParams=new URLSearchParams(location.search);
const adminId=stayPageParams.get('adminEdit');
const adminMode=adminId!==null;
const adminPath='/admin/'+encodeURIComponent(adminId||'');
const from=stayPageParams.get('from');
const backURL=from==='management-accommodations'?'./management.html#accommodations':'./admin.html#accommodations';
if(!adminMode&&['travel-admin','management','management-accommodations'].includes(from)){
 const back=an('a',from==='management'?'بازگشت به پنل مدیریت همسفر':'بازگشت به مدیریت اقامتگاه‌ها','stay-subtle-link');
 back.href=from==='management'?'./management.html':backURL;
 document.getElementById('stay-host-page-title').after(back);
}
const names=['معرفی','موقعیت','امکانات','تصاویر','نرخ و قوانین','تقویم',adminMode?'بازبینی':'انتشار'];
let managedBox,catalogTools,hostField,assignReason,assignStatus,assignedStatus,catalogKind,contactMode,catalogPhoneHint,assignButton,verifiedHostId='';
const stepNumber=new Intl.NumberFormat('fa-IR');
const actionPath=suffix=>adminMode?adminPath+suffix:'/'+current.id+suffix;
if(adminMode){
 document.title='ویرایش مدیریتی اقامتگاه | همسفر';
 document.body.classList.add('stay-admin-editor-page');
 document.getElementById('stay-host-page-title').textContent='ویرایش اقامتگاه';
 document.getElementById('stay-editor-context').textContent='مدیریت اقامتگاه‌ها';
 document.getElementById('stay-owner-list').hidden=true;
 document.getElementById('stay-reservation-list')?.closest('section')?.setAttribute('hidden','');
 const back=an('a','بازگشت به مدیریت اقامتگاه‌ها');back.href=backURL;
 document.getElementById('stay-host-page-title').after(back);
 const publish=document.getElementById('stay-publish');publish.hidden=true;publish.disabled=true;
 document.getElementById('stay-save-draft').textContent='ذخیرهٔ تغییرات';
 const jump=an('a','بخش اختصاص میزبان','stay-subtle-link');jump.href='#stay-assign-host';document.getElementById('stay-editor-tools').append(jump);
 managedBox=an('section','','stay-panel stay-assignment');managedBox.id='stay-assign-host';
 assignedStatus=an('p','');assignStatus=an('p','');assignStatus.setAttribute('role','status');
 hostField=an('input');hostField.type='text';hostField.maxLength=200;hostField.autocomplete='off';hostField.dir='ltr';
 const hostLabel=an('label','شناسهٔ کاربری میزبان');hostLabel.append(hostField);
 assignReason=an('input');assignReason.type='text';assignReason.maxLength=500;
 const reasonLabel=an('label','دلیل اختصاص (برای ثبت در سوابق)');reasonLabel.append(assignReason);
 const actions=an('div','','stay-actions');
 assignButton=ab('اختصاص به میزبان',()=>run(assignHost),'primary');assignButton.disabled=true;
 actions.append(ab('بررسی حساب',()=>run(previewHost),'light'),assignButton);
 hostField.placeholder='شناسهٔ کاربر';assignReason.placeholder='مثلاً تأیید مالکیت توسط تیم همسفر';
 hostField.addEventListener('input',()=>{verifiedHostId='';assignStatus.textContent='';syncAssign();});
 hostField.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void run(previewHost);}});
 assignReason.addEventListener('input',syncAssign);
 const fields=an('div','','stay-assignment-fields');fields.append(hostLabel,reasonLabel);
 managedBox.append(an('span','مدیریت میزبان','stay-kicker'),an('h2','اختصاص به میزبان'),assignedStatus,an('p','شناسه را وارد و حساب را بررسی کن. کاربر باید نقش «میزبان اقامتگاه» داشته باشد. اختصاص، رزرو را فعال نمی‌کند.','stay-help'),fields,actions,assignStatus);
 editor.append(managedBox);
 catalogTools=an('div','','stay-admin-catalog-fields');catalogTools.hidden=true;
 const kindLabel=an('label','نوع برای نمایش در فهرست همسفر');catalogKind=an('select');
 for(const k of [...accommodationTypes,'بوم‌گردی / نامزد','نوع مورد اختلاف'])catalogKind.add(new Option(k,k));
 kindLabel.append(catalogKind);
 const contactLabel=an('label','نمایش شمارهٔ کاری و نشانی در پروفایل');contactMode=an('select');
 for(const [key,text] of [['keep','بدون تغییر'],['publish','نمایش اطلاعات کاری واردشده'],['hide','عدم نمایش عمومی اطلاعات تماس']])contactMode.add(new Option(text,key));
 contactLabel.append(contactMode);
 catalogPhoneHint=an('p','','stay-help');
 catalogTools.append(kindLabel,contactLabel,catalogPhoneHint);
 form.querySelector('[data-step="0"]').append(catalogTools);
}
function syncAssign(){
 if(assignButton)assignButton.disabled=working||!verifiedHostId||verifiedHostId!==hostField.value.trim()||assignReason.value.trim().length<3;
}
async function previewHost(){
 if(!current)throw Error('اقامتگاه را دوباره باز کن.');
 const userId=(hostField.value||'').trim();if(!userId)throw Error('شناسهٔ کاربری میزبان را وارد کن.');
 verifiedHostId='';assignStatus.dataset.state='pending';assignStatus.textContent='در حال بررسی حساب و نقش…';
 try{
  const {candidate}=await aapi(adminPath+'/host?'+new URLSearchParams({userId}));
  if(hostField.value.trim()!==userId)return null;
  verifiedHostId=candidate.id;assignStatus.dataset.state='success';assignStatus.textContent=candidate.name+' · حساب فعال با نقش میزبان';return candidate;
 }catch(e){assignStatus.dataset.state='error';assignStatus.textContent=e.message;throw e;}
}
async function assignHost(){
 const candidate=await previewHost(),reason=assignReason.value.trim();
 if(!candidate)return;
 if(reason.length<3)throw Error('دلیل اختصاص را وارد کن.');
 if(!confirm('«'+current.title+'» به «'+candidate.name+'» اختصاص داده شود؟ دسترسی میزبان قبلی به این پرونده عوض می‌شود. رزرو فعال نمی‌شود و تغییرات ذخیره‌نشدهٔ فرم باقی نمی‌ماند.'))return;
 const result=await aapi(adminPath+'/assign',{userId:candidate.id,revision:current.revision,reason});
 openEditor(result.accommodation);assignStatus.dataset.state='success';assignStatus.textContent=result.unchanged?'این اقامتگاه از قبل به همین میزبان اختصاص دارد.':'اقامتگاه به '+candidate.name+' اختصاص پیدا کرد. رزرو فعال نشد.';
}
let current=null,step=0,hostProfile=null,listings=[],calendarData={calendar:[],busy:[]},calendar,map,marker,working=false;
const roomDrafts=mountRoomDrafts(document.getElementById('stay-room-tools'),()=>current,{adminMode});
const field=name=>form.elements.namedItem(name);
for(const [group,items]of Object.entries(accommodationAmenities)){
 const title=an('h3',group),grid=an('div','','stay-amenities');
 for(const label of items){const l=an('label','','stay-check'),i=an('input');i.type='checkbox';i.name='amenity';i.value=label;l.append(i,document.createTextNode(label));grid.append(l);}document.getElementById('stay-amenities').append(title,grid);
}
for(const [value,label]of [[6,'شنبه'],[0,'یکشنبه'],[1,'دوشنبه'],[2,'سه‌شنبه'],[3,'چهارشنبه'],[4,'پنجشنبه'],[5,'جمعه']]){const l=an('label','','stay-check'),i=an('input');i.type='checkbox';i.name='weekday';i.value=value;l.append(i,document.createTextNode(label));document.getElementById('stay-weekdays').append(l);}
for(let i=0;i<names.length;i++){const b=ab('',()=>showStep(i),'light');b.append(an('span',stepNumber.format(i+1),'stay-step-number'),an('span',names[i]));b.setAttribute('aria-label',names[i]);b.dataset.stepIndex=i;document.getElementById('stay-steps').append(b);}
function read(){
 const value={details:{},location:{},pricing:{},rules:{},host:{}};
 for(const item of form.elements){if(!item.name||['amenity','weekday'].includes(item.name)||item.name.startsWith('calendar.'))continue;const parts=item.name.split('.'),target=parts.length===2?value[parts[0]]:value,key=parts.at(-1);target[key]=item.type==='checkbox'?item.checked:item.value;}
 value.details.amenities=[...form.querySelectorAll('[name=amenity]:checked')].map(i=>i.value);
 value.rules.weekdays=[...form.querySelectorAll('[name=weekday]:checked')].map(i=>Number(i.value));value.rules.bookingMode=field('rules.bookingMode').value==='تأیید خودکار'?'instant':'request';
 return accommodationNormalize(value);
}
function fill(a){
 form.reset();
 for(const item of form.elements){if(!item.name||['amenity','weekday'].includes(item.name)||item.name.startsWith('calendar.'))continue;const parts=item.name.split('.'),val=parts.length===2?a[parts[0]]?.[parts[1]]:a[parts[0]];
 if(item.type==='checkbox')item.checked=!!val;else item.value=val??'';}
 field('rules.bookingMode').value=a.rules.bookingMode==='instant'?'تأیید خودکار':'با تأیید میزبان';
 for(const i of form.querySelectorAll('[name=amenity]'))i.checked=a.details.amenities.includes(i.value);
 for(const i of form.querySelectorAll('[name=weekday]'))i.checked=a.rules.weekdays.includes(Number(i.value));
 field('calendar.start').value=accommodationToday();field('calendar.end').value=accommodationAddDays(accommodationToday(),1);
 field('calendar.price').value='';field('calendar.minNights').value='';
 field('declaration').checked=false;
}
function openEditor(a){
 roomDrafts.reset();
 current=a||null;calendarData={calendar:[],busy:[]};
 const value=a||accommodationNormalize({details:{baseGuests:2,maxGuests:4,area:60,bedrooms:1,bathrooms:1,iranianToilets:1},rules:{checkIn:'14:00',checkInUntil:'22:00',checkOut:'12:00',documents:'کارت شناسایی معتبر',minNights:1,maxNights:30,horizonDays:365,weekdays:[0,1,2,3,4,5,6]},host:hostProfile||{relationship:'مالک'}});
 fill(value);
 if(adminMode&&a){
  assignedStatus.textContent=a.assignedHost?'میزبان فعلی: '+a.assignedHost.name+' · شناسه: '+a.assignedHost.id:'هنوز به میزبان اختصاص داده نشده.';
  hostField.value='';assignReason.value='';verifiedHostId='';assignStatus.textContent='';syncAssign();
  catalogTools.hidden=!a.catalog;
  if(a.catalog){
   if(!Array.from(catalogKind.options).some(o=>o.value===a.catalog.type))catalogKind.add(new Option(a.catalog.type,a.catalog.type));
   catalogKind.value=a.catalog.type;contactMode.value='keep';
   catalogPhoneHint.textContent=a.catalog.existingPhones.length?'شماره‌های گردآوری‌شده (غیرعمومی): '+a.catalog.existingPhones.join('، '):'فقط اطلاعات کاریِ بررسی‌شده را برای نمایش عمومی انتخاب کن.';
  }
 }
 editor.hidden=false;document.getElementById('stay-editor-title').textContent=a?'ویرایش '+(a.title||'پیش‌نویس'):'اقامتگاه جدید';
 document.getElementById('stay-draft-status').textContent=adminMode?'ویرایش یا اختصاص، وضعیت رزرو را فعال نمی‌کند.':a?.status==='published'?'با ذخیره پیش‌نویس، نمایش عمومی متوقف می‌شود تا دوباره آن را منتشر کنی. رزروهای قبلی محفوظ می‌مانند.':'اطلاعات با «ذخیره و ادامه» در حساب شما نگهداری می‌شود؛ پیش‌نویس عمومی نیست.';
 renderPhotos();showStep(0);editor.scrollIntoView({block:'start'});
 if(a&&stayPageParams.get('rooms')==='open')void roomDrafts.open();
 if(a)loadCalendar().catch(e=>aerror(errorBox,e));
 if(map){map.remove();map=null;marker=null;}
}
function showStep(i){
 step=i;for(const s of form.querySelectorAll('.stay-step'))s.hidden=Number(s.dataset.step)!==i;
 document.getElementById('stay-step-label').textContent='مرحلهٔ '+stepNumber.format(i+1)+' از '+stepNumber.format(names.length)+' · '+names[i];
 document.getElementById('stay-step-progress').value=i+1;
 for(const b of editor.querySelectorAll('[data-step-index]')){if(Number(b.dataset.stepIndex)===i){b.setAttribute('aria-current','step');b.scrollIntoView({block:'nearest',inline:'nearest'});}else b.removeAttribute('aria-current');}
 document.getElementById('stay-prev').hidden=i===0;document.getElementById('stay-next').hidden=i===6;
 if(i===1)setTimeout(initMap,0);if(i===5)refreshCalendar();if(i===6)review();
 form.querySelector('.stay-step:not([hidden]) h2').focus({preventScroll:true});
}
async function save(publish=false){
 const body={...read(),id:current?.id,revision:current?.revision,publish};
 if(publish)accommodationValidate(body,current?.photos?.length||0,true);
 if(adminMode&&current?.catalog){
  body.catalogType=catalogKind.value;
  if(contactMode.value!=='keep')body.publishContact=contactMode.value==='publish';
 }
 const data=await aapi(adminMode?adminPath+'/save':'/save',body);current=data.accommodation;
 if(adminMode&&contactMode)contactMode.value='keep';
 document.getElementById('stay-draft-status').textContent=(adminMode?'تغییرات ذخیره شد · ':publish?'در صف بررسی همسفر · ':'پیش‌نویس ذخیره شد · ')+new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit'}).format(new Date());
 return current;
}
async function run(action){if(working)return;working=true;errorBox.replaceChildren();const buttons=[...editor.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{await action();}catch(e){aerror(errorBox,e);}finally{working=false;buttons.forEach(b=>b.disabled=false);syncAssign();calendar?.render();}}
async function load(){
 if(adminMode)return;
 try{const data=await aapi('/host');listings=data.listings;hostProfile=data.host;renderMine();const box=document.getElementById('stay-reservation-list');box.replaceChildren();if(!data.bookings.length)box.append(an('p','هنوز درخواستی برای اقامتگاه‌های شما ثبت نشده است.','stay-empty'));for(const b of data.bookings)box.append(renderBooking(b,{host:true,onAction:bookingAction}));status.textContent='';}
 catch(e){status.textContent='';aerror(errorBox,e);}
}
function renderMine(){const box=document.getElementById('stay-mine');box.replaceChildren();if(!listings.length)box.append(an('p','اولین اقامتگاهت را ثبت کن؛ می‌توانی اطلاعات را در چند مرحله تکمیل کنی.','stay-empty'));
 for(const a of listings){const card=an('article','','stay-saved-card'),info=an('div');info.append(an('h3',a.title||'پیش‌نویس بدون عنوان'),an('span',stateLabels[a.status],'stay-badge'),an('p',[a.province,a.city].filter(Boolean).join('، ')));const actions=an('div','','stay-actions');actions.append(ab('ویرایش و تقویم',()=>openEditor(a)));
 if(a.status==='published'){const link=an('a','مشاهده صفحه اقامتگاه');link.href='./accommodation.html?id='+a.id;actions.append(link,ab('توقف نمایش',async()=>{try{await aapi('/'+a.id+'/status',{status:'paused'});await load();}catch(e){aerror(errorBox,e);}}));}
 if(a.status==='paused')actions.append(ab('انتشار دوباره',async()=>{try{await aapi('/'+a.id+'/status',{status:'published'});await load();}catch(e){aerror(errorBox,e);}}));card.append(info,actions);box.append(card);}
}
async function bookingAction(b,action){if(!confirm(action==='accept'?'این درخواست رزرو تأیید شود؟':'این درخواست رد و شب‌ها آزاد شوند؟'))return;await run(async()=>{await aapi('/booking-action',{id:b.id,action});await load();if(current)await loadCalendar();});}
function initMap(){
 if(!window.L){document.getElementById('stay-map-status').textContent='نقشه بارگذاری نشد؛ مختصات دقیق را وارد کن یا دوباره صفحه را باز کن.';return;}
 if(!map){map=L.map('stay-location-map',{scrollWheelZoom:false}).setView([32.4,53.7],5);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);map.on('click',e=>point(e.latlng.lat,e.latlng.lng));}
 map.invalidateSize();const lat=field('location.latitude').value,lng=field('location.longitude').value;if(lat!==''&&lng!=='')point(Number(lat),Number(lng),true,true);
}
function point(lat,lng,center=false,keepFields=false){
 if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)throw Error('مختصات معتبر نیست.');
 if(!keepFields){field('location.latitude').value=lat.toFixed(6);field('location.longitude').value=lng.toFixed(6);}
 if(map){if(!marker){marker=L.marker([lat,lng],{draggable:true,icon:venueLeafletIcon(L,'stay')}).addTo(map);marker.on('dragend',()=>{const p=marker.getLatLng();point(p.lat,p.lng);});}else marker.setLatLng([lat,lng]);if(center)map.setView([lat,lng],16);}
 document.getElementById('stay-map-status').textContent='لوکیشن انتخاب شد. مطمئن شو نشانگر روی ورودی اقامتگاه است.';
}
document.getElementById('stay-locate').onclick=()=>{try{if(field('location.latitude').value===''||field('location.longitude').value==='')throw Error('هر دو مختصات را وارد کن.');point(Number(field('location.latitude').value),Number(field('location.longitude').value),true);}catch(e){aerror(errorBox,e);}};
document.getElementById('stay-gps').onclick=()=>{
 const message=document.getElementById('stay-map-status');if(!navigator.geolocation){message.textContent='موقعیت در این مرورگر پشتیبانی نمی‌شود؛ روی نقشه انتخاب کن.';return;}message.textContent='در حال دریافت موقعیت…';navigator.geolocation.getCurrentPosition(p=>point(p.coords.latitude,p.coords.longitude,true),e=>{message.textContent=e.code===1?'دسترسی موقعیت را در تنظیمات مرورگر فعال کن یا محل اقامتگاه را روی نقشه انتخاب کن.':'دریافت موقعیت ممکن نشد؛ محل اقامتگاه را روی نقشه انتخاب کن.';},{enableHighAccuracy:true,timeout:15000});
};
function renderPhotos(){const box=document.getElementById('stay-photos');box.replaceChildren();for(const [index,p]of (current?.photos||[]).entries()){
 const card=an('article','','stay-photo'),img=an('img');img.src=p.url;img.alt=p.caption||'تصویر اقامتگاه';const caption=an('input');caption.value=p.caption;caption.maxLength=200;caption.setAttribute('aria-label','توضیح عکس '+(index+1));caption.placeholder='توضیح فضا، مثلاً اتاق خواب';
 const actions=an('div','','stay-actions');actions.append(ab(index===0?'تصویر اصلی':'انتخاب تصویر اصلی',()=>run(async()=>{await aapi(adminMode?adminPath+'/photo-update':'/photo-update',{id:p.id,caption:caption.value,cover:true});await updateCurrent();})),ab('ذخیره توضیح',()=>run(async()=>{await aapi(adminMode?adminPath+'/photo-update':'/photo-update',{id:p.id,caption:caption.value});await updateCurrent();})),ab('حذف',()=>{if(confirm('این تصویر حذف شود؟'))run(async()=>{await aapi(adminMode?adminPath+'/photo-update':'/photo-update',{id:p.id,remove:true});await updateCurrent();});}));card.append(img,caption,actions);box.append(card);
 }document.getElementById('stay-upload-status').textContent=(current?.photos?.length||0)+' عکس از حداکثر ۲۰ عکس؛ حداقل ۵ عکس لازم است.';}
async function updateCurrent(){if(!current)return;current=(await aapi(actionPath(''))).accommodation;renderPhotos();}
const photoInput=document.getElementById('stay-photo-upload');
photoInput.onchange=()=>{
 const files=[...photoInput.files];
 if(!files.length)return;
 photoInput.disabled=true;
 run(async()=>{
  if(files.length+(current?.photos?.length||0)>20)throw Error('حداکثر ۲۰ عکس برای هر اقامتگاه مجاز است.');
  const progress=document.getElementById('stay-upload-status'),failures=[];
  let uploaded=0;
  for(const [i,file] of files.entries()){
   try{
    progress.textContent='آماده‌سازی عکس '+(i+1)+' از '+files.length+' به WebP…';
    const webp=await encodeStayPhoto(file);
    if(!current)await save(false);
    progress.textContent='بارگذاری عکس '+(i+1)+' از '+files.length+'…';
    const response=await fetch('/api/accommodations'+actionPath('/photos'),{method:'POST',headers:{'Content-Type':'image/webp'},body:webp});
    const data=await response.json();
    if(!response.ok)throw Error(data.error||'بارگذاری ناموفق بود.');
    uploaded++;
   }catch(error){failures.push(file.name+': '+error.message);}
  }
  if(uploaded){await updateCurrent();await load();}
  if(failures.length){renderPhotos();throw Error(failures.join(' | '));}
  progress.textContent=uploaded+' عکس به‌صورت WebP ذخیره شد؛ '+(current?.photos?.length||0)+' عکس در گالری.';
 }).finally(()=>{photoInput.value='';photoInput.disabled=false;});
};
async function loadCalendar(){if(!current)return;calendarData=await aapi(actionPath('/calendar')+'?start='+accommodationToday()+'&end='+accommodationAddDays(accommodationToday(),730));refreshCalendar();}
function refreshCalendar(){
 if(!calendar){calendar=mountAccommodationCalendar(document.getElementById('stay-host-calendar'),{startInput:field('calendar.start'),endInput:field('calendar.end'),host:true,getDay:date=>{
 const row=calendarData.calendar.find(r=>r.date===date),busy=calendarData.busy.some(r=>r.date===date),a=read(),day=new Date(date+'T12:00:00Z').getUTCDay();return {busy,blocked:row?.state==='blocked'||!a.rules.weekdays.includes(day),price:row?.price??([4,5].includes(day)?a.pricing.weekendPrice:a.pricing.basePrice)};
 }});}else calendar.render();
}
document.getElementById('stay-apply-calendar').onclick=()=>run(async()=>{
 if(!current)await save(false);const price=field('calendar.price').value,min=field('calendar.minNights').value;
 await aapi(actionPath('/calendar'),{start:field('calendar.start').value,end:field('calendar.end').value,state:field('calendar.state').value==='بسته'?'blocked':'open',price:price===''?null:Number(price),minNights:min===''?null:Number(min)});
 await updateCurrent();await loadCalendar();await load();document.getElementById('stay-calendar-status').textContent='موجودی و نرخ بازه ذخیره شد.';
});
function review(){
 const a=read(),box=document.getElementById('stay-review'),dl=an('dl');box.replaceChildren();
 for(const [label,value]of [['عنوان',a.title],['نوع',a.type+' · '+a.details.privacy],['میزبان',a.host.name],['شهر',a.province+'، '+a.city],['نشانی',a.location.address],['لوکیشن',a.location.latitude!==null&&a.location.longitude!==null?a.location.latitude+', '+a.location.longitude:'انتخاب نشده'],['ظرفیت',a.details.baseGuests+' پایه / '+a.details.maxGuests+' حداکثر'],['نرخ پایه',money(a.pricing.basePrice)],['آخر هفته',money(a.pricing.weekendPrice)],['ورود / خروج',a.rules.checkIn+' تا '+a.rules.checkInUntil+' / '+a.rules.checkOut],['لغو رزرو',cancellationText(a.rules)],['تصاویر',(current?.photos.length||0)+' عکس'],['امکانات',a.details.amenities.join('، ')]])dl.append(an('dt',label),an('dd',value||'تکمیل نشده'));
 box.append(dl);try{accommodationValidate({...a,declaration:true},current?.photos.length||0,true);}catch(e){box.append(an('p','برای انتشار: '+e.message,'stay-error'));}
}
document.getElementById('stay-next').onclick=()=>run(async()=>{await save(false);await load();showStep(Math.min(6,step+1));});
document.getElementById('stay-prev').onclick=()=>showStep(Math.max(0,step-1));
document.getElementById('stay-save-draft').onclick=()=>run(async()=>{await save(false);await load();});
document.getElementById('stay-publish').onclick=()=>run(async()=>{await save(true);await load();editor.hidden=true;status.className='stay-success';status.replaceChildren(an('span','درخواست انتشار اقامتگاه برای بررسی تیم همسفر ثبت شد. '));status.scrollIntoView({block:'center'});});
document.getElementById('stay-new').onclick=()=>{if(working)return;openEditor(null);};
document.getElementById('stay-close-editor').onclick=()=>{if(confirm('فرم بسته شود؟ تغییرات پس از آخرین ذخیره نگهداری نمی‌شوند.')){roomDrafts.reset();if(adminMode)location.href=backURL;else editor.hidden=true;}};
document.getElementById('stay-refresh').onclick=load;form.addEventListener('submit',e=>e.preventDefault());
if(adminMode){
 status.textContent='در حال دریافت اطلاعات برای ویرایش مدیریتی…';
 try{
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(adminId))throw Error('شناسهٔ اقامتگاه معتبر نیست.');
  openEditor((await aapi(adminPath)).accommodation);status.textContent='';
 }catch(e){status.textContent='';aerror(errorBox,e);}
}else {
 await load();
 const requestedId=stayPageParams.get('edit');
 if(requestedId){
  const selected=listings.find(item=>item.id===requestedId);
  if(selected)openEditor(selected);
  else aerror(errorBox,Error('اقامتگاه انتخاب‌شده در مجموعه‌های قابل ویرایش این حساب نیست.'));
 }
}
