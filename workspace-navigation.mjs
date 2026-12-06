const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
export const ownerConsole={href:'./admin.html#accommodations',label:'مدیر کل همسفر',access:'owner'};
const accountSectionRoutes=[
 {href:'./business-partners.html',label:'شرکای تجاری'},
 {href:'./interactive-media.html',label:'رسانه‌های تعاملی'},
 {href:'./collaborators.html',label:'همکاران و همیاران'},
 {href:'./management.html',label:'پنل مدیریت همسفر',access:'admin'},
 ownerConsole
];
export const workspaceRoutes=[
 {href:'./account.html',label:'ناحیهٔ کاربری',tag:'حساب من',children:accountSectionRoutes},
 {href:'./',label:'برنامه‌ریز سفر',tag:'سفر تازه'},
 {href:'./manual-trip.html',label:'ساخت برنامه سفر درون‌شهری',tag:'برنامهٔ دستی'},
 {href:'./suggestions.html',label:'ساخت سفر',tag:'برنامهٔ دستی روزبه‌روز'},
 {href:'./group-trip.html',label:'سفرهای من',tag:'با هم'},
 {href:'./my-companions.html',label:'سفرهایی که به آن دعوت شده‌ام',tag:'دعوت‌ها'},
 {href:'./experiences.html#trip-experiences',label:'سفرهایی که دیگران تجربه کرده‌اند',tag:'تجربه‌ها'},
 {href:'./city.html',label:'گردش در شهر',tag:'نزدیک تو'},
 {href:'./accommodations.html',label:'اقامتگاه‌ها',tag:'جستجو و درخواست رزرو'},
 {href:'./restaurants.html',label:'رستوران‌ها',tag:'رزرو میز و پیش‌سفارش غذا'},
 {href:'./experience-studio.html',label:'استودیو تجربه همسفر',tag:'طراحی داستان و رادیو · دمو'},
 {href:'./travel-credit.html',label:'اعتبار سفر همسفر',tag:'محاسبهٔ اقساط · دمو'},
 {href:'./radio.html',label:'رادیو همراه',tag:'رادیو همسفر و رادیو من'},
 {href:'./notifications.html',label:'اعلان‌ها و یادآوری‌ها',tag:'تنظیمات سفر'},
 {href:'./guides.html',label:'مسیرهای دارای راهنمای VIP متخصص مجموعه',tag:'تجربهٔ محلی'},
 {href:'./travel-partners.html',label:'همیاران سفر',tag:'همکاری و درآمد'},
 {href:'./partner-trips.html',label:'سفرهای طراحی‌شده و تجربه‌شده توسط همیاران',tag:'سفرهای همیاران'},
 {href:'./my-guests.html',label:'همراهان من',tag:'دعوت‌های من'}
];
const accountRoutes=[
 ['./account.html','باز کردن حساب همسفر و ورود'],
 ['./travel-profile.html#companion','من را بیشتر بشناس'],
 ['./guide-account.html#market-history','سفرهایی که تا حال رفته‌ام'],
 ['./guide-account.html#market-reservations','رزروهای من'],
 ['./restaurant-reservations.html','رزروهای رستوران من'],
 ['./guide-account.html#market-payments','پرداخت‌های من'],
 ['./membership.html','اشتراک همسفر'],
 ['./my-companions.html','سفرهایی که به آن دعوت شده‌ام'],
 ['./#taste-section','علایق من'],
 ['./guide-account.html#guide-publish','من راهنمای شما'],
 ...accountSectionRoutes.map(({href,label,access})=>[href,label,access])
];
export function makeAccountMenu() {
 const menu=node('details','','workspace-account');
 const toggle=node('summary','ناحیه کاربری من');
 const list=node('ul','','workspace-account-links');
 for(const [href,label,access] of accountRoutes) {
  const item=node('li');
  const link=node('a',label);link.href=href;showAuthorizedLink(link,access,item);
  item.append(link);list.append(item);
 }
 menu.append(toggle,list);
 list.addEventListener('click',event=>{if(event.target.closest('a'))menu.open=false;});
 document.addEventListener('click',event=>{if(!menu.contains(event.target))menu.open=false;});
 menu.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!menu.open)return;
  event.stopPropagation();
  menu.open=false;toggle.focus();
 });
 return menu;
}
export function makeWorkspaceBrand() {
 const brand=node('a','','workspace-brand hamsafar-logo-link');brand.href='./';
 const symbol=node('span','','hamsafar-logo-symbol');symbol.setAttribute('aria-hidden','true');
 const image=document.createElement('img');image.src='./hamsafar-logo-pin-v2.png';image.alt='';image.width=2160;image.height=720;image.decoding='async';symbol.append(image);
 const name=node('span','همسفر','hamsafar-logo-name');
 brand.append(symbol,name);return brand;
}

