import {googlePlaceLink} from './google-maps-client.mjs';
import {readPlannerSessions,canResume,canResumeSharedTrip,removePlannerSessions} from './planner-sessions.mjs';
import {cover} from './experience-gallery.mjs';
import {drawInviteQR} from './invite-qr.mjs';
import {offlineHTML,downloadOffline} from './offline-trip.mjs';
const groupPhotos={
 'استانبول':'group-istanbul','تهران':'group-tehran','شیراز':'group-shiraz','اصفهان':'group-isfahan',
 'کاشان':'group-kashan','رشت':'group-rasht','مشهد':'group-mashhad','تبریز':'group-tabriz',
 'یزد':'group-yazd','کیش':'group-kish','چالوس':'group-chalus','بندر عباس':'group-bandar-abbas',
 'بندرعباس':'group-bandar-abbas'
};
function groupPhoto(place){
 const name=place.trim().replaceAll('ي','ی').replaceAll('ك','ک').replace(/\u200c/g,' ');
 return Object.hasOwn(groupPhotos,name)?groupPhotos[name]:undefined;
}
const get=id=>document.getElementById('group-'+id);
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text??''});
const number=new Intl.NumberFormat('fa-IR');
const dayDate=new Intl.DateTimeFormat('fa-IR',{month:'long',day:'numeric',timeZone:'UTC'});
const date=new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',dateStyle:'full',timeStyle:'short'});
const params=new URLSearchParams(location.search);
const fragment=new URLSearchParams(location.hash.slice(1));
let tripId=params.get('trip');
const localPlanId=params.get('saved');
let trip, snapshot, reminderTimer, refreshing=false;
let draft;
try {
 const payload=fragment.get('create') || (params.has('create') && sessionStorage.getItem('hamsafar-group-draft'));
 if(payload) draft=JSON.parse(payload);
} catch {}
const invite=fragment.get('join')||params.get('join');
const status=text=>{get('status').textContent=text;};

async function api(path='',body) {
 const options=body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{};
 const response=await fetch('/api/groups'+path,options);
 const data=await response.json().catch(()=>null);
 if(!response.ok || !data) throw Error(data?.error??'ابتدا وارد حساب همسفر شو یا اتصال را بررسی کن.');
 return data;
}
function button(label,action) {
 const item=node('button',label);
 item.type='button';
 item.addEventListener('click',()=>run(action,item));
 return item;
}
async function run(action,control) {
 if(control) control.disabled=true;
 try { await action(); }
 catch(error) { status(error.message||'عملیات انجام نشد. دوباره تلاش کن.'); }
 finally { if(control) control.disabled=false; }
}
function link(label,href,external=false) {
 const item=node('a',label);
 item.href=href;
 if(external) {item.target='_blank';item.rel='noopener noreferrer';}
 return item;
}
const map=query=>'https://www.google.com/maps/search/?'+new URLSearchParams({api:1,query});
const endpoint=()=>'/'+tripId;
const send=async changes=>{await api(endpoint(),changes);await refresh(true);};
function qr(text) { drawInviteQR(get('qr'),text); }
function updateOptions(select,plan) {
 const before=select.value;
 const options=plan.map(({title},index)=>new Option(title,String(index)));
 if(select.options.length===options.length && options.every((item,index)=>item.text===select.options[index].text)) return;
 select.replaceChildren(...options);
 if([...select.options].some(option=>option.value===before)) select.value=before;
}
const edit=get('edit-form');
function fillStop() {
 const stop=trip.plan[Number(edit.elements.stop.value)];
 if(!stop) return;
 for(const field of ['title','time','map']) edit.elements[field].value=stop[field];
}
edit.elements.stop.addEventListener('change',fillStop);

