import {icon,matchPartnerResources} from './dashboard-ui.mjs';
import {element as el,api,button,link,card,notice,number,loadInto} from '../../shared/account-ui.mjs';
import {typeLabels,stateBadge,selectField,editLink,resourceKey,dateLabel} from './partners-ui.mjs';
import {renderReservations} from './reservations-page.mjs';
import {renderRoomWorkspace} from '../accommodation-rooms/room-workspace.mjs';
import {renderOperations} from './operations-page.mjs';
import {renderFinance} from './finance-page.mjs';
import {renderSupport} from '../management/support-page.mjs';
import {renderCooperation} from '../account/cooperation.mjs';
const root=document.getElementById('partners-root');
const tabs=[['overview','پیشخوان'],['services','مجموعه‌ها و خدمات'],['reservations','رزروها'],
 ['operations','تقویم و موجودی'],['room-preview','پیش‌نمایش اقامتگاه'],['finance','دریافت‌ها و مالی'],['support','پیام و پشتیبانی'],['cooperation','همکاری و کارکنان']];
const sections=[
 ['accommodation','اقامتگاه‌داران','./management.html#accommodations','مدیریت اقامتگاه‌ها'],
 ['restaurant','رستوران‌داران','./admin.html#restaurants','مدیریت رستوران‌ها'],
 ['guide','همیاران سفر','./travel-partners.html?from=partners#partner-designer','طراحی برنامه همیار'],
];
let summary,selected='',activeType='',generation=0,panel,navigation,selector,alertArea,reservationFocus;
const key=()=> 'hamsafar.partnerSelection.'+summary.user.id;
function message(text){alertArea.replaceChildren(notice(text));}
function current(){return summary.resources.find(r=>resourceKey(r)===selected);}
function currentSection(){return sections.find(([type])=>type===activeType);}
function visibleResources(){
 return summary.user.isOwner ? summary.resources.filter(r=>r.type===activeType) : summary.resources;
}
function choose(resource){
 selected=resource?resourceKey(resource):'';
 if(resource)activeType=resource.type;
 try{localStorage.setItem(key(),selected);if(summary.user.isOwner)localStorage.setItem(key()+'.type',activeType);}catch{}
 refreshPicker();alertArea?.replaceChildren();void show();
}
function refreshPicker(){
 selector.replaceChildren();
 if(summary.user.isOwner){
  const groups=el('div','','partner-types');groups.setAttribute('role','group');groups.setAttribute('aria-label','نوع مجموعه یا خدمت');
  for(const [type,label]of sections){
   const item=button(label,()=>{
    if(type===activeType)return;
    activeType=type;
    choose(visibleResources()[0]);
    selector.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
   },'light');
   const count=summary.resources.filter(r=>r.type===type).length;
   item.replaceChildren(icon(type),el('span',label),el('small',number(count),'partner-type-count'));
   item.setAttribute('aria-label',label);
   item.setAttribute('aria-pressed',String(type===activeType));groups.append(item);
  }
  selector.append(groups);
 }
 const resources=visibleResources();
 if(!resources.length){
  if(summary.user.isOwner)selector.append(el('p','هنوز مجموعه یا خدمتی برای این بخش در محیط کاری نیست.','muted'));
  return;
 }
 const list=el('div','','partner-selection');
 const options=(rows)=>rows.map(r=>[
  resourceKey(r),(summary.user.isOwner?'':typeLabels[r.type]+' — ')+(r.name||'پیش‌نویس بدون نام')+(r.city?' · '+r.city:''),
 ]);
 const field=selectField('مجموعه یا خدمت فعال',options(resources),selected);
 const kind=el('div','','partner-selection-caption');
 function updateContext(){
  const resource=current();
  kind.replaceChildren();
  if(!resource)return;
  kind.append(stateBadge(resource.reviewState==='pending'?'pending':resource.status));
  if(resource.roleNames?.length)kind.append(el('span',resource.roleNames.join('، ')));
 }
 if(resources.length>=7){
  const search=el('label','پیدا کردن مجموعه','field partner-picker-search'), input=el('input');
  input.type='search';input.placeholder='نام یا شهر';search.append(input);
  const match=el('small','','muted');match.setAttribute('aria-live','polite');search.append(match);
  input.addEventListener('input',()=>{
   const matched=matchPartnerResources(resources,input.value);
   const current=resources.find(r=>resourceKey(r)===selected);
   const visible=current&&!matched.includes(current)?[current,...matched]:matched;
   field.input.replaceChildren(...options(visible).map(([v,label])=>Object.assign(el('option',label),{value:v})));
   field.input.value=selected;
   match.textContent=input.value.trim()?(matched.length?number(matched.length)+' گزینه در فهرست':'نتیجه‌ای نیست؛ مجموعهٔ فعال تغییر نکرد.'):'';
   if(matched.length&&input.value.trim()&&!matched.some(r=>resourceKey(r)===selected)){
    const placeholder=Object.assign(el('option','از نتیجه‌های جست‌وجو انتخاب کن'),{value:'',disabled:true,selected:true});
    field.input.prepend(placeholder);
   }
  });
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();field.input.focus();}});
  list.classList.add('partner-selection-searchable');list.append(search);
 }
 field.input.onchange=()=>{
  const resource=resources.find(r=>resourceKey(r)===field.input.value);
  if(!resource)return;
  selected=resourceKey(resource);
  try{localStorage.setItem(key(),selected);}catch{}
  updateContext();alertArea.replaceChildren();void show();
 };
 updateContext();list.append(field.wrap,kind);selector.append(list);
}
function pendingReservations(){
 reservationFocus={resource:selected,state:'pending'};
 if(location.hash==='#reservations')void show();else location.hash='reservations';
}
function stat(label,value,symbol,tone){
 const box=el('div','','partner-stat'+(tone?' partner-stat-attention':''));
 box.append(icon(symbol),el('div','','partner-stat-copy'));
 box.lastChild.append(el('span',label),el('strong',number(value)));
 return box;
}