export function makeWorkspaceFooter({full=false}={}) {
 const footer=node('footer','',full?'workspace-page-footer':'rail-footer');
 if(full){
  footer.setAttribute('aria-label','پایین صفحه همسفر');
  const nav=node('nav');nav.setAttribute('aria-label','پیوندهای همسفر');
  for(const [href,label] of [['./','برنامه‌ریز سفر'],['./group-trip.html','سفرهای من'],['./accommodations.html','اقامتگاه‌ها'],['./account.html','حساب من']]){
   const a=node('a',label);a.href=href;nav.append(a);
  }
  footer.append(makeWorkspaceBrand(),nav,node('small','همهٔ اطلاعات سفر، همراه تو'));
  return footer;
 }
 footer.append(node('span','همهٔ اطلاعات سفر، همراه تو'),node('small','یک مدیر · همراهان بیننده'));
 return footer;
}
// Every workspace uses the same header; pages supply their title and trip action.
export function makeWorkspaceHeader({
  title,
  savedHref = './group-trip.html',
  createAsButton = false,
  mapPressed = false,
}) {
  const header = document.querySelector('body>header') || node('header');
  if (!header.parentElement) document.body.prepend(header);
  header.replaceChildren();
  header.className = 'workspace-header';
  const actions = node('div', '', 'workspace-header-actions');
  const saved = node('a', 'سفرهای من', 'workspace-saved-link');
  saved.href = savedHref;
  const newTrip = node(createAsButton ? 'button' : 'a', '＋ برنامهٔ سفر', 'workspace-primary');
  if (createAsButton) newTrip.type = 'button';
  else {
    newTrip.href = './';
    newTrip.classList.add('workspace-create-link');
  }
  const mapButton = node('button', 'نقشه', 'workspace-map-toggle');
  mapButton.type = 'button';
  mapButton.setAttribute('aria-pressed', String(mapPressed));
  actions.append(saved, newTrip, makeAccountMenu(), mapButton);
  header.append(makeWorkspaceBrand(), node('div', title, 'workspace-crumb'), actions);
  return { header, newTrip, mapButton };
}
export function makeWorkspaceNavigation() {
 const nav=node('nav','','rail-navigation');nav.setAttribute('aria-label','بخش‌های همسفر');
 const link=route=>{const anchor=node('a',route.label);anchor.href=route.href;anchor.dataset.workspaceHref=route.href;showAuthorizedLink(anchor,route.access);return anchor;};
 for(const route of workspaceRoutes) {
  if(!route.children?.length){nav.append(link(route));continue;}
  const group=node('details','','rail-navigation-group'),summary=node('summary',route.label),children=node('div','','rail-navigation-children');
  children.append(link({href:route.href,label:'ورود به ناحیهٔ کاربری'}),...route.children.map(link));
  group.append(summary,children);nav.append(group);
 }
 function update() {
  for(const anchor of nav.querySelectorAll('a')) {
   const target=new URL(anchor.href),currentPath=location.pathname.endsWith('/index.html')?location.pathname.slice(0,-10):location.pathname;
   const samePath=target.pathname===currentPath;
   const current=samePath&&(target.hash?(location.hash||'#trip-experiences')===target.hash:true);
   anchor.classList.toggle('is-active',current);
   if(current)anchor.setAttribute('aria-current','page');else anchor.removeAttribute('aria-current');
  }
  for(const group of nav.querySelectorAll('.rail-navigation-group')){
   const current=!!group.querySelector('a[aria-current="page"]');group.querySelector('summary').classList.toggle('is-active',current);if(current)group.open=true;
  }
 }
 window.addEventListener('hashchange',update);update();return nav;
}
export function installWorkspaceMenu(header,rail) {
 const actions=header.querySelector('.workspace-header-actions');
 const toggle=node('button','','workspace-menu-toggle');toggle.type='button';toggle.setAttribute('aria-label','منوی همسفر');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','workspace-navigation-rail');
 toggle.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
 actions.append(toggle);rail.id='workspace-navigation-rail';
 const scrim=node('button','','workspace-menu-backdrop');scrim.type='button';scrim.setAttribute('aria-label','بستن منوی همسفر');scrim.hidden=true;document.body.append(scrim);
 function close() {document.body.classList.remove('workspace-menu-open');toggle.setAttribute('aria-expanded','false');scrim.hidden=true;}
 function open() {document.dispatchEvent(new Event('hamsafar-menu-open'));document.body.classList.add('workspace-menu-open');toggle.setAttribute('aria-expanded','true');scrim.hidden=false;}
 function toggleMenu(){document.body.classList.contains('workspace-menu-open')?close():open();}
 toggle.addEventListener('click',toggleMenu);
 document.addEventListener('hamsafar-management-menu-open',close);
 scrim.addEventListener('click',close);rail.addEventListener('click',event=>{if(event.target.closest('a,button'))close();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape')close();});
 window.addEventListener('resize',()=>{if(innerWidth>600)close();});
 return {close,open,toggle:toggleMenu};
}
export function shortTripDate(date) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date??''))return '';
 const value=new Date(date+'T00:00:00Z');
 return Number.isFinite(value.valueOf())?new Intl.DateTimeFormat('fa-IR',{month:'short',day:'numeric',timeZone:'UTC'}).format(value):'';
}

let adminAccessPromise;
function showAuthorizedLink(anchor,access,container=anchor){
 if(!access)return;
 container.hidden=true;
 if(access==='owner')anchor.dataset.accessOwner='true';
 else anchor.dataset.accessAdmin='true';
 adminAccessPromise??=fetch('/api/admin/access',{cache:'no-store'}).then(response=>response.ok?response.json():null).catch(()=>null);
 void adminAccessPromise.then(result=>{container.hidden=result?.[access]!==true;});
}