let audio;
function enableReminders() {
 try {
  const AudioClass=window.AudioContext||window.webkitAudioContext;
  if(AudioClass) {
   audio??=new AudioClass();
   audio.resume().catch(()=>{});
  }
 } catch {}
 status('یادآوری صدا هنگام باز بودن صفحه فعال شد.');
}
function remind() {
 const meeting=trip?.meeting;
 if(!meeting || trip.closed) return;
 clearTimeout(reminderTimer);
 const due=meeting.at-Date.now()-600000;
 if(due>0) {
  reminderTimer=setTimeout(remind,Math.min(due,2147483647));
  return;
 }
 if(meeting.at<=Date.now()) return;
 const already='hamsafar-reminder:'+meeting.id;
 try {
  if(sessionStorage.getItem(already)) return;
  sessionStorage.setItem(already,'1');
 } catch {}
 status('کمتر از ده دقیقه تا قرار «'+meeting.label+'» باقی مانده.');
 if(audio?.state==='running') {
  const oscillator=audio.createOscillator(), gain=audio.createGain();
  oscillator.frequency.value=660;
  gain.gain.value=.12;
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime+.5);
 }
}
function renderMeeting() {
 const meeting=trip.meeting, container=get('meeting');
 container.replaceChildren();
 clearTimeout(reminderTimer);
 if(!meeting) {
  container.append(node('p','هنوز قراری ثبت نشده.'));
  return;
 }
 container.append(node('strong',meeting.label),node('p',date.format(meeting.at)),
  link('دیدن نقطهٔ قرار روی نقشه',map(meeting.lat+','+meeting.lng),true));
 const arrivals=trip.members.filter(member=>member.arrived===meeting.id);
 container.append(node('p',arrivals.length?'رسیده‌اند: '+arrivals.map(member=>member.name).join('، '):'هنوز کسی اعلام رسیدن نکرده.'));
 if(trip.invite && !trip.closed && !arrivals.some(member=>member.me)) {
  container.append(button('رسیدم',()=>send({action:'arrive',meeting:meeting.id})));
 }
 if(!trip.closed) container.append(button('فعال‌کردن صدای یادآوری',enableReminders));
 remind();
}
function render() {
 const owner=!!trip.invite;
 get('title').textContent=trip.title;
 const saved=owner?readPlannerSessions().plans.find(plan=>plan.groupId===trip.id):null;
 const resume=get('resume');
 resume.hidden=!canResumeSharedTrip(trip);
 if(!resume.hidden)resume.href='./?'+new URLSearchParams(canResume(saved)?{resume:saved.id}:{resumeGroup:trip.id});
 else resume.removeAttribute('href');
 get('chat').href='./trip-chat.html?trip='+encodeURIComponent(trip.id);
 for(const section of ['meet','plan','album']) get(section).hidden=false;
 get('invite').hidden=!owner || trip.closed;
 get('meeting-form').hidden=edit.hidden=get('close').hidden=!owner || trip.closed;
 get('post-form').hidden=!owner || trip.closed;
 get('role').textContent=owner?'تو برگزارکنندهٔ این سفر هستی و برنامه را مدیریت می‌کنی.':'مدیریت با برگزارکننده است؛ تو برنامه و تغییراتش را می‌بینی.';
 get('album-title').textContent=trip.closed?'آلبوم سفر گروهی':'عکس‌ها و یادداشت‌ها';
 if(owner && !trip.closed) {
  const url=location.origin+location.pathname+'?join='+trip.invite;
  if(get('link').value!==url) {get('link').value=url;qr(url);}
  get('share').hidden=!navigator.share;
 }
 get('members').hidden=false;
 get('member-list').replaceChildren(...trip.members.map(member=>node('li',member.name+(member.organizer?' · برگزارکننده':member.role?' · '+member.role:'')+(member.me?' · تو':''))));
 const workspaceTrip={title:trip.title,plan:trip.plan,step:trip.step};
 get('plan').dataset.workspaceTrip=JSON.stringify(workspaceTrip);
 document.dispatchEvent(new CustomEvent('hamsafar-shared-trip-ready',{detail:workspaceTrip}));
 renderMeeting();
 const places=[...new Set(trip.plan.map(stop=>stop.city).filter(Boolean))];
 const days=new Set(trip.plan.map(stop=>stop.date).filter(Boolean));
 const overview=node('div');
 overview.className='group-trip-overview';
 overview.append(node('strong',[number.format(days.size)+' روز',number.format(trip.plan.length)+' توقف',number.format(trip.members.length)+' همسفر',trip.closed?'پایان‌یافته':'در جریان'].join(' · ')));
 const route=node('ol');route.className='experience-route-points';
 for(const place of places)route.append(node('li',place));
 overview.append(route);
 if(places.length){
  const mapLink=places.length>1?'https://www.google.com/maps/dir/?'+new URLSearchParams({api:1,origin:places[0],destination:places.at(-1)}):map(places[0]);
  overview.append(link('نمایش مسیر روی نقشه',mapLink,true));
 }
 get('overview').replaceChildren(overview);
 get('current').textContent='توقف جاری: '+trip.plan[trip.step].title;
 get('stops').replaceChildren(...trip.plan.map((stop,index)=>{
  const row=node('li');
  if(stop.date&&stop.date!==trip.plan[index-1]?.date){
   const dateValue=new Date(stop.date+'T00:00:00Z');
   if(Number.isFinite(dateValue.valueOf()))row.append(node('h3',dayDate.format(dateValue)));
  }
  const card=node('div');card.className='group-stop-card';
  card.append(node('strong',stop.title),node('span',[stop.time,stop.city].filter(Boolean).join(' · ')));
  row.append(card);
  row.id='group-stop-'+index;
  if(index===trip.step) row.setAttribute('aria-current','step');
  if(stop.googlePlaceId)card.append(link('مکان در گوگل',googlePlaceLink(stop.googlePlaceId),true));
  else if(stop.map) card.append(link('نقشهٔ توقف',map(stop.map),true));
  return row;
 }));
 updateOptions(get('post-form').elements.stop,trip.plan);
 const first=!edit.elements.stop.options.length;
 updateOptions(edit.elements.stop,trip.plan);
 if(first || !edit.contains(document.activeElement)) fillStop();
 get('posts').replaceChildren(...trip.posts.map(post=>{
  const item=node('article');
  item.append(node('strong',[post.name,trip.plan[post.stop]?.title,post.kind==='suggestion'?'پیشنهاد':''].filter(Boolean).join(' · ')));
  if(post.note) item.append(node('p',post.note));
  if(post.hasPhoto) {
   const image=node('img');
   image.src='/api/groups'+endpoint()+'/photo/'+post.id;
   image.alt='عکس '+post.name+' از سفر';
   image.loading='lazy';
   item.append(image);
  }
  if(owner && trip.closed && post.mine && post.kind==='memory') item.append(button(post.published?'برداشتن از سفرهای تجربه‌شده':'انتشار در سفرهای تجربه‌شده',async()=>{
   if(!post.published && !confirm('این عکس و یادداشت برای افراد دارای دسترسی به همسفر نمایش داده شود؟')) return;
   await send({action:'publish',post:post.id,publish:!post.published});
  }));
  return item;
 }));
}
async function refresh(force=false) {
 if(refreshing && !force) return;
 refreshing=true;
 try {
  const next=await api(endpoint()), compare=JSON.stringify(next);
  if(compare!==snapshot) {
   trip=next;
   render();
   snapshot=compare;
  }
 } finally {refreshing=false;}
}
function go(id) {
 location.replace(location.pathname+'?trip='+id);
}
function form(id,fn) {
 const element=get(id);
 element.addEventListener('submit',event=>{
  event.preventDefault();
  run(()=>fn(element.elements),event.submitter);
 });
}
form('entry',async fields=>{
 const name=fields.name.value;
 const result=invite?await api('/join',{invite,name}):await api('',{...draft,name});
 if(draft) try {sessionStorage.removeItem('hamsafar-group-draft');} catch {}
 go(result.id);
});
form('meeting-form',async fields=>{
 await send({action:'meeting',label:fields.label.value,at:Date.parse(fields.at.value+'+03:30'),
  lat:fields.lat.valueAsNumber,lng:fields.lng.valueAsNumber});
 status('قرار جدید برای اعضای سفر ثبت شد.');
});
get('location').addEventListener('click',()=>{
 if(!navigator.geolocation) {status('مختصات نقطهٔ قرار را وارد کن.');return;}
 navigator.geolocation.getCurrentPosition(({coords})=>{
  const fields=get('meeting-form').elements;
  fields.lat.value=coords.latitude;
  fields.lng.value=coords.longitude;
 },()=>status('موقعیت پیدا نشد. مختصات را از نقشه وارد کن.'),{timeout:10000});
});
get('copy').addEventListener('click',()=>run(async()=>{
 try {await navigator.clipboard.writeText(get('link').value);status('لینک دعوت کپی شد.');}
 catch {get('link').select();status('متن انتخاب‌شده را کپی کن.');}
},get('copy')));
get('share').addEventListener('click',()=>run(async()=>{
 try {await navigator.share({title:'همسفر شویم',url:get('link').value});}
 catch(error) {if(error.name!=='AbortError') throw error;}
},get('share')));
form('edit-form',async fields=>{
 await send({action:'stop',stop:Number(fields.stop.value),title:fields.title.value,time:fields.time.value,map:fields.map.value});
 status('توقف به‌روز شد.');
});
get('step').addEventListener('click',()=>run(()=>send({action:'step',step:Number(edit.elements.stop.value)}),get('step')));
get('close').addEventListener('click',()=>run(async()=>{
 if(confirm('سفر گروهی پایان یابد و عکس‌ها در آلبوم گروه بماند؟')) await send({action:'close'});
},get('close')));
get('post-form').elements.kind.addEventListener('change',event=>{
 get('photo-label').hidden=event.target.value!=='memory';
});
async function compress(file) {
 const bitmap=await createImageBitmap(file);
 const canvas=document.createElement('canvas');
 const scale=Math.min(1,800/Math.max(bitmap.width,bitmap.height));
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));
 canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const context=canvas.getContext('2d');
 context.fillStyle='#fff';
 context.fillRect(0,0,canvas.width,canvas.height);
 context.drawImage(bitmap,0,0,canvas.width,canvas.height);
 bitmap.close();
 for(const quality of [.75,.55,.35,.2]) {
  const photo=canvas.toDataURL('image/jpeg',quality);
  if(photo.length<=180000) return photo;
 }
 throw Error('عکس دیگری با حجم کمتر انتخاب کن.');
}
form('post-form',async fields=>{
 const kind=fields.kind.value, file=fields.photo.files[0];
 let photo=null;
 if(kind==='memory' && file) {
  if(file.size>25_000_000) throw Error('عکس کوچک‌تری انتخاب کن.');
  try {photo=await compress(file);} catch {throw Error('آماده‌کردن عکس ممکن نشد. یک عکس دیگر امتحان کن.');}
 }
 await send({action:'post',stop:Number(fields.stop.value),kind,note:fields.note.value,photo});
 fields.note.value=fields.photo.value='';
 status('برای گروه ثبت شد.');
});

