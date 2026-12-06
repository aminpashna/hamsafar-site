import {installTripTabs} from './trip-tabs.mjs';
import './android-runtime.mjs';
import './radio.mjs';
import './dismissible-messages.mjs';
import {mountChatNotifications} from './chat-notifications.mjs';
import {plannerListURL} from './planner-sessions.mjs';
import {installMobileWorkspace} from './mobile-workspace.mjs';
import {createMapPanel} from './map-panel.mjs?v=trip-conditions-190';
import {parseMapLink} from './map-links.mjs';
import {mountSecondaryWorkspace} from './secondary-workspace.mjs';
import {installWorkspaceMenu,makeWorkspaceHeader,makeWorkspaceNavigation,makeWorkspaceFooter,shortTripDate} from './workspace-navigation.mjs';
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const number=new Intl.NumberFormat('fa-IR');
const isAndroid=location.hostname==='appassets.androidplatform.net';
const isPlanner=!!document.getElementById('road-form');
if(isAndroid)document.body.classList.add('workspace-native-app');
const releaseInitialLayout=window.HamsafarPageLoading?.hold('workspace');
try {setup();}
finally {releaseInitialLayout?.();}
function setup() {
 document.body.dataset.mapWorkspace=isPlanner?'planner':'secondary';
 const content=document.querySelector('main');
 if(!content)return;
 let selectTripSection=()=>{};
 let mapController,railDays,editor,hero,days=[],planMapContext={},mapButton,lastMapTrigger,secondary,menu;
 function openMap() {
  document.body.classList.add('workspace-map-open');
  document.body.classList.remove('secondary-map-hidden');
  if(!isPlanner&&innerWidth<=1000)document.querySelector('.workspace-map-backdrop').hidden=false;
  mapButton?.setAttribute('aria-pressed','true');
  mapController.init();mapController.resize();
 }
 function closeMap() {
  window.HamsafarAndroid?.hideMap?.();
  document.body.classList.remove('workspace-map-open','workspace-driving-map');
  if(!isPlanner)document.body.classList.add('secondary-map-hidden');
  mapButton?.setAttribute('aria-pressed','false');
  if(!isPlanner) document.querySelector('.workspace-map-backdrop').hidden=true;
  (lastMapTrigger||mapButton)?.focus();
 }
 function selectDay(index,scroll=true) {
  if(!isPlanner){secondary?.selectDay(index);return;}
  selectTripSection('itinerary-panel');
  document.querySelectorAll('[data-workspace-day]').forEach(button=>button.classList.toggle('is-active',Number(button.dataset.workspaceDay)===index));
  document.querySelectorAll('#day-nav a').forEach((anchor,i)=>{
   if(i===index)anchor.setAttribute('aria-current','location');
   else anchor.removeAttribute('aria-current');
  });
  document.querySelectorAll('#timeline>li').forEach((row,i)=>row.classList.toggle('is-current-day',i===index));
  if(scroll)document.getElementById('trip-day-'+(index+1))?.scrollIntoView({block:'start',behavior:'smooth'});
  if(innerWidth>1000&&!document.body.classList.contains('workspace-landscape')||document.body.classList.contains('workspace-map-open'))openMap();
  mapController.selectDay(index);
 }
 mapController=createMapPanel({onSelectDay:selectDay,onClose:closeMap});
 document.body.append(mapController.panel);
 if(isPlanner) {
  document.body.classList.add('planner-workspace');
  const {header:originalHeader,newTrip,mapButton:headerMapButton}=makeWorkspaceHeader({title:'برنامه‌ریز سفر',savedHref:plannerListURL(),createAsButton:true});
  mapButton=headerMapButton;
  const rail=node('aside','','workspace-rail');rail.setAttribute('aria-label','فهرست برنامهٔ سفر');
  const overview=node('button','◉  نمای کلی','rail-overview is-active');overview.type='button';
  const daily=node('p','برنامهٔ روزبه‌روز','rail-heading');
  railDays=node('div','بعد از ساخت برنامه، روزهای سفرت اینجا دیده می‌شوند.','rail-days rail-placeholder');
  const railNavigation=makeWorkspaceNavigation();
  const railFooter=makeWorkspaceFooter();
  rail.append(overview,daily,railDays,node('p','بیشتر در همسفر','rail-heading'),railNavigation,railFooter);
  menu=installWorkspaceMenu(originalHeader,rail);
  const scroller=node('div','','workspace-content');scroller.id='workspace-content';
  hero=document.querySelector('body>.hero');scroller.append(hero,content,makeWorkspaceFooter({full:true}));document.body.append(rail,scroller);
  editor=document.getElementById('planner-editor');
  const heroInner=hero.querySelector('.wrap');heroInner.classList.add('workspace-trip-cover');
  const start=node('button','سفر جدیدم را بچین','workspace-primary workspace-cover-start');start.type='button';
  const explore=node('a','دیدن تجربیات سفر','workspace-cover-explore');
  explore.href='#home-experiences';
  const cancel=node('button','لغو این سفر','workspace-primary workspace-cover-start workspace-trip-cancel');
  cancel.id='planner-stop';cancel.type='button';cancel.hidden=true;
  cancel.addEventListener('click',()=>document.dispatchEvent(new Event('hamsafar-cancel-plan')));
  const cancelIcon=node('span','×','workspace-trip-action-icon');
  cancelIcon.setAttribute('aria-hidden','true');
  cancel.prepend(cancelIcon);
  const tripActions=node('div','','workspace-trip-actions');
  const itinerary=node('button','دیدن روزهای سفر','workspace-primary workspace-cover-start workspace-cover-itinerary');
  itinerary.type='button';
  itinerary.hidden=true;
  itinerary.addEventListener('click',()=>{
   selectTripSection('itinerary-panel');
   const firstDay=document.querySelector('#day-nav a');
   if(!firstDay)return;
   firstDay.focus({preventScroll:true});
   firstDay.scrollIntoView({block:'center'});
  });
  tripActions.append(itinerary,start,cancel);
  const coverLinks=node('div','','workspace-cover-links');
  coverLinks.append(explore,document.getElementById('sample'));
  heroInner.append(tripActions,coverLinks);
  const openPreferences=target=>{
   const preferences=target?.closest('.planner-preferences');
   if(preferences)preferences.open=true;
  };
  const openEditor=()=>{
   if(document.body.classList.contains('workspace-map-open'))closeMap();
   editor.open=true;
   const destination=document.getElementById('road-form').elements.destination;
   destination.focus({preventScroll:true});
   destination.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  function showTaste() {
   if(location.hash!=='#taste-section')return;
   editor.open=true;
   const taste=document.getElementById('taste-section');
   taste.open=true;
   requestAnimationFrame(()=>taste.scrollIntoView({block:'start'}));
  }
  window.addEventListener('hashchange',showTaste);
  showTaste();
  const showComparison=()=>{
   if(location.hash!=='#travel-comparison')return;
   const comparison=document.getElementById('travel-comparison');
   editor.open=true;
   openPreferences(comparison);
   comparison.open=true;
   requestAnimationFrame(()=>comparison.scrollIntoView({block:'start'}));
  };
  window.addEventListener('hashchange',showComparison);
  showComparison();
  const tripForm=document.getElementById('road-form');
  tripForm.addEventListener('invalid',event=>{
   for(let detail=event.target.parentElement;detail&&detail!==tripForm;detail=detail.parentElement)
    if(detail.tagName==='DETAILS')detail.open=true;
  },true);
  const experience=new URLSearchParams(location.search);
  if(experience.has('experience')){
   openPreferences(document.getElementById('trip-idea'));
   document.getElementById('trip-idea').open=true;
   const fields=document.getElementById('road-form').elements;
   fields.destination.value=(experience.get('destination')??'').slice(0,60);
   fields.origin.value=(experience.get('origin')||fields.origin.value).slice(0,60);
   const suggestedDate=experience.get('suggestedDate')??'';
   const suggestedDays=Number(experience.get('suggestedDays'));
   if(/^\d{4}-\d{2}-\d{2}$/.test(suggestedDate)&&Number.isFinite(Date.parse(suggestedDate))&&Number.isInteger(suggestedDays)&&suggestedDays>=1&&suggestedDays<=30){
    fields.start.value=suggestedDate;
    fields.end.value=new Date(Date.parse(suggestedDate)+(suggestedDays-1)*86400000).toISOString().slice(0,10);
    fields.travelers.value=experience.get('suggestedTravelers')??'';
    fields.budget.value=experience.get('suggestedBudget')??'';
    const mode=experience.get('suggestedTransport');
    if(['road','plane','train','bus','ferry'].includes(mode)){
     fields.transport.value=mode;
     fields.transport.dispatchEvent(new Event('change'));
    }
    fields.start.dispatchEvent(new Event('change'));
   }
   fields.prompt.value=('شخصی‌سازی «'+experience.get('experience')+'». توقف‌های پیشنهادی: '+(experience.get('stops')??'')+(experience.has('preference')?' · '+experience.get('preference'):'')).slice(0,400);
   editor.open=true;
   requestAnimationFrame(()=>editor.scrollIntoView({block:'start'}));
  }
  newTrip.addEventListener('click',()=>{
   if(document.getElementById('road-result').hidden)openEditor();
   else document.dispatchEvent(new Event('hamsafar-new-plan'));
  });
  start.addEventListener('click',()=>{if(!document.getElementById('road-result').hidden)document.dispatchEvent(new Event('hamsafar-edit-itinerary'));else openEditor();});

  if(experience.has('new')&&document.getElementById('road-result').hidden)requestAnimationFrame(openEditor);
  overview.addEventListener('click',()=>{scroller.scrollTo({top:0,behavior:'smooth'});mapController.setPlan(days,planMapContext);});
  document.querySelector('[data-inspire]')?.addEventListener('click',event=>{
   const form=document.getElementById('road-form');form.elements.prompt.value=event.currentTarget.dataset.inspire;
   openPreferences(document.getElementById('trip-idea'));
   document.getElementById('trip-idea').open=true;
   editor.open=true;editor.scrollIntoView({block:'start',behavior:'smooth'});form.elements.prompt.focus({preventScroll:true});
  });
  mapButton.addEventListener('click',()=>document.body.classList.contains('workspace-map-open')?closeMap():openMap());
  selectTripSection=installTripTabs();
  document.addEventListener('hamsafar-trip-section',event=>selectTripSection(event.detail,true));
  document.addEventListener('hamsafar-guidance-start',()=>selectTripSection('itinerary-panel'));
  function planReady(data) {
   planMapContext={planId:data.id,guests:data.guests,origin:data.origin,destination:data.destination};
   selectTripSection('itinerary-panel');
   days=data.days;editor.open=false;
   hero.querySelector('h1').textContent=data.title.replace(/^برنامهٔ /,'');
   hero.querySelector('p').textContent=data.summary;
   hero.classList.add('has-trip');start.textContent='ویرایش برنامهٔ سفر';explore.hidden=true;
   const editIcon=node('span','✎','workspace-trip-action-icon');
   editIcon.setAttribute('aria-hidden','true');
   start.prepend(editIcon);
   cancel.hidden=false;
   itinerary.hidden=false;
   document.getElementById('workspace-discover').hidden=true;
   railDays.classList.remove('rail-placeholder');
   railDays.replaceChildren(...days.map(({day},index)=>{
    const button=node('button','','rail-day');button.type='button';button.dataset.workspaceDay=index;
    button.append(node('span','روز '+number.format(index+1),'rail-day-index'),node('strong',day.city),node('small',shortTripDate(day.date)));
    button.addEventListener('click',()=>selectDay(index));return button;
   }));
   document.querySelector('.result-head').classList.add('workspace-result-head');
   mapController.setPlan(days,planMapContext);
  }
  document.addEventListener('hamsafar-plan-cleared',()=>{
   days=[];
   editor.open=false;
   hero.querySelector('h1').textContent='برنامهٔ سفرت را بچین';
   hero.querySelector('p').textContent='از اولین توقف تا آخرین شب اقامت.';
   hero.classList.remove('has-trip');
   start.textContent='سفر جدیدم را بچین';
   cancel.hidden=true;
   itinerary.hidden=true;
   explore.hidden=false;
   document.getElementById('workspace-discover').hidden=false;
   railDays.replaceChildren();
   railDays.classList.add('rail-placeholder');
   mapController.setPlan([]);
  });
  document.addEventListener('hamsafar-plan-ready',event=>planReady(event.detail));
  const result=document.getElementById('road-result');
  if(!result.hidden&&result.dataset.workspaceDays)planReady({...JSON.parse(result.dataset.workspaceContext||'{}'),title:document.getElementById('road-title').textContent,summary:document.getElementById('road-summary').textContent,days:JSON.parse(result.dataset.workspaceDays)});
  const dayNav=document.getElementById('day-nav');
  dayNav.addEventListener('wheel',event=>{
   if(!matchMedia('(hover: hover) and (pointer: fine)').matches ||
      event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY)return;
   const offset=dayNav.scrollLeft;
   // The RTL list starts at zero and moves left as later days come into view.
   const unit=event.deltaMode===1?16:event.deltaMode===2?dayNav.clientWidth:1;
   dayNav.scrollLeft=offset-event.deltaY*unit;
   if(dayNav.scrollLeft!==offset)event.preventDefault();
  },{passive:false});
  dayNav.addEventListener('click',event=>{
   const anchor=event.target.closest('a');if(!anchor)return;
   const match=/trip-day-(\d+)/.exec(anchor.hash);if(match)selectDay(Number(match[1])-1,false);
  });
  document.addEventListener('hamsafar-guidance-start',event=>{
   openMap();
   const {route,dayIndex,stepIndex}=event.detail;
   mapController.startGuidance(route,dayIndex,stepIndex);
  });
  document.addEventListener('hamsafar-guidance-position',event=>mapController.updatePosition(event.detail));
  document.addEventListener('hamsafar-guidance-moving',()=>{
   document.body.classList.add('workspace-driving-map');
   openMap();
  });
  document.addEventListener('hamsafar-guidance-step',event=>{
   const {dayIndex,stepIndex,title}=event.detail;
   document.querySelectorAll('.is-traveling-day,.is-traveling-step').forEach(item=>item.classList.remove('is-traveling-day','is-traveling-step'));
   const day=document.getElementById('trip-day-'+(dayIndex+1));
   day?.classList.add('is-traveling-day');
   day?.querySelector('[data-itinerary-step="'+stepIndex+'"]')?.classList.add('is-traveling-step');
   document.querySelector('[data-workspace-day="'+dayIndex+'"]')?.classList.add('is-traveling-day');
   mapController.showLiveStep(title);
   mapController.setLiveStep(event.detail);
  });
  document.addEventListener('hamsafar-guidance-pause',()=>mapController.clearPosition());
  document.addEventListener('hamsafar-guidance-stop',()=>{
   document.body.classList.remove('workspace-driving-map');
   document.querySelectorAll('.is-traveling-day,.is-traveling-step').forEach(item=>item.classList.remove('is-traveling-day','is-traveling-step'));
   mapController.showLiveStep('');
   mapController.stopGuidance();
  });
  mapController.init();
 }else {
  const backdrop=node('button','','workspace-map-backdrop');backdrop.type='button';backdrop.setAttribute('aria-label','بستن نقشه');backdrop.hidden=true;backdrop.addEventListener('click',closeMap);document.body.append(backdrop);
  secondary=mountSecondaryWorkspace({content,mapController,openMap,closeMap});mapButton=secondary?.mapButton;menu=secondary?.menu;
  document.body.addEventListener('keydown',event=>{if(event.key==='Escape')closeMap();});
 }
 mountChatNotifications(document.querySelector('header .workspace-header-actions'));
 installMobileWorkspace({openMap,closeMap,menu,isPlanner});
 document.addEventListener('hamsafar-layout-change',()=>{mapController.init();mapController.resize();});
 document.addEventListener('hamsafar-google-place-show',()=>openMap());
 document.addEventListener('hamsafar-itinerary-places-show',event=>{openMap();mapController.show({kind:'places',...event.detail},event.detail.title);});
 document.addEventListener('hamsafar-venues-show',event=>{openMap();mapController.show({kind:'venues',...event.detail},event.detail.title||'رزرو در همسفر');});
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const anchor=event.target.closest('a[href]');if(!anchor||anchor.closest('.workspace-map,.google-places-dialog'))return;
  const action=parseMapLink(anchor.href);if(!action)return;
  event.preventDefault();lastMapTrigger=anchor;
  openMap();mapController.show(action,anchor.textContent.trim());
 },true);
 window.addEventListener('resize',()=>{mapController.init();mapController.resize();if(!isPlanner)mapButton?.setAttribute('aria-pressed',String(document.body.classList.contains('workspace-map-open')||(innerWidth>1000&&document.body.classList.contains('secondary-map-docked')&&!document.body.classList.contains('secondary-map-hidden'))));});
 if(isPlanner)document.body.addEventListener('keydown',event=>{if(event.key==='Escape')closeMap();});
}