async function overview(host,context){
 const resource=context.resource;
 const heading=el('header','','partner-view-head'), title=el('div');
 title.append(el('p','پیشخوان مجموعه','partner-eyebrow'),el('h2','امروز در '+resource.name));
 const time=el('span','','partner-view-date');time.append(icon('clock'),el('span',dateLabel(context.today)));
 heading.append(title,time);host.append(heading);
 const board=el('div','','partner-overview-grid'), main=el('div','','partner-overview-main'),side=el('div','','partner-overview-side');
 board.append(main,side);
 if(resource.permissions.reservationsRead){
  const data=await api('/partners/reservations?'+new URLSearchParams({type:resource.type,id:resource.id}));
  const guide=resource.type==='guide';
  const metrics=el('div','','partner-stats');
  metrics.dataset.metrics=guide?'2':'3';
  metrics.append(stat(guide?'کل درخواست‌ها':'کل رزروهای مجموعه',data.totals.total,'reservations'),
   stat(guide?'برنامه‌های باز':'رزروهای امروز',data.totals.today,'operations'));
  if(!guide)metrics.append(stat('منتظر پاسخ',data.totals.pending,'clock',data.totals.pending>0));
  host.append(metrics);
  if(data.totals.pending>0&&!guide){
   const task=el('section','','partner-pending'), copy=el('div');
   copy.append(el('h3',number(data.totals.pending)+' درخواست منتظر پاسخ'),el('p','برای دیدن درخواست‌ها، مستقیم به رزروهای در انتظار برو.'));
   const action=button('دیدن درخواست‌های در انتظار',pendingReservations);
   action.classList.add('primary');
   task.append(icon('clock'),copy,action);main.append(task);
  }
  const recent=card(guide?'آخرین درخواست‌ها':'آخرین رزروها');recent.classList.add('partner-board-card');
  if(!data.items.length){
   const empty=el('div','','partner-recent-empty');empty.append(icon('reservations'),el('p','هنوز رزروی برای این مجموعه ثبت نشده است.','muted'));
   recent.append(empty);
  }
  for(const b of data.items.slice(0,4)){
   const row=el('div','','partner-recent');row.append(el('strong',b.guest_name||'مسافر برنامه'),
    el('span',guide?'ثبت: '+dateLabel(b.created_at):dateLabel(b.start_date)),stateBadge(b.state));recent.append(row);
  }
  recent.append(link('همه رزروهای مجموعه','#reservations','partner-link'));main.append(recent);
 }else main.append(notice('نمایش رزروهای این مجموعه به مجوز مشاهده رزرو نیاز دارد.'));
 const work=card('دسترسی سریع');work.classList.add('partner-board-card');
 const actions=el('div','','partner-quick-links'),edit=editLink(resource);
 for(const [item,mark] of [
  [edit,'services'],
  [resource.type==='accommodation'&&resource.permissions.contentEdit?link('پیش‌نمایش اقامتگاه','#room-preview','partner-link'):null,'services'],
  [resource.permissions.inventoryManage?link(resource.type==='restaurant'?'موجودی غذا':'تقویم ظرفیت','#operations','partner-link'):null,'operations'],
  [resource.type==='accommodation'&&resource.permissions.reservationsRead?link('رزروها و جزئیات درخواست‌ها','#reservations','partner-link'):null,'reservations'],
  [link('پیام به تیم همسفر','#support','partner-link'),'support'],
 ])if(item){item.prepend(icon(mark));actions.append(item);}
 work.append(actions);side.append(work);
 const account=card('پیگیری‌های حساب');
 account.classList.add('partner-board-card');
 account.append(link(number(summary.counts.applications)+' همکاری در حال پیگیری','#cooperation','partner-account-link'),
  link(number(summary.counts.tickets)+' پروندهٔ پشتیبانی باز','#support','partner-account-link'));
 side.append(account);host.append(board);
}