function setResumeLink(anchor,plan){
 anchor.hidden=!canResume(plan);
 if(!anchor.hidden)anchor.href='./?'+new URLSearchParams({resume:plan.id});
 else anchor.removeAttribute('href');
}

function showLocalPlan(){
 const saved=readPlannerSessions().plans.find(plan=>plan.id===localPlanId);
 if(!saved){status('برنامهٔ ذخیره‌شده روی این دستگاه پیدا نشد.');return;}
 get('title').textContent=saved.title;
 get('local-plan').hidden=false;
 setResumeLink(get('local-resume'),saved);
 const sections=(saved.days??saved.plan.map(day=>({day,entries:[]}))).map(({day,entries},index)=>({
  title:'روز '+number.format(index+1)+' · '+day.city+' · '+day.date,
  text:entries.map(entry=>entry.title).join('\n')||day.activity||[day.from,day.city].filter(Boolean).join(' تا ')
 }));
 get('local-days').replaceChildren(...sections.map(section=>{
  const row=node('li');
  const stops=node('ul');
  stops.append(...section.text.split('\n').map(text=>node('li',text)));
  row.append(node('strong',section.title),stops);
  return row;
 }));
 get('local-offline').addEventListener('click',()=>{
  downloadOffline(offlineHTML({title:saved.title,summary:'برنامهٔ ذخیره‌شدهٔ سفر',sections}));
 });
}

