import {makeWorkspaceHeader,makeWorkspaceNavigation,makeWorkspaceFooter,installWorkspaceMenu,shortTripDate,ownerConsole} from './workspace-navigation.mjs';
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const number=new Intl.NumberFormat('fa-IR');
const pages={
 'management.html':{title:'پنل مدیریت همسفر',cover:false,pageFooter:true,sections:[]},
 'admin.html':{title:ownerConsole.label,cover:false,pageFooter:true,sections:[]},
 'register-restaurant.html':{title:'ثبت رستوران شما',compact:true,sections:[]},
 'restaurants.html':{title:'رستوران‌ها',compact:true,sections:[]},
 'restaurant.html':{title:'رستوران',compact:true,sections:[]},
 'restaurant-reservations.html':{title:'رزروهای رستوران من',compact:true,sections:[]},
 'restaurant-group.html':{title:'انتخاب غذای همسفرها',compact:true,sections:[]},
 'restaurant-menu.html':{title:'منوی دیجیتال',compact:true,sections:[]},
 'register-accommodation.html':{title:'ثبت اقامتگاه شما',compact:true,pageFooter:true,sections:[]},
 'accommodations.html':{title:'اقامتگاه‌ها',compact:true,sections:[]},
 'accommodation.html':{title:'جزئیات اقامتگاه',compact:true,sections:[]},
 'business-partners.html':{title:'همسفر شرکا',cover:false,pageFooter:true,sections:[]},
 'interactive-media.html':{title:'رسانه‌های تعاملی',compact:true,sections:[]},
 'collaborators.html':{title:'همکاران و همیاران',compact:true,sections:[]},
 'experience-studio.html':{title:'استودیو تجربه همسفر',intro:'طراحی سفر، روایت و محتوای همراه',photo:'experience-hero',sections:[['studio-collection','سفرهای اختصاصی'],['studio-editor','میز طراحی'],['studio-saved','پیش‌نویس‌های من']]},
 'travel-credit.html':{title:'اعتبار سفر همسفر',intro:'شبیه‌ساز کسری بودجه و اقساط سفر',photo:'roadtrip',sections:[['credit-form','محاسبه و سناریو'],['credit-history','سوابق آزمایشی']]},
 'venues.html':{title:'رزرو در همسفر',intro:'اقامتگاه‌ها و رستوران‌های نمونه در شبکهٔ همسفر',photo:'stay',sections:[]},
 'venue.html':{title:'جزئیات مکان همسفر',intro:'عکس، امکانات و رزرو آزمایشی',photo:'stay',sections:[]},
 'radio.html':{title:'رادیو همراه',intro:'رادیو همسفر و رادیو من',photo:'roadtrip',sections:[]},
 'notifications.html':{title:'اعلان‌ها و یادآوری‌ها',intro:'پیام‌ها، تغییر برنامه و یادآوری‌های سفر',photo:'roadtrip',sections:[]},
 'partner-trips.html':{title:'سفرهای طراحی‌شده و تجربه‌شده توسط همیاران',photo:'guide',sections:[]},
 'travel-partners.html':{title:'همیاران سفر',photo:'guide',sections:[['partner-create','ساخت برنامه'],['partner-work','شیوهٔ همکاری'],['partner-income','درآمد همیار']]},
 'trip-ideas.html':{title:'پیشنهاد مقصد',photo:'roadtrip',sections:[]},
 'account.html':{title:'ناحیهٔ کاربری',photo:'companions',sections:[]},
 'group-trip.html':{title:'سفرهای من',eyebrow:'یک برنامه، همهٔ همسفرها',intro:'برنامه، قرار و اطلاعات سفر، همراه همهٔ اعضا.',photo:'group',sections:[['group-planner-sessions','برنامه‌ریزی سفر'],['group-list','سفرهای من'],['group-entry','پیوستن به سفر'],['group-plan','برنامهٔ مشترک'],['group-local-plan','برنامهٔ ذخیره‌شده'],['group-invite','دعوت همسفرها'],['group-members','همسفرها'],['group-meet','قرار بعدی'],['group-album','آلبوم سفر']]},
 'my-companions.html':{title:'سفرهایی که به آن دعوت شده‌ام',intro:'برنامهٔ سفرهایی که با دعوت به آن‌ها پیوسته‌ای.',photo:'companions',sections:[['companions-content','دعوت‌های من']]},
 'ready.html':{title:'سفرهای آماده',eyebrow:'تو فقط از سفر لذت ببر',photo:'stay',map:true,sections:[['ready-title','انتخاب سفر'],['ready-detail','برنامهٔ انتخاب‌شده'],['ready-form','خدمات و هماهنگی']]},
 'city.html':{title:'گردش در شهر',eyebrow:'یک روز برای کشف دوباره',photo:'city-bazaar',map:true,sections:[['city-form','سلیقه و زمان گردش'],['city-result','برنامهٔ گردش']]},
 'guides.html':{title:'مسیرهای دارای راهنمای VIP متخصص مجموعه',photo:'guide',sections:[['vip-routes','مسیرهای منتخب همسفر']]},
 'guide-account.html':{title:'حساب سفرهای راهنمادار',photo:'guide',sections:[['guide-market','مسیرهای راهنماها'],['guide-publish','انتشار مسیر من'],['market-routes','مسیرهای منتشرشده'],['market-reservations','رزروهای من'],['market-history','سفرهای رفته'],['market-payments','پرداخت‌های من'],['market-income','کارنامهٔ راهنما']]},
 'experiences.html':{title:'سفرهایی که دیگران تجربه کرده‌اند',photo:'experience-hero',sections:[['trip-experiences','سفرهای منتشرشده']]},
 'trip-chat.html':{title:'گفت‌وگوی سفر',photo:'companions',sections:[]},
 'my-guests.html':{title:'همراهان من',photo:'companions',sections:[]},
 'travel-profile.html':{title:'همراه من',photo:'companions',sections:[['companion','شناخت سلیقهٔ من'],['journal','دفتر سفر'],['group-published','سفرهای تجربه‌شده']]}
};
export function mountSecondaryWorkspace({content,mapController,openMap,closeMap}) {
 const file=location.pathname.split('/').at(-1),config=pages[file];if(!config)return null;
 const search=new URLSearchParams(location.search);
 const groupLists=file==='group-trip.html'&&!['trip','saved','join','create'].some(key=>search.has(key))&&!/^#(?:join|create)=/.test(location.hash);
 const invitedList=file==='my-companions.html';
 const listSections=[['group-planner-sessions','برنامه‌های من'],['group-list','سفرهای مشترک']];
 const sections=groupLists?listSections:config.sections;
 document.body.classList.add('workspace-secondary-app');document.body.dataset.workspacePage=file.replace('.html','');
 if(config.map) document.body.classList.add('secondary-map-docked');
 const oldHeader=document.querySelector('body>header');
 let hero=document.querySelector('body>.hero')||oldHeader?.querySelector('.hero');
 if(hero)hero.remove();
 const pageTitle=file==='register-accommodation.html'&&search.has('adminEdit')?'ویرایش اقامتگاه':config.title;
 const {header,mapButton}=makeWorkspaceHeader({title:pageTitle,mapPressed:innerWidth>1000&&document.body.classList.contains('secondary-map-docked')});
 mapButton.addEventListener('click',()=>{
  const visible=document.body.classList.contains('workspace-map-open')||(innerWidth>1000&&document.body.classList.contains('secondary-map-docked')&&!document.body.classList.contains('secondary-map-hidden'));
  visible?closeMap():openMap();
 });
 const rail=node('aside','','workspace-rail secondary-rail');rail.setAttribute('aria-label','راهنمای صفحه و بخش‌های همسفر');
 const nav=makeWorkspaceNavigation();
 const inside=node('nav','','secondary-section-nav');inside.setAttribute('aria-label','بخش‌های این صفحه');
 const dayRail=node('div','','secondary-day-nav');
 rail.append(node('p','همسفر من','rail-heading'),nav,node('p','داخل این صفحه','rail-heading'),inside,dayRail);
 rail.append(makeWorkspaceFooter());
 const scroller=node('div','','workspace-content secondary-content');scroller.id='workspace-content';
 if(config.cover!==false) {
 if(!hero) {
  hero=node('section','','hero');const inner=node('div','','wrap');hero.append(inner);
  const companionsHeading=content.querySelector('.companions-heading');
  if(companionsHeading) inner.append(companionsHeading);
  else {
   const title=file==='experiences.html'?null:content.querySelector('h1');if(title)inner.append(title);else inner.append(node('h1',config.title));
   const intro=content.querySelector(':scope > p');
   if(intro&&!intro.id)inner.append(intro);else inner.append(node('p',config.intro??''));
  }
 }
 hero.classList.add('workspace-section-cover');
 const selectedTrip=new URLSearchParams(location.search).has('trip');
 if(groupLists||invitedList)hero.classList.add('workspace-list-cover');
 if(groupLists)hero.classList.add('workspace-group-cover');
 if(config.compact||invitedList||((selectedTrip||groupLists)&&(file==='group-trip.html'||file==='experiences.html')))hero.classList.add('workspace-cover-compact');
 else hero.style.setProperty('--section-cover-image',`url('./photos/${config.photo}.webp')`);
 const inner=hero.querySelector('.wrap')||hero;
 inner.classList.add('workspace-trip-cover','secondary-cover-card');
 if(!inner.querySelector('.companions-heading'))inner.prepend(node('span',config.eyebrow,'workspace-cover-eyebrow'));
 if(file==='experiences.html') {
  const credit=hero.querySelector('.hero-credit');if(credit)hero.append(credit);
 }
 }
 const tabs=node('nav','','secondary-tabs');tabs.setAttribute('aria-label',config.title);
 let selectedList=listSections.some(([id])=>'#'+id===location.hash)?location.hash.slice(1):'group-planner-sessions';
 if(groupLists)tabs.setAttribute('role','tablist');
 function markSection(id){
  inside.querySelectorAll('a').forEach(a=>{const selected=a.dataset.section===id;a.classList.toggle('is-active',selected);if(selected)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  tabs.querySelectorAll('button').forEach(a=>{const selected=a.dataset.section===id;a.classList.toggle('is-active',selected);if(groupLists){a.setAttribute('aria-selected',String(selected));a.tabIndex=selected?0:-1;}else if(selected)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
 }
 function selectList(id){
  selectedList=id;
  for(const [section] of listSections){const panel=document.getElementById(section);if(panel&&panel.hidden!==(section!==id))panel.hidden=section!==id;}
  markSection(id);
 }
 function scrollSection(id) {
  const element=document.getElementById(id);if(!element)return;
  if(groupLists){if(!listSections.some(([section])=>section===id))return;selectList(id);history.replaceState(null,'','#'+id);scroller.scrollTo({top:0,behavior:'smooth'});return;}
  const detail=element.closest('details');if(detail)detail.open=true;
  if(element.hidden||element.closest('[hidden]'))return;
  element.scrollIntoView({block:'start',behavior:'smooth'});
  if(file==='experiences.html'&&(!location.hash.startsWith('#review=')||id!=='trip-experiences')){
   history.replaceState(null,'','#'+id);dispatchEvent(new HashChangeEvent('hashchange'));
  }
  markSection(id);
 }
 for(const [id,label] of sections) {
  const anchor=node('a',label);anchor.href='#'+id;anchor.dataset.section=id;
  anchor.addEventListener('click',event=>{event.preventDefault();scrollSection(id);});inside.append(anchor);
  const button=node('button',label);button.type='button';button.dataset.section=id;button.id='section-tab-'+id;button.setAttribute('aria-controls',id);if(groupLists){button.setAttribute('role','tab');const panel=document.getElementById(id);panel?.setAttribute('role','tabpanel');panel?.setAttribute('aria-labelledby',button.id);if(panel)panel.tabIndex=0;}button.addEventListener('click',()=>scrollSection(id));tabs.append(button);
 }
 function refreshSections() {
  for(const target of [...inside.children,...tabs.children]) {
   const element=document.getElementById(target.dataset.section);
   const visible=element&&(groupLists||invitedList||!element.hidden&&!element.closest('[hidden]'));
   target.hidden=!visible;
  }
  tabs.hidden=![...tabs.children].some(item=>!item.hidden);
  if(groupLists){selectList(selectedList);for(const [id,label] of listSections){const count=document.querySelector(id==='group-list'?'#group-links':'#group-saved-plans')?.children.length??0;tabs.querySelector('[data-section='+id+']').textContent=label+' · '+number.format(count);}}
  else if(invitedList){const button=tabs.querySelector('button');button.textContent='دعوت‌های من · '+number.format(document.getElementById('companions-list')?.children.length??0);markSection('companions-content');}
  else if(!tabs.querySelector('.is-active:not([hidden])'))markSection([...tabs.children].find(item=>!item.hidden)?.dataset.section);
 }
 tabs.addEventListener('keydown',event=>{if(!groupLists||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;const buttons=[...tabs.children];const index=buttons.indexOf(event.target);if(index<0)return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowLeft'?1:-1)+buttons.length)%buttons.length;buttons[next].click();buttons[next].focus();});
 if(hero)scroller.append(hero);
 scroller.append(tabs,content);
 if(config.pageFooter)scroller.append(makeWorkspaceFooter({full:true}));
 document.body.append(rail,scroller);
 const menu=installWorkspaceMenu(header,rail);
 new MutationObserver(refreshSections).observe(content,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});refreshSections();
 if(!groupLists){let pending=false;scroller.addEventListener('scroll',()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;const edge=scroller.getBoundingClientRect().top+tabs.getBoundingClientRect().height+24;const visible=sections.map(([id])=>document.getElementById(id)).filter(element=>element&&!element.hidden&&!element.closest('[hidden]'));const current=visible.filter(element=>element.getBoundingClientRect().top<=edge).at(-1)??visible[0];if(current)markSection(current.id);});},{passive:true});}
 let currentDays=[];
 function updateDays(next) {
  currentDays=next;
  dayRail.replaceChildren();
  if(next.length>1) {
   dayRail.append(node('p','روزهای سفر','rail-heading'));
   next.forEach(({day,target},index)=>{
    const button=node('button','','rail-day');button.type='button';button.dataset.secondaryDay=index;
    button.append(node('span','روز '+number.format(index+1),'rail-day-index'),node('strong',day.city),node('small',shortTripDate(day.date)));
    button.addEventListener('click',()=>selectDay(index));dayRail.append(button);
   });
  }
  mapController.setPlan(next);
 }
 function selectDay(index) {
  const item=currentDays[index];if(!item)return;
  dayRail.querySelectorAll('button').forEach((button,i)=>button.classList.toggle('is-active',i===index));
  document.getElementById(item.target)?.scrollIntoView({block:'start',behavior:'smooth'});
  mapController.selectDay(index);
  if(innerWidth<=1000)closeMap();
 }
 function receiveShared(data) {
  const groups=new Map();
  data.plan.forEach((stop,index)=>{
   const key=stop.date+'|'+stop.city;
   if(!groups.has(key))groups.set(key,{day:{city:stop.city,date:stop.date},entries:[],target:'group-stop-'+index});
   groups.get(key).entries.push({title:stop.title});
  });
  updateDays([...groups.values()]);
 }
 document.addEventListener('hamsafar-shared-trip-ready',event=>receiveShared(event.detail));
 const shared=document.getElementById('group-plan');
 if(shared?.dataset.workspaceTrip)try{receiveShared(JSON.parse(shared.dataset.workspaceTrip));}catch{}
 document.addEventListener('hamsafar-city-plan-ready',event=>{
  const data=event.detail;updateDays([{day:{city:data.city,date:data.date},entries:data.items,target:'city-result'}]);
 });
 document.addEventListener('hamsafar-ready-selected',event=>{
  const data=event.detail;updateDays([0,1].map(index=>({day:{city:'کاشان',date:''},entries:[],target:'ready-day-'+index})));
 });
 if(file==='ready.html')updateDays([{day:{city:'کاشان',date:''},entries:[],target:'ready-title'}]);
 if(document.body.classList.contains('secondary-map-docked'))mapController.init();
 function showLinkedSection() {
  if(location.hash.startsWith('#review=')&&file==='experiences.html')scrollSection('trip-experiences');
  else if(location.hash)scrollSection(location.hash.slice(1));
 }
 if(file==='experiences.html'||file==='guides.html'||file==='guide-account.html'||file==='travel-profile.html'||file==='group-trip.html'){
  window.addEventListener('hashchange',()=>{
   if(file!=='experiences.html')showLinkedSection();
  });
  requestAnimationFrame(showLinkedSection);
 }
 return {mapButton,selectDay,menu};
}