function createLinks(){
 const grid=el('div','','partner-create-grid');
 for(const [title,description,href]of [
  ['اقامتگاه و بوم‌گردی','ثبت اطلاعات، تصاویر و تقویم اقامت','./register-accommodation.html?from=partners'],
  ['رستوران','ثبت شعبه، منو، میز و ساعات پذیرش','./register-restaurant.html?from=partners'],
  ['همیار سفر','طراحی برنامه و پکیج و پیگیری تأییدیه','./travel-partners.html?from=partners#partner-designer'],
 ]){const item=link('',href,'partner-create');item.append(el('strong',title),el('span',description));grid.append(item);}return grid;
}
async function services(host){
 host.append(el('h2',summary.user.isOwner&&currentSection()?currentSection()[1]:'مجموعه‌ها و خدمات شما'),el('p','هر کارت، اطلاعات و اختیارات همان مجموعه یا برنامه را نشان می‌دهد.','muted'));
 const grid=el('div','','partner-resource-grid');
 for(const resource of visibleResources()){
  const section=el('article','','partner-resource-card');
  section.append(el('span',typeLabels[resource.type],'partner-eyebrow'),el('h3',resource.name||'پیش‌نویس بدون نام'),el('p',resource.city||'شهر تکمیل نشده','muted'));
  const status=resource.reviewState==='pending'?'pending':resource.status;
  section.append(stateBadge(status));
  if(resource.roleNames?.length)section.append(el('p',resource.roleNames.join('، '),'partner-role'));
  const actions=el('div','','actions'),edit=editLink(resource);
  actions.append(button('انتخاب این مجموعه',()=>{choose(resource);location.hash='overview';}));if(edit)actions.append(edit);
  if(resource.type==='accommodation'&&resource.permissions.contentEdit)actions.append(button('پیش‌نمایش اقامتگاه',()=>{choose(resource);if(location.hash==='#room-preview')void show();else location.hash='room-preview';}));
  if(resource.type==='guide')actions.append(link('وضعیت و انتشار برنامه','./travel-partners.html?from=partners#partner-review','partner-link'));
  section.append(actions);grid.append(section);
 }
 if(!grid.children.length&&summary.user.isOwner&&currentSection())
  host.append(link(currentSection()[3],currentSection()[2],'partner-link'));
 host.append(grid,el('h3','ثبت مجموعه یا خدمت جدید'),createLinks(),notice('انتشار اطلاعات و واگذاری دسترسی کارکنان، طبق بررسی و مجوزهای مرکزی همسفر انجام می‌شود.'));
}
async function show(){
 const id=++generation,page=tabs.some(([key])=>key===location.hash.slice(1))?location.hash.slice(1):'overview';
 const resource=current();
 for(const anchor of navigation.querySelectorAll('a')){
  if(anchor.hash==='#room-preview')anchor.hidden=resource?.type!=='accommodation'||!resource.permissions.contentEdit;
  if(anchor.hash==='#'+page)anchor.setAttribute('aria-current','page');else anchor.removeAttribute('aria-current');
 }
 const body=el('div');panel.replaceChildren(body);
 if(!resource&&!['services','support','cooperation'].includes(page)){
  const empty=card('محیط کاری شما اینجا آماده می‌شود','با همان حساب همسفر، مجموعه یا خدمات خودت را ثبت و همکاری را پیگیری کن.');
  empty.append(createLinks(),link('درخواست و پیگیری همکاری','#cooperation','partner-link'),el('p','اگر قبلاً عضو مجموعه‌ای شده‌ای، فعال‌بودن نقش و محدوده دسترسی را از مدیر کل همسفر پیگیری کن.','muted'));
  if(summary.user.isOwner&&currentSection()){
   const [type,label,href,action]=currentSection();
   empty.prepend(el('p',label+' · هنوز گزینه‌ای برای انتخاب نیست.','partner-eyebrow'));
   empty.append(link(action,href,'partner-link'));
   if(type==='accommodation')empty.append(el('p','اقامتگاه‌های صرفاً معرفی‌شده که میزبان ندارند در پنل مدیریت اقامتگاه‌ها باقی می‌مانند.','muted'));
  }
  body.append(empty);return;
 }
 const initialState=page==='reservations'&&reservationFocus?.resource===selected?reservationFocus.state:'';
 if(page==='reservations')reservationFocus=null;
 const context={resource,today:summary.today,message,initialState};
 await loadInto(body,async()=>{
  const staging=el('div');
  if(page==='overview')await overview(staging,context);
  if(page==='services')await services(staging);
  if(page==='reservations')await renderReservations(staging,context);
  if(page==='operations')await renderOperations(staging,context);
  if(page==='room-preview'){
   if(resource.type==='accommodation'&&resource.permissions.contentEdit)
    await renderRoomWorkspace(staging,resource.id,{owns:resource.owns});
   else staging.append(notice('پیش‌نمایش اقامتگاه با مجوز ویرایش همین مجموعه در دسترس است.'));
  }
  if(page==='finance')await renderFinance(staging,context);
  if(page==='support')await renderSupport(staging,{},false);
  if(page==='cooperation')await renderCooperation(staging);
  if(id===generation)body.replaceChildren(staging);
 });
}
async function start(){
 root.replaceChildren(notice('در حال دریافت محیط کاری از حساب همسفر…'));
 try{
  summary=await api('/partners/summary');
  selected='';activeType='';
  try{selected=localStorage.getItem(key())||'';activeType=localStorage.getItem(key()+'.type')||'';}catch{}
  if(!summary.resources.some(r=>resourceKey(r)===selected))selected='';
  const requestedId=new URLSearchParams(location.search).get('accommodation');
  const requested=summary.resources.find(r=>r.type==='accommodation'&&r.id===requestedId);
  if(requested){selected=resourceKey(requested);activeType=requested.type;}
  else if(location.hash==='#room-preview'){
   const eligible=summary.resources.filter(r=>r.type==='accommodation'&&r.permissions.contentEdit);
   const preview=eligible.find(r=>resourceKey(r)===selected)||eligible[0];
   if(preview){selected=resourceKey(preview);activeType=preview.type;}
  }
  if(summary.user.isOwner&&!currentSection())activeType=current()?.type||sections[0][0];
  const options=visibleResources();
  if(!options.some(r=>resourceKey(r)===selected))selected=options[0]?resourceKey(options[0]):'';
  root.replaceChildren();
  const heading=el('div','','partner-heading'),title=el('div','','partner-hero-title');
  const label=el('p','','partner-eyebrow');
  label.append(icon('services'),el('span','میز کار شرکا'));
  title.append(label,el('h1','همسفر شرکا'),el('p','کارهای امروز، رزروها و مجموعه‌هایت را از یک جا پیگیری کن.','partner-hero-sub'));
  const tools=el('div','','partner-hero-account');
  const account=el('div','','partner-account-identity'), avatar=el('span','','partner-avatar');
  avatar.append(icon('cooperation'));
  const accountCopy=el('div');
  accountCopy.append(el('strong',summary.user.name||'همکار همسفر'),
   el('span',summary.user.isOwner?'مدیر کل همسفر':summary.user.email||'حساب مرکزی همسفر'));
  account.append(avatar,accountCopy);
  const shortcuts=el('div','','actions');
  shortcuts.append(link('حساب من','./account.html','partner-link'),
   button('به‌روزرسانی',start,'light'));
  if(summary.user.isOwner)shortcuts.append(link('مدیریت دسترسی‌ها','./management.html#users','partner-link'));
  tools.append(account,shortcuts);heading.append(title,tools);
  root.append(heading);
  if(summary.user.isOwner||summary.resources.length){
   selector=el('section','','partner-pick-area');selector.setAttribute('aria-label','انتخاب مجموعه یا خدمت');
   refreshPicker();root.append(selector);
  }
  if(summary.hasMore)root.append(notice(summary.user.isOwner
   ? 'این صفحه بخشی از مجموعه‌ها را نشان می‌دهد. برای فهرست کامل از مدیریت اقامتگاه‌ها یا رستوران‌ها استفاده کن.'
   : 'بخشی از مجموعه‌ها نمایش داده شده‌اند؛ برای فهرست کامل از پشتیبانی همسفر پیگیری کن.'));
  navigation=el('nav','','partner-tabs');navigation.setAttribute('aria-label','بخش‌های محیط کاری شرکا');
  for(const [key,label]of tabs){
   const item=link('', '#'+key);item.append(icon(key==='room-preview'?'accommodation':key),el('span',label));navigation.append(item);
  }
  const layout=el('div','','partner-body'),body=el('div','','partner-body-main');
  alertArea=el('div');alertArea.setAttribute('aria-live','polite');
  panel=el('section','','partner-panel');panel.id='partners-panel';panel.setAttribute('aria-label','محتوای بخش انتخاب‌شده');
  body.append(alertArea,panel);layout.append(navigation,body);root.append(layout);await show();
 }catch(error){
  root.replaceChildren(el('h1','همسفر شرکا'),notice(error.message,'error'));
  if(error.status===401){
   root.append(el('p','با حساب فعلی همسفر وارد شو؛ مجموعه‌ها و اختیارات همان حساب اینجا نمایش داده می‌شوند.'));
   const signin=link('ورود با حساب همسفر','/signin-with-chatgpt?return_to='+encodeURIComponent('/business-partners.html'),'partner-link primary');signin.target='_top';root.append(signin);
  }else root.append(button('تلاش دوباره',start));
 }
}
window.addEventListener('hashchange',()=>{if(summary&&panel)void show();});
const release=window.HamsafarPageLoading?.hold('partners');
void start().finally(()=>release?.());