const deleteDialog=get('delete-dialog');
const deleteConfirm=get('delete-confirm');
const deleteBack=get('delete-back');
let deleteAction=null;

function requestDeletion(message,action){
 get('delete-message').textContent=message;
 get('delete-error').textContent='';
 deleteAction=action;
 deleteDialog.showModal();
}

deleteBack.addEventListener('click',()=>deleteDialog.close());
deleteDialog.addEventListener('cancel',event=>{if(deleteConfirm.disabled)event.preventDefault();});
deleteDialog.addEventListener('close',()=>{deleteAction=null;});
deleteConfirm.addEventListener('click',async()=>{
 if(!deleteAction||deleteConfirm.disabled)return;
 deleteConfirm.disabled=deleteBack.disabled=true;
 get('delete-error').textContent='';
 try{
  await deleteAction();
  deleteDialog.close();
 }catch(error){
  get('delete-error').textContent=error.message||'حذف انجام نشد. دوباره تلاش کن.';
 }finally{deleteConfirm.disabled=deleteBack.disabled=false;}
});

function deleteGroupButton(item,row){
 const remove=button('حذف سفر',()=>requestDeletion(
  'سفر «'+item.title+'» همراه با پیام‌ها و آلبومش برای همه اعضا حذف می‌شود. این حذف قابل بازگشت نیست.',async()=>{
  await api('/'+item.id,{action:'delete'});
  row.remove();
  if(!get('links').children.length){get('list-empty').hidden=false;get('list-empty').textContent='هنوز سفر مشترکی نداری.';}
  try{removePlannerSessions({groupId:item.id});showSavedPlans();}
  catch{status('سفر گروهی حذف شد. پاک کردن نسخهٔ ذخیره‌شده روی این دستگاه ممکن نشد.');return;}
  status('سفر «'+item.title+'» حذف شد.');
 }));
 remove.className='group-delete';
 remove.setAttribute('aria-label','حذف سفر '+item.title);
 return remove;
}

