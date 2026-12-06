import {installDisplayLayout} from './display-layout.mjs';
import {openRadio} from './radio.mjs';
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const icons={plan:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',trips:'<rect x="4" y="7" width="16" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M8 11v6m8-6v6"/>',map:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',people:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5"/>',more:'<path d="M4 6h16M4 12h16M4 18h16"/>'};
function item(tag,label,icon) {
 const element=node(tag,'','mobile-nav-item');element.innerHTML='<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[icon]+'</svg>';
 element.append(node('span',label));return element;
}
export function installMobileWorkspace({openMap,closeMap,menu,isPlanner}) {
 const nav=node('nav','','workspace-mobile-nav');nav.setAttribute('aria-label','دسترسی سریع همسفر');
 const home=item('a','خانه','plan');home.href='./';
 const trips=item('a','سفرهای من','trips');trips.href='./group-trip.html';
 const map=item('button','نقشه','map');map.type='button';map.classList.add('mobile-nav-map');map.setAttribute('aria-label','نمایش نقشهٔ سفر');map.setAttribute('aria-pressed','false');
 const people=item('a','همسفرها','people');people.href='./my-companions.html';
 const radio=item('button','رادیو','map');radio.type='button';radio.classList.add('mobile-nav-radio');radio.setAttribute('aria-label','رادیو همراه');radio.querySelector('svg').innerHTML='<rect x="3" y="8" width="18" height="13" rx="3"/><path d="m5 8 13-5M6 12h6"/><circle cx="16" cy="15" r="2.5"/>';
 radio.addEventListener('click',()=>{const b=document.querySelector('#go-radio:not([hidden])');openRadio({stage:b?{key:b.dataset.radioStage,title:b.dataset.radioTitle,memoryKey:b.dataset.radioMemory}:null});});
 const more=item('button','منو','more');more.type='button';more.setAttribute('aria-label','منوی همسفر');more.setAttribute('aria-controls','workspace-navigation-rail');more.setAttribute('aria-expanded','false');
 nav.append(more,trips,map,radio,people,home);document.body.append(nav);installDisplayLayout();
 const path=location.pathname.split('/').at(-1);
 const current=isPlanner?home:path==='group-trip.html'?trips:path==='my-companions.html'?people:path==='radio.html'?radio:more;
 if(current.tagName==='A')current.setAttribute('aria-current','page');
 function update() {
  const mapOpen=document.body.classList.contains('workspace-map-open'),menuOpen=document.body.classList.contains('workspace-menu-open');
  const visibleCurrent=current===radio&&!document.body.classList.contains('workspace-landscape')?more:current;
  for(const element of [home,trips,people,radio,more])element.classList.toggle('is-active',!mapOpen&&(menuOpen?element===more:element===visibleCurrent));
  map.classList.toggle('is-active',mapOpen);map.setAttribute('aria-pressed',String(mapOpen));map.setAttribute('aria-label',mapOpen?'بازگشت از نقشه به برنامه':'نمایش نقشهٔ سفر');map.querySelector('span').textContent=mapOpen?'بازگشت':'نقشه';more.setAttribute('aria-expanded',String(menuOpen));
 }
 map.addEventListener('click',()=>{menu?.close();document.body.classList.contains('workspace-map-open')?closeMap():openMap();});
 more.addEventListener('click',()=>{closeMap();menu?.toggle();});
 document.addEventListener('hamsafar-menu-open',()=>closeMap());
 new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['class']});update();
 let baseline=innerHeight,previousWidth=innerWidth;
 function keyboard() {
  if(Math.abs(innerWidth-previousWidth)>80){baseline=innerHeight;previousWidth=innerWidth;}
  baseline=Math.max(baseline,innerHeight);
  const focused=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName??'');
  document.body.classList.toggle('workspace-keyboard-open',focused&&(window.visualViewport?.height??innerHeight)<baseline*.76);
 }
 window.visualViewport?.addEventListener('resize',keyboard);window.addEventListener('resize',keyboard);document.addEventListener('focusin',keyboard);document.addEventListener('focusout',()=>requestAnimationFrame(keyboard));
 if(isPlanner) {
  const form=document.getElementById('road-form');
  const query=matchMedia('(max-width:600px)');
  const groups=[...form.querySelectorAll(':scope > fieldset')].slice(1).map(fieldset=>{
   const detail=node('details','','mobile-form-group');
   const legend=fieldset.querySelector('legend');
   const summary=node('summary',legend?.textContent||'تنظیمات بیشتر');
   fieldset.before(detail);detail.append(summary,fieldset);
   const visibility=()=>detail.hidden=fieldset.hidden;
   new MutationObserver(visibility).observe(fieldset,{attributes:true,attributeFilter:['hidden']});visibility();return detail;
  });
  const sync=()=>groups.forEach(group=>group.open=!query.matches);query.addEventListener('change',sync);sync();
 }
 window.hamsafarCloseMap=closeMap;
 window.hamsafarGoBack=()=>{if(document.body.classList.contains('workspace-menu-open')){menu?.close();return true;}if(document.body.classList.contains('workspace-map-open')){closeMap();return true;}return false;};
}
