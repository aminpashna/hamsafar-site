import {createTripConditions} from './trip-conditions.mjs?v=trip-conditions-190';
import {googleDayRequest,mapsAPI} from './google-maps-client.mjs';
import {GoogleMapView,nextTurn} from './google-map-view.mjs';
import {openGooglePlaces,openGoogleRoute,setGoogleLiveContext} from './google-places.mjs';
import {roadGeometry,roadWaypoints} from './road-geometry.mjs';
import {cityPoint} from './map-data.mjs';
import {numberedMapStops,dailyMapPlan} from './map-stops.mjs';
import {mapEmbedURL} from './map-links.mjs';
import {LiveRoadRoute,validLiveFix,googleNavigationLink,liveWaypoints} from './live-route.mjs';
import {mapAppearance,movementHeading} from './navigation-view.mjs';
import {routeProgress} from './navigation-progress.mjs';
import {isRadioTravel} from './radio-core.mjs';
import {matchItineraryPlace,itineraryPlaces,itineraryPlaceContext} from './itinerary-places.mjs';
import {venueById,itineraryVenues,venueURL} from './venue-catalog.mjs';
import {venueLeafletIcon} from './venue-marker.mjs';
import {itineraryMapPlan,itineraryRouteColors} from './alternative-map-model.mjs';
import {createItineraryRouteOverview} from './itinerary-route-overview.mjs';
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const number=new Intl.NumberFormat('fa-IR');
export function createMapPanel({onSelectDay=()=>{},onClose=()=>{}}={}) {
 const panel=node('aside','','workspace-map');panel.id='workspace-map';panel.setAttribute('aria-label','نقشهٔ تعاملی سفر');
 const toolbar=node('div','','map-toolbar');
 const title=node('div','','map-heading');title.append(node('span','نقشهٔ سفر','map-eyebrow'),node('strong','همه‌چیز، روی یک نقشه'));
 const actions=node('div','','map-actions');
 const provider=node('small','در حال اتصال به Google Maps…','map-provider-state');title.append(provider);
 const retryGoogle=node('button','تلاش دوباره برای نقشهٔ گوگل');retryGoogle.type='button';retryGoogle.hidden=true;
 retryGoogle.addEventListener('click',async()=>{retryGoogle.disabled=true;provider.textContent='در حال اتصال به Google Maps…';try{await googleView.init();}finally{retryGoogle.disabled=false;}});
 const overview=node('button','همهٔ توقف‌ها');overview.type='button';overview.title='نمایش همهٔ شهرهای سفر';
 const close=node('button','بازگشت به برنامه','map-close');close.type='button';
 actions.append(overview,close);toolbar.append(title,actions);
 const canvas=node('div','','map-canvas');canvas.id='trip-map-canvas';canvas.setAttribute('aria-label','نقشهٔ شهرها و توقف‌های سفر');
 const frame=document.createElement('iframe');frame.className='map-detail-frame';frame.title='نقشهٔ مکان یا مسیر انتخاب‌شده';frame.hidden=true;frame.referrerPolicy='origin';frame.setAttribute('allowfullscreen','');frame.setAttribute('loading','lazy');
 const googleCanvas=node('div','','google-map-canvas');googleCanvas.hidden=true;googleCanvas.setAttribute('aria-label','نقشهٔ گوگل با ترافیک زنده');
 const turn=node('div','','google-turn-banner');turn.hidden=true;turn.setAttribute('role','status');
 const routeChoices=node('div','','google-route-options');routeChoices.hidden=true;
 const eta=node('div','','google-navigation-eta');eta.hidden=true;eta.setAttribute('role','status');
 const recenter=node('button','⌖ دنبال‌کردن من','google-navigation-recenter');recenter.type='button';recenter.hidden=true;recenter.addEventListener('click',()=>{driving.value='driving';googleView.setMode('driving');centerPosition();});
 const style=node('link');style.rel='stylesheet';style.href='./google-maps.css';style.dataset.googleMapsStyle='';if(!document.querySelector('link[data-google-maps-style]'))document.head.append(style);
 const status=node('div','برای دیدن مکان، روی نقشهٔ هر توقف بزن.','map-status');status.setAttribute('role','status');
 const legend=node('div','','map-legend');legend.append(node('span','','map-dot'),node('span','نقشهٔ آنلاین · جابه‌جایی و بزرگ‌نمایی آزاد'));
 const routeLegend=node('div','','map-route-legend'),outboundKey=node('span','مسیر رفت','is-outbound'),inboundKey=node('span','مسیر برگشت','is-inbound'),overviewStatus=node('small','','map-route-overview-status');
 routeLegend.setAttribute('aria-label','راهنمای مسیر رفت و برگشت');overviewStatus.setAttribute('aria-live','polite');routeLegend.hidden=true;routeLegend.append(outboundKey,inboundKey,overviewStatus);
 const back=node('button','بازگشت به نمای شهرهای سفر','map-overview-back');back.type='button';back.hidden=true;
 const daily=node('details','','map-day-plan');daily.hidden=true;
 const dailyTitle=node('summary');
 const dailyItems=node('ul');
 daily.append(dailyTitle,dailyItems);
 const activeStep=node('div','','map-live-step');activeStep.hidden=true;
 const activeTitle=node('strong');
 const advance=node('button','مرحلهٔ بعد');advance.type='button';
 advance.addEventListener('click',()=>document.getElementById('go-advance')?.click());
 activeStep.append(activeTitle,advance);
 const display=node('details','','map-display-options');
 const tripTools=node('details','','map-trip-tools');
 function controlTitle(label){
  const summary=node('summary');summary.append(node('span',label,'map-control-label'));
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('class','map-control-chevron');icon.setAttribute('viewBox','0 0 20 20');icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false');
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','m5 7.5 5 5 5-5');icon.append(path);summary.append(icon);return summary;
 }
 const tripTitle=controlTitle('اطلاعات سفر و رادیو');tripTools.append(tripTitle);
 const conditions=createTripConditions();
 const tripBody=node('div','','map-trip-content');tripBody.id='map-trip-content';tripTitle.setAttribute('aria-controls',tripBody.id);
 const tripHeader=node('div','','map-trip-header');tripHeader.append(node('strong','اطلاعات سفر و رادیو'));
 const tripClose=node('button','×');tripClose.type='button';tripClose.setAttribute('aria-label','بستن اطلاعات سفر و رادیو');tripHeader.append(tripClose);
 const radioSlot=node('section','','map-radio-slot');radioSlot.setAttribute('aria-label','رادیوی همراه روی نقشه');
 const radioOpen=node('button','انتخاب رادیو همراه');radioOpen.type='button';radioOpen.addEventListener('click',()=>document.dispatchEvent(new Event('hamsafar-open-radio')));
 radioSlot.append(radioOpen);
 tripBody.append(tripHeader,activeStep,turn,eta,routeChoices,recenter,status,conditions.panel,daily,legend,radioSlot);tripTools.append(tripBody);
 const dock=node('div','','map-controls-dock');dock.append(display,tripTools);
 const displayTitle=controlTitle('نمایش نقشه');displayTitle.setAttribute('aria-controls','map-options-content');
 const optionsBody=node('div','','map-options-body');optionsBody.id='map-options-content';
 const optionsHeader=node('div','','map-options-header');optionsHeader.append(node('strong','تنظیمات نقشه'));
 const optionsClose=node('button','×','map-options-close');optionsClose.type='button';optionsClose.setAttribute('aria-label','بستن تنظیمات نقشه');optionsHeader.append(optionsClose);
 const optionsScrim=node('button','','map-options-backdrop');optionsScrim.type='button';optionsScrim.tabIndex=-1;optionsScrim.setAttribute('aria-hidden','true');optionsScrim.hidden=true;
 function closeDisplay(focus=true){display.open=false;tripTools.open=false;optionsScrim.hidden=true;panel.classList.remove('map-options-open');if(focus)displayTitle.focus({preventScroll:true});}
 tripClose.addEventListener('click',()=>{closeDisplay(false);tripTitle.focus({preventScroll:true});});
 optionsClose.addEventListener('click',()=>closeDisplay());optionsScrim.addEventListener('click',()=>closeDisplay());
 const syncDock=()=>{const open=display.open||tripTools.open;optionsScrim.hidden=!open;panel.classList.toggle('map-options-open',open);displayTitle.setAttribute('aria-expanded',String(display.open));tripTitle.setAttribute('aria-expanded',String(tripTools.open));syncRadioDock();};
 display.addEventListener('toggle',()=>{if(display.open){tripTools.open=false;optionsClose.focus({preventScroll:true});}syncDock();});
 tripTools.addEventListener('toggle',()=>{if(tripTools.open){display.open=false;tripClose.focus({preventScroll:true});}conditions.setVisible(tripTools.open&&panel.getClientRects().length>0);syncDock();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&(display.open||tripTools.open)){event.preventDefault();event.stopPropagation();const tripWasOpen=tripTools.open;closeDisplay(false);(tripWasOpen?tripTitle:displayTitle).focus({preventScroll:true});}},true);
 const themeLabel=node('label','رنگ نقشه','map-option-field');
 const theme=node('select');theme.setAttribute('aria-label','رنگ نقشه');
 for(const [value,text] of [['auto','خودکار'],['day','روز'],['night','شب']]){const option=node('option',text);option.value=value;theme.append(option);}
 try{theme.value=localStorage.getItem('hamsafar-map-theme')||'auto';}catch{}
 if(!theme.value)theme.value='auto';
 themeLabel.append(theme);
 const follow=node('button','دنبال‌کردن حرکت');follow.type='button';follow.setAttribute('aria-pressed','true');
 const routeView=node('button','نمای کل مسیر');routeView.type='button';
 const google=node('a','مسیریابی و ترافیک در گوگل','map-google-navigation');google.target='_blank';google.rel='noopener';google.hidden=true;
 const googleSummary=node('button','زمان رسیدن و مسیرهای جایگزین گوگل');googleSummary.type='button';googleSummary.addEventListener('click',()=>{if(!liveRoute.active||!validLiveFix(liveRoute.fix)){status.textContent='اول «بزن بریم» و GPS را فعال کن.';return;}const entry=liveRoute.entries[liveRoute.stepIndex],points=liveWaypoints(liveRoute.fix.point,liveRoute.entries,liveRoute.stepIndex);openGoogleRoute({points:points.length?points:[liveRoute.fix.point],destination:entry.googlePlaceId?{placeId:entry.googlePlaceId}:points.length<2?{query:entry.map||liveRoute.city,city:liveRoute.city}:null,travelMode:entry.transport==='walking'?'WALK':'DRIVE',url:googleNavigationLink({city:liveRoute.city},entry,liveRoute.fix)});});
 const note=node('p','نقشهٔ فعلی بدون ترافیک زنده است.');
 const driving=node('select');driving.disabled=true;driving.setAttribute('aria-label','جهت نمایش حرکت');for(const [v,t] of [['north','شمال بالا'],['driving','نمای رانندگی']])driving.add(new Option(t,v));
 const traffic=node('button','ترافیک مسیر جاری: روشن');traffic.type='button';traffic.setAttribute('aria-pressed','true');traffic.disabled=true;
 const nearby=node('button','اقامتگاه، غذا و اطراف من','map-google-places');nearby.type='button';nearby.addEventListener('click',()=>openPlaces());
 const refresh=node('button','به‌روزرسانی مسیر و ترافیک');refresh.type='button';refresh.addEventListener('click',()=>{if(validLiveFix(liveRoute.fix)&&!liveRoute.pending){liveRoute.lastPoint=null;liveRoute.retryAt=0;liveRoute.update(liveRoute.fix);}});
 const directionLabel=node('label','جهت نمایش','map-option-field');directionLabel.append(driving);
 const optionsScroll=node('div','','map-options-scroll');
 optionsScroll.tabIndex=0;optionsScroll.setAttribute('role','region');optionsScroll.setAttribute('aria-label','گزینه‌های نمایش نقشه');
 function optionGroup(title,controls,className=''){const section=node('section','','map-options-section '+className);section.append(node('h3',title));const grid=node('div','','map-options-grid');grid.append(...controls);section.append(grid);return section;}
 optionsScroll.append(optionGroup('ظاهر نقشه',[themeLabel,directionLabel,traffic]),optionGroup('حرکت و مسیر',[follow,routeView,refresh]),optionGroup('اطراف و مسیریابی',[nearby,googleSummary,google],'map-options-services'),note,retryGoogle);
 optionsBody.append(optionsHeader,optionsScroll);display.append(displayTitle,optionsBody);
 display.addEventListener('click',event=>{if([follow,routeView,refresh,nearby,googleSummary,google].includes(event.target.closest('button,a')))closeDisplay(false);});
 panel.append(toolbar,canvas,googleCanvas,frame,back,optionsScrim,dock,routeLegend);
 function syncRadioDock(){
  const visible=panel.getClientRects().length>0;
  conditions.setVisible(visible&&tripTools.open);
  for(const element of document.querySelectorAll('.radio-mini,.radio-auto-notice')){
   if(visible){if(element.parentElement!==radioSlot)radioSlot.append(element);element.dataset.mapDocked='true';}
   else if(element.dataset.mapDocked==='true'){delete element.dataset.mapDocked;document.body.append(element);}
  }
  const top=toolbar.offsetTop+toolbar.getBoundingClientRect().height+10;
  dock.style.top=top+'px';
  dock.style.setProperty('--map-tools-body-top',(dock.getBoundingClientRect().height+8)+'px');
  dock.style.setProperty('--map-tools-body-height',Math.max(80,panel.clientHeight-top-dock.getBoundingClientRect().height-20)+'px');
 }
 document.addEventListener('hamsafar-radio-player-ready',syncRadioDock);
 document.addEventListener('hamsafar-layout-change',syncRadioDock);
 requestAnimationFrame(syncRadioDock);
 let following=true,lastDisplayFix=null,turnIndex=0,googleStage=null;
 function appearance(){panel.dataset.mapAppearance=mapAppearance(theme.value);if(typeof googleView!=='undefined')googleView.setTheme(panel.dataset.mapAppearance);}
 panel.dataset.mapAppearance=mapAppearance(theme.value);
 theme.addEventListener('change',()=>{appearance();try{localStorage.setItem('hamsafar-map-theme',theme.value);}catch{}});
 document.addEventListener('visibilitychange',appearance);
 function setFollowing(value){following=value;googleView.following=value;follow.setAttribute('aria-pressed',String(value));panel.dataset.mapFollowing=String(value);}
 function centerPosition(){if(validLiveFix(liveRoute.fix)){setFollowing(true);map?.setView(liveRoute.fix.point,16,{animate:true});googleView.position(liveRoute.fix);}else status.textContent='برای دنبال‌کردن حرکت، سفر زنده و GPS را فعال کن.';}
 follow.addEventListener('click',centerPosition);
 function fitRoad(){if(googleView.ready)googleView.fit();if(!liveRoute.active&&selectedDay===-1&&overviewRoadLayer?.getLayers().length)map.fitBounds(overviewRoadLayer.getBounds(),{padding:[50,85],maxZoom:12});else if(liveRoadLayer?.getLayers().length)map.fitBounds(liveRoadLayer.getBounds(),{padding:[40,85],maxZoom:14});}
 routeView.addEventListener('click',()=>{setFollowing(false);fitRoad();});
 google.addEventListener('click',()=>updateGoogle());
 function updateGoogle(){const entry=liveRoute.entries?.[liveRoute.stepIndex];google.hidden=!liveRoute.active||!entry;if(entry)google.href=googleNavigationLink({city:liveRoute.city},entry,liveRoute.fix);}

 function showLiveStep(title){
  activeTitle.textContent='مرحلهٔ جاری · '+title;
  activeStep.hidden=!title;
 }
 const nativeMaps=location.hostname==='appassets.androidplatform.net'&&typeof window.HamsafarAndroid?.showMap==='function';
 let nativeURL='';
 function hideNativeMap(){nativeURL='';if(nativeMaps)window.HamsafarAndroid.hideMap();}
 function syncNativeMap(){
  if(!nativeURL||!panel.getClientRects().length)return;
  const rect=frame.getBoundingClientRect();
  if(rect.width>0&&rect.height>0)window.HamsafarAndroid.showMap(nativeURL,rect.left,rect.top,rect.width,rect.height,document.documentElement.clientWidth);
 }
 let guidanceLayer,liveMarker,trail,liveRoadLayer,fitLiveRoute=false;
 function googleFailed(message){googleCanvas.hidden=true;eta.hidden=true;recenter.hidden=true;provider.textContent='نقشهٔ جایگزین · اتصال گوگل برقرار نیست';provider.title=message;panel.dataset.mapProvider='fallback';retryGoogle.hidden=false;note.textContent=message;status.textContent=message;traffic.disabled=true;driving.disabled=true;}
 const googleView=new GoogleMapView(googleCanvas,{onReady:()=>{googleCanvas.hidden=false;provider.textContent='Google Maps';provider.title='نقشهٔ اصلی گوگل';panel.dataset.mapProvider='google';retryGoogle.hidden=true;traffic.disabled=false;driving.disabled=false;note.textContent='نقشهٔ گوگل · ترافیک در محدوده‌های تحت پوشش؛ زمان رسیدن تخمینی است.';googleView.setTheme(panel.dataset.mapAppearance);if(panel.classList.contains('is-detail'))return;if(liveRoute.active){if(validLiveFix(liveRoute.fix)){liveRoute.lastPoint=null;liveRoute.update(liveRoute.fix);}else drawPlannedRoute();}else if(selectedDay>=0)selectDay(selectedDay);else draw();},onFailure:googleFailed,onDrag:()=>setFollowing(false),onSelect:onSelectDay});
 document.addEventListener('hamsafar-google-place-show',async event=>{init();clearOverview();if(await googleView.init()){frame.hidden=true;canvas.hidden=false;googleCanvas.hidden=false;setFollowing(false);googleView.showPlace(event.detail.place);status.textContent=event.detail.place.name+' · Google Maps';}});
 driving.addEventListener('change',()=>googleView.setMode(driving.value));
 traffic.addEventListener('click',()=>{const visible=traffic.getAttribute('aria-pressed')!=='true';traffic.setAttribute('aria-pressed',String(visible));traffic.textContent='ترافیک مسیر جاری: '+(visible?'روشن':'خاموش');googleView.setTraffic(visible);});
 document.addEventListener('hamsafar-google-map-error',()=>{googleView.ready=false;googleFailed('گوگل کلید مرورگر یا دامنه را نپذیرفت؛ نقشهٔ جایگزین نمایش داده می‌شود.');turn.hidden=true;routeChoices.hidden=true;if(liveRoute.active&&liveRoute.fix){liveRoute.lastPoint=null;liveRoute.update(liveRoute.fix);}});
 function openPlaces(){const dayIndex=googleStage?.dayIndex??Math.max(0,selectedDay),afterIndex=googleStage?.stepIndex,entry=days[dayIndex];openGooglePlaces({city:entry?.day.city,scope:liveRoute.active?'gps':'city',live:liveRoute.active,dayIndex,onChoose:document.getElementById('road-form')&&!new URLSearchParams(location.search).has('viewPlan')?reference=>{const detail={reference,dayIndex,afterIndex};document.dispatchEvent(new CustomEvent('hamsafar-add-google-stop',{detail}));if(detail.error)throw Error(detail.error);}:null});}
 async function navigationRoute(points,options){
  let failure='';
  if(googleView.ready){try{const result=await googleView.routeRequest(points,options);return {...result.routes[0],alternatives:result.routes,updatedAt:result.updatedAt};}catch(error){failure=error.message;}}
  if(options.destination?.placeId)return null;
  const result=await roadGeometry(points,options);return result?{...result,source:'osm',googleError:failure}:null;
 }
 const liveRoute=new LiveRoadRoute({route:navigationRoute,changed:renderLiveRoute,minInterval:30000,refreshAfter:120000});
 function showTurn(fix){
  const route=googleView.route;if(!googleView.ready||route?.source!=='google'){turn.hidden=true;eta.hidden=true;recenter.hidden=true;return;}
  recenter.hidden=!liveRoute.active;const progress=routeProgress(route,fix.point);
  if(liveRoute.active&&progress){eta.replaceChildren(node('strong',number.format(Math.round(progress.remainingKM*10)/10)+' کیلومتر باقی‌مانده'),node('span',progress.remainingMinutes===null?'':number.format(progress.remainingMinutes)+' دقیقه · رسیدن حدود '+new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit'}).format(Date.now()+progress.remainingMinutes*60000)),node('small',progress.offRoadMeters>Math.max(70,fix.accuracy*2)?'خارج از مسیر · در حال بررسی مسیر تازه':'برآورد روی مسیر فعلی'+(route.traffic?' با ترافیک گوگل':'')));eta.hidden=false;}
  const result=nextTurn(route,fix,turnIndex);if(!result){turn.hidden=true;return;}turnIndex=result.index;turn.replaceChildren(node('strong',result.instruction),node('small','حدود '+number.format(result.meters)+' متر · Google Maps'));turn.hidden=false;
 }
 function routeAlternatives(route){routeChoices.replaceChildren();routeChoices.hidden=route.source!=='google'||!googleView.ready||(route.alternatives??[]).length<2;for(const [i,r] of (route.alternatives??[]).entries()){const b=node('button',(i?'مسیر '+number.format(i+1):'مسیر پیشنهادی')+' · '+number.format(r.minutes)+' دقیقه');b.type='button';b.setAttribute('aria-pressed',String(i===0));b.addEventListener('click',()=>{routeChoices.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));googleView.showRoute(r);conditionsRoute={...r,updatedAt:route.updatedAt};syncConditions();turnIndex=0;setGoogleLiveContext({encodedPolyline:r.encodedPolyline});status.textContent='Google Maps · '+number.format(r.km)+' کیلومتر · '+number.format(r.minutes)+' دقیقه'+(r.traffic?' با وضعیت ترافیک':'');if(liveRoute.fix)showTurn(liveRoute.fix);});routeChoices.append(b);}}

 let dayRequest=0,plannedRequest=0,conditionsRoute=null;
 function syncConditions(){conditions.setContext({days,selectedDay,stage:liveRoute.active?googleStage:null,route:conditionsRoute,plan:venueContext,live:liveRoute.active&&googleView.trafficScope});}
 let map,layer,venueLayer,overviewRoadLayer,tiles,days=[],selectedDay=-1,loading=0,refreshTimer,initialized=false,venueContext={};
 const overviewRoutes=createItineraryRouteOverview({changed:renderOverviewRoutes});
 function clearOverview(){overviewRoutes.clear();overviewRoadLayer?.clearLayers();routeLegend.hidden=true;delete panel.dataset.overviewRouteState;}
 function renderOverviewRoutes({model,routes,state}){
  if(!map||!overviewRoadLayer||liveRoute.active||selectedDay>=0||panel.classList.contains('is-detail'))return;
  overviewRoadLayer.clearLayers();panel.dataset.overviewRouteState=state;
  routeLegend.hidden=!model.legs.length;inboundKey.hidden=!model.legs.some(leg=>leg.direction==='inbound');outboundKey.hidden=!model.legs.some(leg=>leg.direction==='outbound');
  for(const row of routes){
   const faint=row.sketch||row.nonRoad;
   window.L.polyline(row.points,{color:itineraryRouteColors[row.direction],weight:faint?2:row.direction==='outbound'?6:4,opacity:faint?.4:.95,...(faint?{dashArray:'3 9'}:row.direction==='inbound'?{dashArray:'9 7'}:{})}).addTo(overviewRoadLayer);
  }
  const missing=model.unmapped.length?' مختصات '+model.unmapped.join('، ')+' در دسترس نیست.':'';
  overviewStatus.textContent=state==='loading'?'در حال دریافت مسیر جاده‌ای…':state==='ready'?'مسیر جاده‌ای برنامه':state==='partial'?'بخشی از مسیر دریافت نشد؛ نقطه‌چین کم‌رنگ تقریبی است.':state==='unavailable'?'مسیر جاده‌ای دریافت نشد؛ نقطه‌چین کم‌رنگ فقط ترتیب شهرهاست.':model.unmapped.length?'بخشی از مسیر مختصات قابل نمایش ندارد.':model.legs.length?'نقطه‌چین فقط ارتباط بخش‌های غیرجاده‌ای است.':'';
  status.textContent=overviewStatus.textContent+(routes.some(row=>row.nonRoad)&&state!=='overview'?' نقطه‌چین، ارتباط بخش‌های غیرجاده‌ای یا مرزی است.':'')+missing;
  googleView.showOverviewRoutes(routes,{fit:state!=='loading'});
  if(state!=='loading'&&overviewRoadLayer.getLayers().length){const bounds=overviewRoadLayer.getBounds();if(layer.getLayers().length)bounds.extend(layer.getBounds());map.fitBounds(bounds,{padding:[50,85],maxZoom:12});}
 }
 function syncVenues(venues,{fit=false}={}){
  const records=venues.map(v=>({...v,url:venueURL(v.id,{...venueContext,date:v.date,guests:v.guests??venueContext.guests,planId:v.planId??venueContext.planId,dayIndex:v.dayIndex,stepIndex:v.stepIndex})}));
  venueLayer?.clearLayers();
  if(map&&venueLayer)for(const v of records){const icon=venueLeafletIcon(window.L,v.kind);const marker=window.L.marker(v.point,{icon,title:v.name+' · نمونهٔ همسفر',zIndexOffset:1000}).addTo(venueLayer).bindTooltip(v.name,{direction:'right'});marker.on('click',()=>{location.href=v.url;});}
  googleView.setVenuePins(records,{fit});
  if(fit&&map&&records.length)map.fitBounds(venueLayer.getBounds(),{padding:[65,85],maxZoom:16});
 }
 function init() {
  if(initialized || !panel.getClientRects().length) return;
  initialized=true;
  if(!window.L) {status.textContent='بارگذاری نقشه ممکن نشد. صفحه را تازه کن.';return;}
  map=window.L.map(canvas,{zoomControl:false,scrollWheelZoom:true}).setView(cityPoint('تهران')||[35.69,51.39],10);
  map.on('dragstart',()=>{if(liveRoute.active)setFollowing(false);});
  window.L.control.zoom({position:'bottomright'}).addTo(map);
  tiles=window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'origin',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> · <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">OSRM / FOSSGIS</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">اصلاح نقشه</a>',keepBuffer:1}).addTo(map);
  tiles.on('tileerror',()=>{if(!frame.hidden)return;status.textContent='دریافت بخشی از نقشه ممکن نشد؛ اتصال اینترنت را بررسی کن.';});
  layer=window.L.featureGroup().addTo(map);
  overviewRoadLayer=window.L.featureGroup().addTo(map);
  venueLayer=window.L.featureGroup().addTo(map);
  guidanceLayer=window.L.featureGroup().addTo(map);
  liveRoadLayer=window.L.featureGroup().addTo(guidanceLayer);
  draw();void googleView.init();
 }
 function resize(){if(nativeURL)requestAnimationFrame(syncNativeMap);if(!map)return;clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{map.invalidateSize({pan:false});if(googleView.ready)googleView.g.event?.trigger(googleView.map,'resize');if(following&&liveRoute.active&&validLiveFix(liveRoute.fix))map.panTo(liveRoute.fix.point,{animate:false});},60);}
 function showOverview() {googleView.setTrafficScope(false);turn.hidden=true;routeChoices.hidden=true;googleCanvas.hidden=!googleView.ready;dayRequest++;daily.hidden=true;selectedDay=-1;conditionsRoute=null;syncConditions();hideNativeMap();panel.classList.remove('is-detail');frame.hidden=true;canvas.hidden=false;back.hidden=true;title.querySelector('strong').textContent='مسیر رفت و برگشت برنامهٔ سفر';draw();resize();}
 function draw() {
  if(!map||!layer)return;
  if(liveRoute.active)return;
  clearOverview();layer.clearLayers();
  const model=itineraryMapPlan(days,venueContext),stops=model.stops.map(stop=>({...stop,dayIndex:stop.days[0]-1}));googleView.setStops(stops);
  syncVenues(itineraryVenues(days));
  const selectedPoint=days[selectedDay]&&cityPoint(days[selectedDay].day.city);
  for(const stop of stops){
   const {city,point,dayIndex}=stop;
   const date=days[dayIndex].day.date;
   const label=node('div','','map-popup');
   label.append(node('strong',stop.number===1?'مبدأ: '+city:city),
    node('p','روز '+number.format(dayIndex+1)+(date?' · '+date:'')));
   const show=node('button','دیدن برنامهٔ این روز');
   show.type='button';show.addEventListener('click',()=>onSelectDay(dayIndex));label.append(show);
   const selected=selectedPoint?.join(',')===point.join(',');
   const icon=window.L.divIcon({className:'trip-map-marker'+(selected?' is-selected':''),
    html:'<span><b>'+number.format(stop.number)+'</b></span>',iconSize:[32,40],iconAnchor:[16,40]});
   const marker=window.L.marker(point,{icon,title:city}).addTo(layer).bindPopup(label);
   marker.on('click',()=>onSelectDay(dayIndex));
  }
  if(stops.length){map.fitBounds(layer.getBounds(),{padding:[55,65],maxZoom:12});status.textContent='مبدأ ۱ است؛ بقیهٔ شهرها به ترتیب مسیر شماره‌گذاری شده‌اند.';}
  else status.textContent='نقشه آماده است. با ساخت برنامه، شهرهای سفرت اینجا مشخص می‌شوند.';
  if(selectedDay===-1&&model.legs.length)overviewRoutes.show(model);
 }
 function paintRoad(points,target){
  window.L.polyline(points,{color:'#fff',weight:11,opacity:.96,lineJoin:'round'}).addTo(target);
  return window.L.polyline(points,{color:'#2468df',weight:7,opacity:1,lineJoin:'round'}).addTo(target);
 }
 function drawPlannedRoute(){
  const request=++plannedRequest;
  const activeEntry=liveRoute.entries?.[liveRoute.stepIndex],legs=activeEntry?.leg?.length===2?[activeEntry]:[];
  const points=roadWaypoints(legs);
  if(!map||!layer)return;
  layer.clearLayers();
  const cities=[...new Set(legs.flatMap(entry=>entry.leg))];
  for(const [index,city] of cities.entries()){
   const point=cityPoint(city);if(!point)continue;
   const icon=window.L.divIcon({className:'trip-map-marker',html:'<span><b>'+number.format(index+1)+'</b></span>',iconSize:[32,40],iconAnchor:[16,40]});
   window.L.marker(point,{icon,title:city}).addTo(layer).bindTooltip((index===0?'مبدأ برنامه: ':'')+city);
  }
  if(layer.getLayers().length)map.fitBounds(layer.getBounds(),{padding:[45,85],maxZoom:12});
  status.textContent='مسیر برنامهٔ سفر؛ برای نمایش موقعیت و مسیر زنده، GPS را فعال کن.';
  panel.dataset.plannedRouteState=points.length>1?'loading':'unavailable';
  if(points.length<2)return;
  void navigationRoute(points,{}).then(route=>{
   if(request!==plannedRequest||!liveRoute.active||liveRoute.lastRoute||!layer)return;
   if(!route){panel.dataset.plannedRouteState='unavailable';status.textContent='شهرهای مسیر مشخص‌اند؛ دریافت مسیر جاده‌ای ممکن نشد. GPS و اتصال اینترنت را بررسی کن.';return;}
   panel.dataset.plannedRouteState='ready';conditionsRoute=route;syncConditions();
   if(route.source==='google')googleView.showRoute(route,{fit:true});
   else paintRoad(route.points,layer);
   if(!validLiveFix(liveRoute.fix)){
    if(route.source!=='google')map.fitBounds(layer.getBounds(),{padding:[45,85],maxZoom:13});
    status.textContent='مسیر برنامه · '+number.format(route.km)+' کیلومتر · '+number.format(route.minutes)+' دقیقه؛ برای موقعیت زنده GPS را فعال کن.';
   }
  });
 }
 function startGuidance(cities,dayIndex,stepIndex=0){
  init();showOverview();stopGuidance();
  clearOverview();
  layer?.clearLayers();daily.hidden=true;
  title.querySelector('strong').textContent='مسیر برنامه · در انتظار GPS';
  const entries=Number.isInteger(dayIndex)?days[dayIndex]?.entries??[]:days.flatMap(day=>day.entries??[]);
  googleStage={dayIndex:dayIndex??0,stepIndex};turnIndex=0;googleView.clear();
  googleView.setTrafficScope(isRadioTravel(entries[stepIndex])&&(!entries[stepIndex]?.transport||entries[stepIndex].transport==='road'));
  driving.value='driving';googleView.setMode('driving');
  liveRoute.start(entries,stepIndex,days[dayIndex]?.day.city??'');
  showLiveStep(entries[stepIndex]?.title??'');
  panel.dataset.liveRouteState='waiting';setFollowing(true);updateGoogle();
 }
 function renderLiveRoute(result){
  if(result.state==='ready')conditionsRoute=result.route;
  else if(['waiting','unavailable','position'].includes(result.state))conditionsRoute=null;
  syncConditions();
  panel.dataset.liveRouteState=result.state;
  if(!liveRoadLayer)return;
  if(result.state==='waiting'){title.querySelector('strong').textContent='مسیر برنامه · در انتظار GPS';liveRoadLayer.clearLayers();fitLiveRoute=true;delete panel.dataset.liveRouteOrigin;drawPlannedRoute();return;}
  if(result.state==='routing'){title.querySelector('strong').textContent='دریافت مسیر از موقعیت فعلی';status.textContent='موقعیت فعلی پیدا شد؛ در حال دریافت مسیر از همین نقطه…';return;}
  if(result.state==='ready'){
   title.querySelector('strong').textContent='سفر زنده · مسیر از موقعیت فعلی';
   plannedRequest++;layer.clearLayers();delete panel.dataset.plannedRouteState;
   liveRoadLayer.clearLayers();
   if(result.route.source==='google'&&!googleView.ready)return;
   if(googleView.ready)googleView.showRoute(result.route,{fit:!following});
   turnIndex=0;routeAlternatives(result.route);setGoogleLiveContext({encodedPolyline:result.route.encodedPolyline??''});
   if(liveRoute.fix)showTurn(liveRoute.fix);
   const line=result.route.source==='google'?null:paintRoad(result.route.points,liveRoadLayer);
   if(result.route.source!=='google')window.L.circleMarker(result.route.points.at(-1),{radius:7,color:'#fff',weight:3,fillColor:'#F07855',fillOpacity:1}).addTo(liveRoadLayer).bindTooltip('مقصد مسیر');
   if(line&&fitLiveRoute&&!following)map.fitBounds(line.getBounds(),{padding:[35,60],maxZoom:14});fitLiveRoute=false;
   panel.dataset.liveRouteOrigin=result.origin.join(',');
   status.textContent=(result.route.source==='google'?'Google Maps · ':'مسیر از موقعیت فعلی · ')+number.format(result.route.km)+' کیلومتر · '+number.format(result.route.minutes)+' دقیقه'+(result.route.traffic?' · با وضعیت ترافیک':' · بدون ترافیک زنده')+(result.route.googleError?' · '+result.route.googleError:'');
  }else status.textContent=result.state==='unavailable'?'موقعیت زنده فعال است؛ دریافت مسیر جاده‌ای ممکن نشد. از «مسیریابی از موقعیت فعلی» استفاده کن.':'موقعیت زنده فعال است؛ برای مسیر دقیق این توقف، «مسیریابی از موقعیت فعلی» را بزن.';
 }
 function setLiveStep({dayIndex,stepIndex}){
  googleStage={dayIndex,stepIndex};conditionsRoute=null;turnIndex=0;turn.hidden=true;routeChoices.hidden=true;
  const entries=days[dayIndex]?.entries;
  googleView.setTrafficScope(!!liveRoute.active&&isRadioTravel(entries?.[stepIndex])&&(!entries?.[stepIndex]?.transport||entries[stepIndex].transport==='road'));
  if(entries)liveRoute.stage(entries,stepIndex,days[dayIndex]?.day.city??'');
  updateGoogle();syncConditions();
 }
 function clearPosition(){
  eta.hidden=true;recenter.hidden=true;
  liveRoute.pause();delete panel.dataset.liveRouteOrigin;turn.hidden=true;routeChoices.hidden=true;googleView.clear();googleView.route=null;googleView.lastFix=null;setGoogleLiveContext({fix:null,encodedPolyline:''});
  liveMarker?.remove();
  trail?.remove();
  liveMarker=null;
  trail=null;lastDisplayFix=null;updateGoogle();
 }
 function stopGuidance(){
  googleView.setTrafficScope(false);
  plannedRequest++;delete panel.dataset.plannedRouteState;
  liveRoute.stop();showLiveStep('');googleStage=null;conditionsRoute=null;syncConditions();
  google.hidden=true;
  clearPosition();
  guidanceLayer?.clearLayers();
  if(guidanceLayer)liveRoadLayer=window.L.featureGroup().addTo(guidanceLayer);
  delete panel.dataset.liveRouteState;delete panel.dataset.liveRouteOrigin;
 }
 function updatePosition(fix){
  const {point,moved}=fix;
  if(!guidanceLayer||!liveRoute.active||!validLiveFix(fix))return;
  if(!liveMarker){
   liveMarker=window.L.marker(point,{icon:window.L.divIcon({className:'live-vehicle-marker',html:'<span class=live-vehicle-arrow>▲</span>',iconSize:[38,38],iconAnchor:[19,19]}),zIndexOffset:1000}).addTo(guidanceLayer);
   trail=window.L.polyline([point],{color:'#1375dc',weight:4,opacity:.8}).addTo(guidanceLayer);
   liveMarker.bindTooltip('موقعیت فعلی · مبدأ مسیر زنده');
   if(following)map.setView(point,16);
  }else if(moved){
   liveMarker.setLatLng(point);
   const points=trail.getLatLngs();
   trail.setLatLngs([...points.slice(-499),point]);
   if(following)map.panTo(point,{animate:true,duration:.5});
  }
  const heading=movementHeading(fix,lastDisplayFix);
  const arrow=liveMarker.getElement()?.querySelector('.live-vehicle-arrow');
  if(arrow&&heading!==null)arrow.style.transform='rotate('+heading+'deg)';
  if(!lastDisplayFix||heading!==null)lastDisplayFix=fix;
  googleView.following=following;googleView.position(fix);setGoogleLiveContext({fix});showTurn(fix);
  liveRoute.update(fix);updateGoogle();appearance();
 }
 function setPlan(next,context={}) {stopGuidance();days=next;venueContext=context;selectedDay=-1;init();showOverview();}
 function selectDay(index){
  if(!liveRoute.active)googleView.setTrafficScope(false);
  const entry=days[index];if(!entry)return;
  clearOverview();
  const request=++dayRequest;
  hideNativeMap();turn.hidden=true;routeChoices.hidden=true;googleCanvas.hidden=!googleView.ready;selectedDay=index;if(!liveRoute.active)conditionsRoute=null;syncConditions();panel.classList.remove('is-detail');
  frame.hidden=true;canvas.hidden=false;back.hidden=true;init();
  const {day}=entry,{legs,points,minutes,hasTime,incompleteTime,places}=dailyMapPlan(entry);
  const label='روز '+number.format(index+1)+' · '+day.city;
  title.querySelector('strong').textContent=label;
  const time=hasTime?'حدود '+number.format(minutes)+' دقیقه جابه‌جایی'+(incompleteTime?' برای بخش‌های زمان‌دار':''):
   legs.length?'زمان جابه‌جایی مشخص نشده':'گردش در '+day.city;
  dailyTitle.textContent=time+(places.length?' · '+number.format(places.length)+' مکان':'');
  daily.hidden=false;daily.open=true;
  const items=[];
  for(const leg of legs){
   const [from,to]=leg.leg;
   const row=node('li');
   const button=node('button',from+' تا '+to+(Number.isFinite(leg.length)?' · '+number.format(leg.length)+' دقیقه':''));
   button.type='button';
   button.addEventListener('click',()=>show(leg.transport&&leg.transport!=='road'?{kind:'place',query:to}:{kind:'route',from,to,mode:'driving'},button.textContent));
   row.append(button);items.push(row);
  }
  for(const place of places){
   const row=node('li');
   const button=node('button',place.title??place.name);
   button.type='button';
   button.addEventListener('click',()=>show({kind:'places',places:itineraryPlaces(place,day),...itineraryPlaceContext(place,day)},button.textContent));
   row.append(button);items.push(row);
  }
  dailyItems.replaceChildren(...items);
  syncVenues(itineraryVenues([entry]).map(v=>({...v,dayIndex:index})));
  if(liveRoute.active){resize();return;}
  if(map&&layer){
   layer.clearLayers();
   const keys=new Set(points.map(point=>point.join(',')));
   for(const stop of numberedMapStops(days).filter(stop=>keys.has(stop.point.join(',')))){
    const icon=window.L.divIcon({className:'trip-map-marker',html:'<span><b>'+number.format(stop.number)+'</b></span>',iconSize:[32,40],iconAnchor:[16,40]});
    window.L.marker(stop.point,{icon,title:stop.city}).addTo(layer).bindPopup(node('strong',stop.city));
   }
   if(layer.getLayers().length)map.fitBounds(layer.getBounds(),{padding:[50,70],maxZoom:13});
  }
  const waypoints=roadWaypoints(legs);
  status.textContent=waypoints.length>1?'در حال دریافت مسیر جاده‌ای…':'برای دیدن مکان، نام آن را انتخاب کن.';
  const googleDay=googleView.ready?googleDayRequest(entry):null;
  let routeFailure='';
  if(waypoints.length>1||googleDay)void (googleDay?mapsAPI('route',{...googleDay,traffic:false}).then(r=>({...r.routes[0],alternatives:r.routes,updatedAt:r.updatedAt})).catch(error=>{routeFailure=error.message;return null;}):navigationRoute(waypoints,{})).then(route=>{
   if(request!==dayRequest||!frame.hidden||panel.classList.contains('is-detail')||!layer)return;
   if(!route){status.textContent=routeFailure||'مسیر روی جاده در دسترس نیست. برای باز کردن مسیریاب، بخش مسیر را انتخاب کن.';return;}
   conditionsRoute=route;syncConditions();
   if(route.source==='google'){if(!googleView.ready)return;googleView.showRoute(route);routeAlternatives(route);}else {paintRoad(route.points,layer);if(googleView.ready)googleView.showRoute(route);}
   if(route.source!=='google'&&layer.getLayers().length)map.fitBounds(layer.getBounds(),{padding:[45,60],maxZoom:14});
   dailyTitle.textContent=number.format(route.km)+' کیلومتر · حدود '+number.format(route.minutes)+' دقیقه رانندگی'+
    (places.length?' · '+number.format(places.length)+' مکان':'');
   status.textContent=(route.source==='google'?'Google Maps · ':'مسیر جاده‌ای · ')+number.format(route.minutes)+' دقیقه'+(route.traffic?' · با وضعیت ترافیک':' · بدون ترافیک زنده');
  });
  resize();
 }
 async function show(action,label='') {
  clearOverview();
  googleView.setTrafficScope(false);
  const request=++dayRequest;
  hideNativeMap();turn.hidden=true;eta.hidden=true;recenter.hidden=true;routeChoices.hidden=true;panel.classList.remove('native-map-detail');init();panel.classList.add('is-detail');
  frame.hidden=true;back.hidden=false;status.textContent='در حال نمایش روی نقشهٔ گوگل…';
  if(action.kind==='venues'||action.kind==='places'&&action.places?.length&&action.places.every(p=>venueById(p.venueId))){
   const venues=(action.venues??action.places??[]).map(v=>{const record=venueById(v.id||v.venueId);return record?{...record,...action.context,date:v.date??action.context?.date,guests:v.guests??action.context?.guests,planId:v.planId??action.context?.planId}:null;}).filter(Boolean);
   layer?.clearLayers();canvas.hidden=false;googleCanvas.hidden=!googleView.ready;googleView.clear();title.querySelector('strong').textContent=label||'رزرو در همسفر';
   dailyItems.replaceChildren(...venues.map(v=>{const row=node('li'),a=node('a',v.name+' · جزئیات');a.href=venueURL(v.id,{...venueContext,...action.context,date:v.date});row.append(a);return row;}));daily.hidden=false;dailyTitle.textContent=number.format(venues.length)+' مکان نمونهٔ همسفر';daily.open=true;
   syncVenues(venues,{fit:true});status.textContent='مکان‌های فهرست داخلی همسفر · موقعیت نمونه؛ برای جزئیات روی نشانگر بزن.';resize();
   if(await googleView.init()){if(request!==dayRequest)return;googleCanvas.hidden=false;googleView.clear();syncVenues(venues,{fit:true});}
   return;
  }
  syncVenues([]);
  if(await googleView.init()){
   if(request!==dayRequest)return;googleCanvas.hidden=false;canvas.hidden=false;setFollowing(false);
   title.querySelector('strong').textContent=label||action.query||(action.from+' ← '+action.to);
   if(action.kind==='places'){
    googleView.clear();daily.hidden=false;daily.open=true;tripTools.open=true;display.open=false;
    dailyTitle.textContent='مکان‌های پیشنهادی '+(action.label||'این توقف');dailyItems.replaceChildren();
    const proposals=action.places??[],center=action.center??cityPoint(action.city||'');
    const outcomes=await Promise.allSettled(proposals.map(async p=>{
     if(p.point)return p;
     if(p.id)return (await mapsAPI('place',{id:p.id})).place;
     const value=await mapsAPI('places',{query:p.query,category:action.category||'sights',center});
     const match=matchItineraryPlace(p,value.places);if(!match?.point)throw Error('موقعیت دقیق «'+p.name+'» در گوگل پیدا نشد.');return match;
    }));
    if(request!==dayRequest)return;
    const resolved=outcomes.flatMap((r,index)=>r.status==='fulfilled'&&r.value?.point?[{...r.value,number:index+1}]:[]);
    googleView.showPlaces(resolved);
    outcomes.forEach((result,index)=>{
     const row=node('li'),proposal=proposals[index];
     if(result.status==='fulfilled'&&result.value?.point){const p=result.value,b=node('button',number.format(index+1)+' · '+p.name);b.type='button';b.addEventListener('click',()=>{setFollowing(false);googleView.map.moveCamera({center:{lat:p.point[0],lng:p.point[1]},zoom:16,heading:0,tilt:0});});row.append(b);}
     else {row.append(node('span',proposal.name+' · موقعیت تأیید نشد'));const a=node('a','بررسی در Google Maps');a.href='https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:proposal.query||proposal.name,...(proposal.id?{query_place_id:proposal.id}:{})});a.target='_blank';a.rel='noopener';row.append(a);}
     dailyItems.append(row);
    });
    status.textContent=resolved.length?number.format(resolved.length)+' مکان پیشنهادی روی نقشه'+(resolved.length<proposals.length?'؛ موقعیت بعضی پیشنهادها تأیید نشد.':' · Google Maps'):outcomes.find(r=>r.status==='rejected')?.reason?.message||'موقعیت دقیق پیشنهادها در دسترس نیست.';
    resize();return;
   }
   if(action.kind==='point'){googleView.showPlace({point:action.point,name:label||action.query||'نقطهٔ انتخاب‌شده'});status.textContent='مکان انتخاب‌شده · Google Maps';return;}
   if(action.kind==='place'){return show({kind:'places',places:[{name:action.query,query:action.query}],city:days[selectedDay]?.day.city,category:'sights'},label);}
   if(action.kind==='route'){
    const point=value=>{const parts=String(value).split(',').map(Number);return parts.length===2&&parts.every(Number.isFinite)&&Math.abs(parts[0])<=90&&Math.abs(parts[1])<=180?parts:cityPoint(value);};
    const from=point(action.from),to=point(action.to);
    if(!from){status.textContent='مبدأ این مسیر شناخته نشد؛ برای شروع از مکان فعلی «بزن بریم» را بزن.';return;}
    try{const result=await mapsAPI('route',{points:to?[from,to]:[from],...(!to?{destination:{query:action.to}}:{}),travelMode:action.mode==='walking'?'WALK':'DRIVE',traffic:false});if(request!==dayRequest)return;const route=result.routes[0];googleView.showRoute(route);routeAlternatives({...route,alternatives:result.routes});setGoogleLiveContext({encodedPolyline:route.encodedPolyline});status.textContent='Google Maps · '+number.format(route.km)+' کیلومتر · '+number.format(route.minutes)+' دقیقه'+(route.traffic?' · با وضعیت ترافیک':' · بدون ترافیک زنده');}catch(error){if(request===dayRequest)status.textContent=error.message;}
    return;
   }
  }
  if(request!==dayRequest)return;googleCanvas.hidden=true;
  if(action.kind==='places'){
   // Without the browser SDK, keep named choices usable without pretending to plot both.
   daily.hidden=false;daily.open=true;tripTools.open=true;display.open=false;dailyTitle.textContent='مکان‌های پیشنهادی';dailyItems.replaceChildren();
   title.querySelector('strong').textContent=label||'مکان‌های پیشنهادی';
   for(const proposal of action.places??[]){const row=node('li'),b=node('button',proposal.name);b.type='button';b.addEventListener('click',()=>{frame.src=mapEmbedURL({kind:'place',query:proposal.query||proposal.name});frame.hidden=false;canvas.hidden=true;});row.append(b);dailyItems.append(row);}
   const first=action.places?.[0];if(first){frame.src=mapEmbedURL({kind:'place',query:first.point?.join(',')||first.query||first.name});frame.hidden=false;canvas.hidden=true;}
   status.textContent='نمایش هم‌زمان پیشنهادها به اتصال نقشهٔ گوگل نیاز دارد؛ فعلاً نام هر مکان را برای نمایش جداگانه انتخاب کن.';resize();return;
  }
  if(action.kind==='point'&&map) {
   frame.hidden=true;canvas.hidden=false;back.hidden=false;
   layer.clearLayers();window.L.circleMarker(action.point,{radius:9,color:'#ff6856',weight:4,fillColor:'#fff',fillOpacity:1}).addTo(layer).bindPopup(node('strong',label||action.query)).openPopup();map.setView(action.point,15);resize();
  }else {
   if(nativeMaps){nativeURL=mapEmbedURL(action);frame.removeAttribute('src');panel.classList.add('native-map-detail');frame.hidden=false;requestAnimationFrame(syncNativeMap);}
   else frame.src=mapEmbedURL(action);
   frame.hidden=false;canvas.hidden=true;back.hidden=false;
  }
  const name=action.kind==='route'?action.from+' ← '+action.to:action.query;
  title.querySelector('strong').textContent=label&&label!=='نقشه'?label:name;
  status.textContent=name;
 }
 window.addEventListener('pagehide',hideNativeMap);
 overview.addEventListener('click',()=>{init();if(liveRoute.active){setFollowing(false);fitRoad();}else showOverview();});back.addEventListener('click',()=>selectedDay>=0?selectDay(selectedDay):showOverview());close.addEventListener('click',onClose);
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(()=>{resize();syncRadioDock();});observer.observe(panel);observer.observe(toolbar);observer.observe(dock);}
 window.visualViewport?.addEventListener('resize',syncRadioDock);
 window.addEventListener('resize',resize);
 return {panel,init,resize,setPlan,selectDay,show,startGuidance,stopGuidance,clearPosition,updatePosition,showLiveStep,setLiveStep};
}