function showSavedPlans(){
 const {plans,active}=readPlannerSessions();
 get('planner-sessions').hidden=false;
 get('saved-empty').hidden=!!plans.length;
 get('saved-plans').replaceChildren(...plans.map(plan=>{
  const row=node('li');row.className='saved-plan-card';
  const expired=!canResume(plan),isActive=plan.id===active;
  const heading=node('div');heading.className='saved-plan-heading';
  const title=node('h3');title.append(link(plan.title,'?'+new URLSearchParams({local:'1',saved:plan.id})));
  const badge=node('span',isActive?'برنامهٔ فعال':expired?'پایان تاریخ سفر':'آمادهٔ سفر');
  badge.className='saved-plan-badge'+(isActive?' is-current':expired?' is-past':'');
  heading.append(title,badge);
  const details=node('p');details.className='saved-plan-meta';
  const duration=plan.days?.length??plan.plan?.length;
  const dates=[plan.input?.start,plan.input?.end].filter(value=>/^\d{4}-\d{2}-\d{2}$/.test(value??'')&&Number.isFinite(new Date(value+'T12:00:00Z').getTime()));
  const dateText=[...new Set(dates)].map(value=>dayDate.format(new Date(value+'T12:00:00Z'))).join(' تا ');
  details.textContent=[Number.isInteger(duration)&&duration>0?number.format(duration)+' روز':null,dateText].filter(Boolean).join(' · ')||'برنامهٔ ذخیره‌شدهٔ سفر';
  const actions=node('div');actions.className='saved-plan-actions';
  const primary=link(isActive?'ادامهٔ برنامه':expired?'دیدن برنامه':'فعال‌کردن سفر',isActive?'./':expired?'?'+new URLSearchParams({local:'1',saved:plan.id}):'./?'+new URLSearchParams({resume:plan.id}));
  primary.className='saved-plan-open';
  const remove=button('حذف',()=>requestDeletion('برنامهٔ «'+plan.title+'» از این دستگاه حذف شود؟',()=>{
   removePlannerSessions({planId:plan.id});
   showSavedPlans();
   status('برنامهٔ ذخیره‌شده حذف شد.');
  }));
  remove.className='group-delete';
  remove.setAttribute('aria-label','حذف برنامه '+plan.title);
  actions.append(primary,remove);row.append(heading,details,actions);
  return row;
 }));
}

