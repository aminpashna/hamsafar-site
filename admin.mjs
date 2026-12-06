import {mountMembershipAdmin} from './membership-admin.mjs';
import {mountRadioAdmin} from './radio-admin.mjs';
import {mapsConfig,mapsAPI} from './google-maps-client.mjs';
import {mountExecutionQueue} from './tested-routes.mjs';

const get=id=>document.getElementById(id);
const nav=get('admin-nav'),panel=get('admin-panel'),status=get('admin-status');
const mobileSection=get('legacy-admin-mobile-section');
mobileSection.addEventListener('change',()=>{location.hash=mobileSection.value;});
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const number=new Intl.NumberFormat('fa-IR');
const time=new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'});
const states={pending:'در انتظار بررسی',approved:'تأییدشده',rejected:'ردشده',draft:'پیش‌نویس',hidden:'پنهان'};
const binary=(value,on,off)=>value?on:off;
const list={
 routes:['اجراهای مسیرهای آزموده‌شده',{origin:'مبدأ',destination:'مقصد',date:'تاریخ اجرا',returnMode:'مسیر برگشت',state:'وضعیت'}],
 guides:['مسیرهای همیاران',{title:'عنوان',origin:'مبدأ',destination:'مقصد',name:'همیار',state:'وضعیت'}],
 partners:['همیاران',{name:'نام',bio:'سابقه',state:'وضعیت',feedback:'بازخورد'}],
 experiences:['تجربیات سفر',{title:'عنوان',destination:'مقصد',source:'منبع',state:'وضعیت'}],
 groups:['سفرهای گروهی',{title:'عنوان',members:'تعداد اعضا',closed:'وضعیت'}],
 profiles:['پروفایل مسافران',{name:'نام',city:'شهر',plans:'برنامه‌های ذخیره‌شده'}],
 plans:['برنامه‌های حساب‌ها',{title:'عنوان',start:'شروع',end:'پایان',days:'روز'}],
 bookings:['رزروهای راهنما و مبالغ ثبت‌شده',{title:'عنوان',created:'تاریخ ثبت',finished:'وضعیت',paid:'مبلغ ثبت‌شده',share:'سهم راهنما'}],
 audit:['تاریخچهٔ تغییرات پنل',{action:'عملیات',target:'شناسه یا مقدار',created:'زمان'}]
};
const sections={restaurants:'رستوران‌ها',accommodations:'اقامتگاه‌ها',memberships:'اشتراک‌های پولی',radio:'رادیو همراه',overview:'خلاصه',review:'صف بررسی',routes:'مسیرهای آزموده‌شده',guides:'مسیرهای همیاران',partners:'همیاران',experiences:'تجربیات',groups:'سفرهای گروهی',profiles:'مسافران',plans:'برنامه‌ها',bookings:'رزروها و مبالغ',settings:'تنظیمات سایت',audit:'تاریخچهٔ تغییرات'};
const navigationGroups=[
 ['عملیات',['overview','review','accommodations','restaurants','bookings']],
 ['سفر و محتوا',['routes','guides','partners','experiences','groups','profiles','plans','radio']],
 ['مدیریت سامانه',['memberships','settings','audit']]
];
const actions={settings:'ذخیرهٔ تنظیمات','routes:hide':'تعلیق اجرای مسیر','routes:restore':'بازگرداندن اجرای مسیر',
 'guides:hide':'پنهان کردن مسیر همیار','guides:restore':'انتشار دوبارهٔ مسیر همیار',
 'experiences:hide':'پنهان کردن تجربه','experiences:restore':'انتشار دوبارهٔ تجربه',
 'groups:hide':'بستن سفر گروهی','groups:restore':'بازگشایی سفر گروهی'};
