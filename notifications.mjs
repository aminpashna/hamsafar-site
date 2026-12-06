import {androidDevice} from './android-runtime.mjs';
import {readPlannerSessions} from './planner-sessions.mjs';
import {cleanNotificationSettings,notificationAllowed,quietNotificationHour,localNotificationTrips,tripReminderItems,notificationFeedEvents,safeNotificationHref} from './notification-core.mjs';
const settingsKey='hamsafar-notification-settings-v1',inboxKey='hamsafar-notification-inbox-v1',deviceKey='hamsafar-notification-device-v1';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
let settings=cleanNotificationSettings(read(settingsKey,{})),saved=read(inboxKey,{}),items=Array.isArray(saved.items)?saved.items.filter(item=>item&&typeof item.id==='string'&&Number.isFinite(item.at)&&['reminders','changes','messages'].includes(item.category)&&typeof item.title==='string'&&typeof item.body==='string').slice(0,100):[],snapshot=saved.snapshot??null,user=null,authenticated=false;
let serverTrips=[],loading=false,initialized=false,driving=false,menu,badge,list,toggle,toast,nativeSignature='',lastPageTripSignature='';
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const labels={reminders:'یادآوری شروع سفر',changes:'تغییر برنامهٔ سفر',messages:'پیام همسفران'};
const number=new Intl.NumberFormat('fa-IR');
function status(text){const el=document.getElementById('notification-status');if(el)el.textContent=text;}
function persist(){try{localStorage.setItem(inboxKey,JSON.stringify({items:items.slice(0,100),snapshot}));}catch{status('ذخیرهٔ اعلان‌ها روی این دستگاه ممکن نشد.');}}
const localTrips=()=>localNotificationTrips(readPlannerSessions().plans);
function allTrips(){const seen=new Set(serverTrips.map(trip=>trip.id));return [...serverTrips,...localTrips().filter(trip=>!seen.has(trip.id))];}
const visibleItems=()=>items.filter(item=>item.local||authenticated&&item.user===user).filter(item=>notificationAllowed(settings,item.category,item.trip));
function deviceStatus(){
 const device=androidDevice();
 if(typeof device?.notificationState==='function')try{return {...JSON.parse(device.notificationState()),native:true};}catch{}
 return {native:false,supported:typeof Notification!=='undefined',enabled:read(deviceKey,false)===true&&globalThis.Notification?.permission==='granted',permitted:globalThis.Notification?.permission==='granted'};
}
function syncNative(){
 const device=androidDevice();if(typeof device?.configureNotifications!=='function')return;
 const groups=new Set(serverTrips.map(trip=>trip.id));
 const reminders=tripReminderItems(localTrips().filter(trip=>!groups.has(trip.id)),settings).filter(item=>item.at>Date.now());
 const payload=JSON.stringify({settings,reminders});if(payload===nativeSignature)return;
 try{device.configureNotifications(payload);nativeSignature=payload;}catch{status('تنظیم اعلان‌های دستگاه انجام نشد؛ دوباره تلاش کن.');}
}
function markRead(id){const item=items.find(item=>item.id===id);if(item)item.read=true;try{androidDevice()?.dismissNotification?.(id);}catch{}persist();render();}
function notifyBrowser(item){
 const state=deviceStatus();if(state.native||!state.enabled||quietNotificationHour(settings)||driving||item.quiet)return;
 try{const n=new Notification(item.title,{body:item.body,tag:item.id,icon:'./hamsafar-symbol.png'});n.onclick=()=>{markRead(item.id);window.focus();location.assign(safeNotificationHref(item.href));n.close();};}catch{}
}
function showToast(item){
 if(document.hidden||driving||item.quiet||quietNotificationHour(settings))return;
 if(!toast){toast=node('aside','','notification-toast');toast.setAttribute('role','status');document.body.append(toast);}
 const close=node('button','×');close.type='button';close.setAttribute('aria-label','بستن اعلان');close.onclick=()=>toast.hidden=true;
 const link=node('a',item.title);link.href=safeNotificationHref(item.href);link.onclick=()=>markRead(item.id);
 toast.replaceChildren(close,link);toast.hidden=false;clearTimeout(toast.hideTimer);toast.hideTimer=setTimeout(()=>toast.hidden=true,8000);
}
function appendEvents(events){
 const fresh=[];for(const event of events){if(items.some(item=>item.id===event.id))continue;const item={...event,href:safeNotificationHref(event.href),local:event.category==='reminders',user:event.category==='reminders'?null:user,read:false};items.unshift(item);fresh.push(item);}
 items=items.slice(0,100);if(!fresh.length)return;
 persist();render();const audible=fresh.find(item=>!item.quiet);if(audible){showToast(audible);notifyBrowser(audible);}
}
function checkReminders(){
 const now=Date.now();appendEvents(tripReminderItems(allTrips(),settings,now).filter(item=>item.at<=now&&item.expires>now));syncNative();renderTrips();
}
async function refresh(){
 if(loading||document.hidden)return;loading=true;
 try{
  const response=await fetch('/api/groups/notifications',{signal:AbortSignal.timeout(12000)});
  if(response.status===401){
   authenticated=false;user=null;serverTrips=[];nativeSignature='';
   try{androidDevice()?.notificationFeed?.(JSON.stringify({signedOut:true}));}catch{}
   render();checkReminders();status('برای دریافت پیام‌ها و تغییر برنامهٔ گروه، وارد حساب همسفر شو.');return;
  }
  if(!response.ok)throw Error('دریافت اعلان‌های گروه موقتاً ممکن نیست؛ یادآوری‌های ذخیره‌شده فعال می‌مانند.');
  const feed=await response.json();if(typeof feed.user!=='string'||!Array.isArray(feed.trips)||!Array.isArray(feed.messages))throw Error('پاسخ اعلان‌ها معتبر نبود.');
  authenticated=true;user=feed.user;serverTrips=feed.trips;
  const activeChannels=new Set(feed.messages.map(item=>item.id.slice(0,item.id.lastIndexOf(':'))));
  for(const item of items)if(item.category==='messages'&&item.user===user&&!activeChannels.has(item.id.slice(0,item.id.lastIndexOf(':')))){item.read=true;try{androidDevice()?.dismissNotification?.(item.id);}catch{}}
  const update=notificationFeedEvents(snapshot,feed,settings);if(update.reset)items=items.filter(item=>item.local);
  snapshot=update.snapshot;appendEvents(update.events);persist();render();checkReminders();
  try{androidDevice()?.notificationFeed?.(JSON.stringify(feed));}catch{}
  status('اعلان‌های سفر به‌روز هستند.');
 }catch(error){status(error.message);}finally{loading=false;}
}
function changeSettings(update){settings=cleanNotificationSettings(update);try{localStorage.setItem(settingsKey,JSON.stringify(settings));}catch{status('تنظیمات ذخیره نشد؛ فضای ذخیرهٔ دستگاه را بررسی کن.');return;}nativeSignature='';syncNative();render();renderControls();status('تنظیمات اعلان‌های این دستگاه ذخیره شد.');}
function checkbox(text,checked,change){const label=node('label','','notification-toggle'),input=node('input');input.type='checkbox';input.checked=checked;input.onchange=()=>change(input.checked);label.append(input,node('span',text));return label;}
function renderControls(){
 const host=document.getElementById('notification-controls');if(!host)return;host.replaceChildren();
 for(const [key,label] of Object.entries(labels))host.append(checkbox(label,settings[key],value=>changeSettings({...settings,[key]:value})));
 host.append(node('p','یادآوری پیش‌فرض حدود یک روز و ۳۰ دقیقه پیش از اولین حرکت سفر است. برای برنامه‌ای که ساعت حرکت ندارد، یادآوری زمانی ساخته نمی‌شود.'));
 host.append(checkbox('ساعت سکوت؛ اعلان‌ها بی‌صدا برسند',settings.quiet,value=>changeSettings({...settings,quiet:value})));
 const hours=node('div','','notification-hours');
 for(const [key,label] of [['quietFrom','از ساعت'],['quietTo','تا ساعت']]){const select=node('select');select.setAttribute('aria-label',label+' سکوت');for(let i=0;i<24;i++)select.add(new Option(number.format(i)+':۰۰',i));select.value=settings[key];select.onchange=()=>changeSettings({...settings,[key]:Number(select.value)});hours.append(node('span',label),select);}host.append(hours);
 const state=deviceStatus(),actions=node('div','','notification-device-actions');
 const enable=node('button',state.enabled?'غیرفعال‌کردن اعلان‌های دستگاه':'فعال‌سازی اعلان‌های دستگاه');enable.type='button';enable.onclick=async()=>{
  try{
   const device=androidDevice();
   if(state.native){if(state.enabled)device.disableNotifications();else device.enableNotifications();syncNative();}
   else if(state.enabled)localStorage.setItem(deviceKey,'false');
   else if(typeof Notification!=='undefined'){const permission=await Notification.requestPermission();localStorage.setItem(deviceKey,JSON.stringify(permission==='granted'));}
   else status('این مرورگر اعلان دستگاه را پشتیبانی نمی‌کند؛ مرکز اعلان‌ها همچنان در دسترس است.');
  }catch{status('فعال‌سازی اعلان دستگاه ممکن نشد.');}renderControls();
 };actions.append(enable);
 if(state.native){const system=node('button','تنظیمات اعلان اندروید');system.type='button';system.onclick=()=>androidDevice()?.notificationSettings?.();actions.append(system);}
 host.append(actions,node('p',state.native?(state.enabled?'اعلان‌های دستگاه فعال‌اند.':'اعلان دستگاه خاموش است؛ برای نمایش روی گوشی اجازه بده.')+' یادآوری سفر زمان‌بندی می‌شود. پیام‌ها و تغییر برنامه در پس‌زمینه دوره‌ای بررسی می‌شوند؛ محدودیت باتری و اینترنت می‌تواند دریافت را عقب بیندازد. زمان یادآوری‌ها تقریبی است.':'در وب، دریافت اعلان و یادآوری به بازبودن همسفر وابسته است. برای یادآوری با بسته‌بودن برنامه از نسخهٔ جدید اندروید استفاده کن.','notification-device-status'));
 if(!authenticated){const login=node('a','ورود به همسفر برای اعلان‌های گروه');login.href='/signin-with-chatgpt?return_to=%2Fnotifications.html';login.target='_top';host.append(login);}
}
function renderTrips(){
 const host=document.getElementById('notification-trips');if(!host)return;
 const trips=allTrips(),signature=JSON.stringify([trips,settings]);if(signature===lastPageTripSignature)return;lastPageTripSignature=signature;const open=new Set([...host.querySelectorAll('details[open]')].map(row=>row.dataset.trip));host.replaceChildren();
 host.append(node('p','خاموش‌کردن یک دسته در تنظیمات بالا، آن دسته را برای همهٔ سفرها خاموش می‌کند. زمان یادآوری طبق ساعت همین دستگاه محاسبه می‌شود.'));
 if(!trips.length){host.append(node('p','پس از ذخیرهٔ برنامه یا پیوستن به سفر، تنظیمات آن اینجا می‌آید.'));return;}
 for(const trip of trips){const row=node('details','','notification-trip');row.dataset.trip=trip.id;row.open=open.has(trip.id);row.append(node('summary',trip.title+(trip.closed?' · پایان‌یافته':'')));
  for(const [key,label] of Object.entries(labels)){const control=checkbox(label,notificationAllowed(settings,key,trip.id),value=>{const next=structuredClone(settings);next.trips[trip.id]={...next.trips[trip.id],[key]:value};changeSettings(next);});control.querySelector('input').disabled=!settings[key];row.append(control);}
  if(trip.start)row.append(node('p','شروع برنامه: '+trip.start.date+'، '+trip.start.time));else row.append(node('p','زمان حرکت هنوز در برنامه ثبت نشده است؛ یادآوری پس از ثبت ساعت فعال می‌شود.'));
  host.append(row);
 }
}
function itemLink(item){const a=node('a','','notification-item');a.href=safeNotificationHref(item.href);a.dataset.unread=String(!item.read);a.append(node('strong',item.title),node('p',item.body),node('small',new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'short'}).format(new Date(item.at))));a.addEventListener('click',()=>markRead(item.id));return a;}
function render(){
 const shown=visibleItems(),unread=shown.filter(item=>!item.read).length;
 if(badge){badge.hidden=!unread;badge.textContent=number.format(unread);toggle.setAttribute('aria-label','اعلان‌ها'+(unread?'، '+number.format(unread)+' خوانده‌نشده':''));list.replaceChildren();for(const item of shown.slice(0,5)){const li=node('li');li.append(itemLink(item));list.append(li);}if(!shown.length)list.append(node('li','اعلان تازه‌ای نداری.'));const li=node('li'),a=node('a','همهٔ اعلان‌ها و تنظیمات','notification-menu-footer');a.href='./notifications.html';li.append(a);list.append(li);}
 const host=document.getElementById('notification-items');if(host){host.replaceChildren(...shown.map(itemLink));if(!shown.length)host.append(node('p','اعلان‌های سفرت اینجا نمایش داده می‌شوند.'));}
 renderTrips();
}
export function mountNotifications(header){
 if(!header||initialized)return;initialized=true;
 const css=node('link');css.rel='stylesheet';css.href='./notifications.css';document.head.append(css);
 menu=node('details','','workspace-account chat-notifications');toggle=node('summary');const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('width','20');icon.setAttribute('height','20');icon.setAttribute('aria-hidden','true');icon.innerHTML='<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>';
 badge=node('span','','chat-notification-count');toggle.append(icon,node('span','اعلان‌ها'),badge);list=node('ul','','workspace-account-links');menu.append(toggle,list);header.prepend(menu);
 if(new URLSearchParams(location.search).get('messages')==='1')menu.open=true;
 document.addEventListener('click',event=>{if(!menu.contains(event.target))menu.open=false;});menu.addEventListener('keydown',event=>{if(event.key==='Escape'){menu.open=false;toggle.focus();}});menu.addEventListener('toggle',()=>{if(menu.open)void refresh();});
 document.getElementById('notification-read-all')?.addEventListener('click',()=>{for(const item of visibleItems())markRead(item.id);});
 document.addEventListener('hamsafar-planner-sessions-changed',checkReminders);window.addEventListener('storage',()=>{settings=cleanNotificationSettings(read(settingsKey,{}));checkReminders();render();renderControls();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkReminders();void refresh();}});window.addEventListener('pageshow',()=>{checkReminders();void refresh();});
 document.addEventListener('hamsafar-guidance-start',()=>{driving=true;if(toast)toast.hidden=true;});document.addEventListener('hamsafar-guidance-stop',()=>{driving=false;});
 document.addEventListener('hamsafar-notification-permission',()=>{nativeSignature='';syncNative();renderControls();});
 render();renderControls();checkReminders();void refresh();setInterval(()=>{checkReminders();void refresh();},30000);
}