if(localPlanId) {
 showLocalPlan();
} else if(tripId) {
 run(()=>refresh());
 const sync=()=>{if(!document.hidden) refresh().catch(()=>{});};
 setInterval(sync,5000);
 document.addEventListener('visibilitychange',()=>{sync();remind();});
} else if(invite || draft) {
 get('entry').hidden=false;
 get('enter').textContent=invite?'پیوستن به سفر':'ساخت سفر گروهی';
 if(draft) {
  get('title').textContent=draft.title;
  get('entry').elements.name.value=draft.name??'';
 }
 if(invite) run(async()=>{
  const info=await api('/invite/'+encodeURIComponent(invite));
  get('title').textContent=info.title;
  status('برای دیدن برنامه و ثبت سفر در «سفرهایی که به آن دعوت شده‌ام»، نامت را وارد کن و به سفر بپیوند.');
 });
} else {
 showSavedPlans();
 window.addEventListener('pageshow',showSavedPlans);
 get('list').hidden=false;
 if(params.has('local')&&location.hostname==='appassets.androidplatform.net'){
  get('links').append(link('سفرهای گروهی آنلاین','https://raftani-iran.butteryverbena1.chatgpt.site/group-trip.html'));
 }else run(async()=>{
  const trips=await api().catch(error=>{get('list-empty').textContent=error.message;throw error;});
  get('list-empty').hidden=!!trips.length;get('list-empty').textContent='هنوز سفر مشترکی نداری. پس از اشتراک برنامه، سفرت اینجا نمایش داده می‌شود.';
  const usedPhotos=new Set();
  get('links').replaceChildren(...trips.map(item=>{
   const row=node('li');
   row.className='experience-preview';
   const anchor=link('','?trip='+encodeURIComponent(item.id));
   const info=node('div');info.className='experience-preview-info';
   const places=item.places??[];
   const duration=item.days?number.format(item.days)+' روز':'';
   const destination=item.destination??'';
   const photo=groupPhoto(destination);
   const distinctPhoto=usedPhotos.has(photo)?undefined:photo;
   if(distinctPhoto)usedPhotos.add(distinctPhoto);
   info.append(node('h3',item.title),node('p',[destination,duration].filter(Boolean).join(' · ')),
    node('p',item.closed?'پایان‌یافته':'در جریان'));
   const open=node('span','دیدن برنامه');open.className='experience-card-action';info.append(open);
   anchor.append(cover({place:destination,photo:distinctPhoto,type:places.length>1?'route':'local'}),info);
   row.append(anchor);
   if(item.organizer){
    const actions=node('div');actions.className='shared-trip-actions';
    if(!item.closed&&canResume({input:{end:item.endDate}})){
     const saved=readPlannerSessions().plans.find(plan=>plan.groupId===item.id&&canResume(plan));
     const resume=link('','./?'+new URLSearchParams(saved?{resume:saved.id}:{resumeGroup:item.id}));
     resume.className='road-cta group-resume-cta';
     const icon=node('span','↻');icon.className='group-resume-icon';icon.setAttribute('aria-hidden','true');
     resume.append(icon,node('span','این برنامه را مجدداً فعال کن'));
     actions.append(resume);
    }
    actions.append(deleteGroupButton(item,row));row.append(actions);
   }
   return row;
  }));
  if(!trips.length&&!readPlannerSessions().plans.length)status('برای شروع، برنامهٔ یک سفر تازه را بساز.');
 });
}

get('offline').addEventListener('click',()=>{
 if(!trip) return;
 const program=trip.plan.map(stop=>[stop.date,stop.time,stop.title,stop.city,stop.map?'مکان: '+stop.map:''].filter(Boolean).join(' · ')).join('\n');
 const sections=[{title:'برنامهٔ سفر',text:program}];
 if(trip.meeting) sections.push({title:'قرار گروه',text:[trip.meeting.label,date.format(trip.meeting.at),'مختصات: '+trip.meeting.lat+', '+trip.meeting.lng].join('\n')});
 const notes=trip.posts.filter(post=>post.note).map(post=>post.name+' · '+post.note).join('\n\n');
 if(notes) sections.push({title:'یادداشت‌های برنامه',text:notes});
 downloadOffline(offlineHTML({title:trip.title,summary:'نسخهٔ ذخیره‌شده از برنامهٔ مشترک؛ مدیریت با برگزارکننده است.',sections}));
 status('بسته آماده شد. فایل HTML را روی دستگاه نگه دار تا بدون اینترنت باز شود.');
});