let active='',generation=0;
async function api(path='',body){
 const response=await fetch('/api/admin'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const data=await response.json();
 if(!response.ok)throw Object.assign(Error(data.error),{status:response.status});
 return data;
}
function button(label,action){
 const control=node('button',label);control.type='button';control.onclick=action;return control;
}
function cell(key,item){
 const value=item[key];
 if(key==='state')return item.suspended?'تعلیق‌شده':states[value]??value;
 if(key==='returnMode')return item.tripType==='one'?'یک‌طرفه':value==='different'?'متفاوت':'همان مسیر رفت';
 if(key==='source')return value==='ai'?'هوش مصنوعی':'مسافر';
 if(key==='closed')return binary(value,'بسته','باز');
 if(key==='finished')return binary(value,'تکمیل‌شده','در جریان');
 if(key==='created')return time.format(value);
 if(key==='action')return actions[value]??value;
 return typeof value==='number'?number.format(value):value||'—';
}
function moderation(section,item,reload){
 const value={routes:!!item.suspended,guides:item.state==='hidden',experiences:item.state==='hidden',groups:!!item.closed}[section];
 if(!['groups','routes','guides','experiences'].includes(section)||section!=='groups'&&!['approved','hidden'].includes(item.state))return null;
 const label=section==='groups'?binary(value,'بازگشایی','بستن'):section==='routes'?binary(value,'بازگرداندن','تعلیق'):binary(value,'انتشار دوباره','پنهان کردن');
 const control=button(label,async()=>{
  control.disabled=true;status.textContent='';
  try{await api('/moderate',{action:section,id:item.id,value:!value});await reload();status.textContent='تغییر ذخیره شد.';}
  catch(error){status.textContent=error.message;}
  finally{control.disabled=false;}
 });
 return control;
}
function showOverview(host,data){
 const metrics=node('div');metrics.className='metrics';
 for(const [key,label,target] of [
  ['profiles','پروفایل مسافر','profiles'],['plans','برنامهٔ ذخیره‌شده','plans'],['groups','سفر گروهی باز','groups'],
  ['routes','مسیر آزموده‌شده','routes'],['routeQueue','گزارش اجرا در صف','review'],['partnerQueue','درخواست همیار در صف','review'],
  ['guideQueue','مسیر همیار در صف','review'],['departures','روز با حرکت ثبت‌شده'],['experiences','تجربهٔ منتشرشده','experiences'],
  ['bookings','رزرو ثبت‌شده','bookings'],['paid','مبلغ ثبت‌شدهٔ رزروهای تکمیل‌شده','bookings'],['aiUsage','درخواست برنامه‌ریزی در ساعت جاری','settings']
 ]){
  const tile=node(target?'a':'div');
  if(target)tile.href='#'+target;
  tile.append(node('strong',number.format(data[key]??0)),node('span',label));metrics.append(tile);
 }
 host.append(node('h2','خلاصهٔ همسفر'),metrics);
}
function showSettings(host,settings){
 const form=node('form'),limits=node('label','سقف درخواست ساعتی برای هر حساب یا سهمیهٔ عمومی هر بخش'),notice=node('label','اطلاعیهٔ صفحهٔ اصلی');
 const limit=node('input'),announcement=node('textarea');
 Object.assign(limit,{type:'number',required:true,min:0,max:120,step:1,value:settings.aiLimit});
 Object.assign(announcement,{maxLength:300,value:settings.announcement});
 limits.append(limit);notice.append(announcement);
 const save=node('button','ذخیرهٔ تنظیمات');save.type='submit';
 form.append(limits,notice,save);
 const maps=node('section');maps.append(node('h3','اتصال نقشهٔ گوگل'));const report=node('p','در حال بررسی تنظیمات کلیدها…');report.setAttribute('role','status');maps.append(report);
 mapsConfig().then(config=>{report.textContent='کلید سرور: '+(config.configured?'ثبت شده':'تنظیم نشده')+' · کلید مرورگر: '+(config.browserKey?'ثبت شده':'تنظیم نشده');}).catch(error=>{report.textContent=error.message;});
 maps.append(node('p','سرور: GOOGLE_MAPS_API_KEY برای Routes API و Places API (New). مرورگر: GOOGLE_MAPS_BROWSER_KEY فقط برای Maps JavaScript API با محدودیت وب‌سایت https://hamsafar.mohsen31439.chatgpt.site/* . کلیدها در تنظیمات محیطی سایت ثبت می‌شوند.'));
 const test=button('بررسی واقعی اتصال مسیر و مکان',async()=>{test.disabled=true;report.textContent='در حال بررسی واقعی سرویس گوگل…';const results=await Promise.allSettled([mapsAPI('route',{points:[[35.6892,51.389],[35.721,51.423]]}),mapsAPI('places',{category:'restaurant',center:[35.6892,51.389],radius:2000})]);report.textContent=results.map((r,i)=>(i?'مکان‌ها: ':'مسیر: ')+(r.status==='fulfilled'?'متصل است':r.reason.message)).join(' · ');test.disabled=false;});maps.append(test);host.append(maps);
 host.append(node('h2','تنظیمات سایت'),node('p','سقف صفر برنامه‌ریزی را به شبکهٔ داخلی می‌سپارد. برای برداشتن اطلاعیه، متن را خالی کن.'),form);
 form.onsubmit=async event=>{
  event.preventDefault();save.disabled=true;status.textContent='';
  try{await api('/settings',{aiLimit:Number(limit.value),announcement:announcement.value});status.textContent='تنظیمات ذخیره شد.';}
  catch(error){status.textContent=error.message;}
  finally{save.disabled=false;}
 };
}
async function showList(host,section){
 const [title,columns]=list[section],form=node('form'),label=node('label','جست‌وجو'),search=node('input'),submit=node('button','جست‌وجو');
 search.type='search';search.maxLength=100;submit.type='submit';label.append(search);form.append(label,submit);
 const content=node('div');let page=0,request=0;
 const load=async()=>{
  const id=++request;
  content.textContent='در حال دریافت…';
  try{
   const data=await api('/list?'+new URLSearchParams({section,q:search.value,page}));
   if(id!==request)return;
   content.replaceChildren();
   if(!data.items.length){content.append(node('p','موردی پیدا نشد.'));}
   else{
    const scroll=node('div'),table=node('table'),head=node('thead'),header=node('tr'),body=node('tbody');
    scroll.className='scroll table-scroll';scroll.tabIndex=0;table.className='responsive-data-table';
    for(const value of Object.values(columns))header.append(node('th',value));
    const controls=['routes','guides','experiences','groups'].includes(section);
    if(controls)header.append(node('th','عملیات'));
    head.append(header);
    for(const item of data.items){
     const row=node('tr');
     for(const key of Object.keys(columns)){const td=node('td'),value=node('div',cell(key,item));td.dataset.label=columns[key];value.className='table-cell-value';td.append(value);row.append(td);}
     if(controls){
      const td=node('td'),control=moderation(section,item,load);td.dataset.label='عملیات';
      if(control)td.append(control);
      row.append(td);
     }
     body.append(row);
    }
    table.append(head,body);scroll.append(table);content.append(scroll);
   }
   if(data.hasNext||page>0){
    const paging=node('div');paging.className='paging';
    const previous=button('قبلی',()=>{page--;void load();}),next=button('بعدی',()=>{page++;void load();});
    previous.disabled=page===0;next.disabled=!data.hasNext;
    paging.append(previous,node('span','صفحهٔ '+number.format(page+1)),next);content.append(paging);
   }
  }catch(error){if(id===request)content.textContent=error.message;}
 };
 form.onsubmit=event=>{event.preventDefault();page=0;void load();};
 host.append(node('h2',title),form,content);
 await load();
}
async function partnerQueue(host){
 const response=await fetch('/api/partner-review');
 const data=await response.json();
 if(!response.ok)throw Error(data.error);
 host.append(node('h3','درخواست‌های همیار و بررسی برنامه‌های همیاران'));
 const items=[...data.queue.applications.map(item=>[item,'application']),...data.queue.routes.map(item=>[item,'route'])];
 if(!items.length)host.append(node('p','درخواست همیار یا برنامه‌ای در صف نیست.'));
 for(const [item,kind] of items){
  const details=node('details'),form=node('form'),feedback=node('textarea'),label=node('label','دلیل رد'),local=node('p');
  details.append(node('summary',kind==='application'?item.name:item.title),node('p',kind==='application'?item.bio:item.plan));
  if(kind==='route')details.append(node('p',[item.origin+' تا '+item.destination,item.executionDate,item.evidence].filter(Boolean).join('\n')));
  label.append(feedback);feedback.maxLength=500;
  const approve=node('button','تأیید'),reject=node('button','رد درخواست');
  form.append(label,approve,reject,local);details.append(form);host.append(details);
  form.onsubmit=async event=>{
   event.preventDefault();approve.disabled=reject.disabled=true;
   const decision=event.submitter===reject?'rejected':'approved';
   try{
    const reply=await fetch('/api/partner-review/decide',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({kind,id:item.id,decision,feedback:feedback.value})});
    const result=await reply.json();
    if(!reply.ok)throw Error(result.error);
    details.replaceChildren(node('summary',decision==='approved'?'تأیید شد':'رد شد'));
   }catch(error){local.textContent=error.message;}
   finally{approve.disabled=reject.disabled=false;}
  };
 }
}
async function openSection(){
 const target=location.hash.slice(1);
 active=Object.hasOwn(sections,target)?target:'overview';
 mobileSection.value=active;
 const current=++generation;
 for(const link of document.querySelectorAll('#admin-nav a, .owner-console-quick a')){
  if(link.hash==='#'+active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
 status.textContent='';
 const host=node('section');panel.replaceChildren(host);
 try{
  if(active==='restaurants'){const {mountRestaurantAdmin}=await import('./restaurant-admin.mjs');await mountRestaurantAdmin(host);return;}
  if(active==='accommodations'){const {mountAccommodationAdmin}=await import('./accommodation-admin.mjs');await mountAccommodationAdmin(host);return;}
  if(active==='memberships'){await mountMembershipAdmin(host);return;}
  if(active==='radio'){await mountRadioAdmin(host);return;}
  if(Object.hasOwn(list,active)){await showList(host,active);return;}
  if(active==='review'){
   host.append(node('h2','صف بررسی'));
   const road=node('section'),partners=node('section');
   host.append(road,partners);
   await Promise.all([
    mountExecutionQueue(road).catch(error=>road.append(node('p',error.message))),
    partnerQueue(partners).catch(error=>partners.append(node('p',error.message)))
   ]);
   return;
  }
  const data=await api();
  if(current!==generation)return;
  if(active==='settings')showSettings(host,data.settings);
  else showOverview(host,data.overview);
 }catch(error){if(current===generation)status.textContent=error.message;}
}
const releaseInitialAdmin=window.HamsafarPageLoading?.hold('service-management');
try{
 await api();
 get('admin-workspace').hidden=false;
 get('owner-console-access').hidden=false;
 for(const [label,keys] of navigationGroups){
  const group=node('div'),heading=node('span',label),options=node('optgroup');group.className='owner-console-nav-group';heading.className='owner-console-nav-label';options.label=label;group.append(heading);
  for(const key of keys){
   const title=sections[key],link=node('a',title),option=node('option',title);
   link.href='#'+key;group.append(link);option.value=key;options.append(option);
  }
  nav.append(group);mobileSection.append(options);
 }
 window.addEventListener('hashchange',openSection);
 await openSection();
}catch(error){
 status.textContent=error.message;
 if(error.status===401){
  const link=node('a','ورود با حساب ChatGPT');
  link.href='/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.hash);
  link.target='_top';
  status.append(' ',link);
 }
}finally{releaseInitialAdmin?.();}
