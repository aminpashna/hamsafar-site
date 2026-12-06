import {assignMappedOvernights,fetchPlannerStayRoster,mappedStayChoices,mappedStayURL,prioritizeMappedStay} from './planner-stays.mjs';
import {openItineraryEditor,editDayButton} from './itinerary-editor.mjs';
import {setSubscriberBudget} from './membership.mjs';
import {creditURL} from './travel-credit-core.mjs';
import {isRadioTravel,radioStageKey} from './radio-core.mjs';
import {androidDevice} from './android-runtime.mjs';
import {radioRouteKey} from './radio-preferences.mjs';
import {normalizeTravelEntry,sharedTripEntry} from './trip-entries.mjs';
import {openGooglePlaces} from './google-places.mjs';
import {addGoogleStop,replaceGoogleStop,googlePlaceLink} from './google-maps-client.mjs';
import {alternativePlaceOptions,itineraryPlaces,itineraryPlaceContext} from './itinerary-places.mjs';
import {venueById,venueURL,selectHamsafarVenues,withVenue} from './venue-catalog.mjs';
import {reserveItineraryDemo} from './venue-reservations.mjs';
import {venueDemoSnapshot} from './venue-demo.mjs';
import {openVenueAlternatives,venueMoney} from './venue-ui.mjs';
import {mountVenueFallback,fallbackSuggestions} from './venue-fallback.mjs';
import {mountDayNarrations,setNarrationPlan} from './city-narration.mjs';
import {executionLabel,mountExecutionReport,testedRouteAPI} from './tested-routes.mjs';
import {locationKey} from './map-data.mjs';
import {readPlannerSessions,savePlannerSession,selectPlannerSession,canResume,plannerListURL,linkPlannerGroup,canResumeSharedTrip} from './planner-sessions.mjs';
import {tripRequest,suggestTrips} from './trip-request.mjs';
import {setupTripChat} from './plan-chat.mjs';
import {legLink,transportFor,transportNames} from './transport.mjs';
import {offlineHTML,downloadOffline} from './offline-trip.mjs';
import {readTaste,readFeedback,saveFeedback,setupTaste} from './taste-profile.mjs';
import {setGroupPlan,publishPlanner} from './group-plan.mjs';
import {setTripBooking} from './trip-booking.mjs';
import {packages,services,packageSchedule} from './ready-trips.mjs';
import {setGuidePlan} from './local-guide.mjs';
import {setActivePlan,startTravelDay} from './active-trip.mjs';
import {chooseRoadStops,repeatsOutbound} from './route-stops.mjs';
import {cityGuide,clockLabel,musicLink,schedule} from './travel-guide.mjs';
import {setTripAssistantPlan} from './trip-assistant.mjs';
import {normalize,parsePrompt} from './planner.mjs';
import {buildTrip} from './roadtrip-data.mjs';
import {startAILoading} from './ai-loading.mjs';

const get = id => document.getElementById(id);
const form = get('road-form');
setupTripChat(form);
const number = new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2});
const dates = new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeZone:'UTC'});
let exportText = '', downloadURL;
let offlineDays = [];
let feedbackDestination = '';
let currentTrip = null, plannerId=null, livePlanner=null, receivedPlanner=null,googleSnapshot=null,googleTripActive=false;
document.addEventListener('hamsafar-guidance-start',()=>{googleTripActive=true;});
document.addEventListener('hamsafar-guidance-stop',()=>{googleTripActive=false;});
const viewToken=new URLSearchParams(location.search).get('viewPlan');
document.body.classList.toggle('planner-view-only',viewToken!==null);
const savedKey = 'hamsafar-last-trip';
const budgetLabels = ['رفت‌وآمد','اقامت','خوراک','گردش'];
const field = name => form.elements.namedItem(name);
const stops = text => text.split(/[,،\n]/u).map(value=>value.trim()).filter(Boolean);
const dateText = date => dates.format(new Date(date+'T00:00:00Z'));

function node(tag,text) {
 const element = document.createElement(tag);
 element.textContent = text;
 return element;
}

function link(label,base,values) {
 const element = node('a',label);
 element.href = 'https://www.google.com/maps/'+base+'/?'+new URLSearchParams({api:'1',...values});
 element.target = '_blank';
 element.rel = 'noopener';
 return element;
}

function absoluteLink(label,url) {
 const element = node('a',label);
 element.href = url;
 element.target = '_blank';
 element.rel = 'noopener';
 return element;
}

function showSchedule(entries,day,dayIndex) {
 const table = node('div','');
 table.className = 'schedule';
 for (const [index,entry] of entries.entries()) {
  const row = node('div','');
  row.className = 'schedule-row';
  row.dataset.itineraryStep=index;
  row.dataset.stepKind=entry.kind;
  const description = node('span', entry.title);
  if(entry.manualNote&&!entry.title.includes(entry.manualNote)){const note=node('small',entry.manualNote);note.className='schedule-manual-note';description.append(note);}
  description.className = 'schedule-description';
  for(const [key,label] of [['originNotes','مبدأ'],['destinationNotes','مقصد']])if(entry[key]){const note=node('small',label+' · '+entry[key]);note.className='schedule-manual-note';description.append(note);}
  const actions = node('span','');
  actions.className = 'schedule-actions';
  if(!viewToken){const edit=editDayButton(dayIndex,()=>editItinerary(dayIndex,index));edit.setAttribute('aria-label','ویرایش بخش '+number.format(index+1)+' روز '+number.format(dayIndex+1));edit.title='ویرایش این بخش';edit.classList.add('schedule-edit-action');actions.append(edit);}
  const registered=venueById(entry.venueId);
  const venueContext={date:day.date,guests:googleSnapshot?.input?.travelers||googleSnapshot?.data?.travelers||2,planId:plannerId,dayIndex,stepIndex:index};
  if(registered){const card=node('a','');card.href=venueURL(registered.id,venueContext);card.className='schedule-venue-card';const image=node('img','');image.src=registered.photos[0];image.alt='تصویر نمایشی '+registered.name;image.loading='lazy';const info=node('span','');info.append(node('strong',registered.name),node('small',venueMoney(registered.price)+' · '+registered.unit),node('small','انتخاب همسفر · جزئیات و رزرو آزمایشی'));card.append(image,info);description.append(card);}
  const mapped=mappedStayChoices(entry);
  if(mapped.length){
   const box=node('div','');box.className='planner-mapped-stays';
   box.append(node('small','اولویت از نقشهٔ همسفر · قیمت، ظرفیت و رزرو را جداگانه بررسی کن.'));
   for(const [position,choice] of mapped.entries()){
    const item=node('a',(position?'گزینهٔ دیگر: ':'پروفایل: ')+choice.name+(choice.approximate?' (پین تقریبی)':''));
    item.href=mappedStayURL(choice.stayGuideId);box.append(item);
   }
   description.append(box);
  }
  if(entry.venueFallback)mountVenueFallback(description,entry,day,{onChoose:!viewToken?reference=>replaceSelectedGoogleStop(reference,dayIndex,index):null});
  if(!entry.leg&&(entry.googlePlaceId||entry.map||entry.choices?.length||entry.point)){
   const map=node('button','نقشه');map.type='button';map.setAttribute('aria-label','نمایش مکان‌های پیشنهادی '+entry.title+' روی نقشه');
   map.addEventListener('click',async()=>{
    let places=itineraryPlaces(entry,day);
    if(entry.venueFallback&&!entry.googlePlaceId&&!entry.choices?.length){
     map.disabled=true;
     try{places=await fallbackSuggestions(entry,day);if(!map.isConnected)return;if(!places.length)throw Error('مکان پیدا نشد.');}
     catch{if(map.isConnected)openGooglePlaces({...alternativePlaceOptions(entry,day),onChoose:!viewToken?reference=>replaceSelectedGoogleStop(reference,dayIndex,index):null});return;}
     finally{map.disabled=false;}
    }
    document.dispatchEvent(new CustomEvent('hamsafar-itinerary-places-show',{detail:{places,context:venueContext,...itineraryPlaceContext(entry,day),title:entry.title}}));
   });actions.append(map);
  }else if(entry.map&&entry.transport&&entry.transport!=='road')actions.append(link('نقشه','search',{query:entry.map}));
  if (entry.leg) {
   const route = legLink(entry);
   actions.append(absoluteLink(route.label,route.url));
  }
  const duration = entry.length !== null ? number.format(entry.length)+' دقیقه'+(entry.breakMinutes ? ' با '+number.format(entry.breakMinutes)+' دقیقه استراحت' : '') :
   entry.leg ? (entry.transport && entry.transport !== 'road' ? 'طبق بلیت' : 'زمان روی نقشه') : '';
  const length = node('small',duration);
  length.className = 'hint';
  row.append(node('time',entry.minute === null && entry.transport ? 'طبق بلیت' : clockLabel(entry.minute)),description,length);
  if(registered){const verify=node('button','گزینه‌های دیگر همسفر');verify.type='button';verify.addEventListener('click',()=>openVenueAlternatives({city:registered.city,kind:registered.kind,guests:venueContext.guests,selectedId:registered.id,context:venueContext,onChoose:!viewToken?id=>replaceSelectedVenue(id,dayIndex,index):null}));actions.append(verify);}
  else if(!entry.leg&&(entry.googlePlaceId||entry.map||entry.choices?.length||entry.kind==='visit')){const verify=node('button',entry.venueFallback?'پیشنهادهای گوگل':'بررسی مکان‌های دیگر');verify.type='button';verify.addEventListener('click',()=>openGooglePlaces({...alternativePlaceOptions(entry,day),live:googleTripActive,onChoose:!viewToken?reference=>replaceSelectedGoogleStop(reference,dayIndex,index):null}));actions.append(verify);}
  if(actions.childElementCount)description.append(actions);
  if(isRadioTravel(entry)){
   const radio=node('button','');radio.type='button';radio.className='radio-stage-button';radio.dataset.radioStage=radioStageKey(day.date,dayIndex,index);radio.dataset.radioTitle=entry.title;radio.dataset.radioMemory=radioRouteKey(viewToken??plannerId,day.date,entries,index);
   radio.setAttribute('aria-label','انتخاب رادیو همراه برای '+entry.title);
   radio.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="3"/><path d="m5 8 13-5M6 12h6"/><circle cx="16" cy="15" r="2.5"/></svg>';
   const radioLabel=node('span','انتخاب رادیو همراه');radioLabel.className='radio-stage-label';radio.append(radioLabel);actions.append(radio);if(!actions.isConnected)description.append(actions);
  }
  table.append(row);
 }
 return table;
}

function autoStopSummary(selection) {
 const {status,outbound,inbound,capacity,requested,routeStops,different} = selection;
 if (status === 'missing') return 'مبدأ، مقصد و تاریخ سفر را وارد کن تا توقف‌ها پیشنهاد شوند.';
 if(['unsupported','short','no-alternative'].includes(status))return 'با زدن «برنامهٔ سفر را بساز»، پیشنهاد توقف‌ها از هوش مصنوعی درخواست می‌شود.';
 if (!outbound.length && !inbound.length) return routeStops && !capacity ?
  'در این مسیر شهر میانی پیشنهادی پیدا نشد.' :
  'در مسیر پیشنهادی شهر میانی ثبت نشده است.';
 const lines = ['رفت: '+(outbound.join('، ')||'مستقیم')];
 if (inbound.length) lines.push((different ? 'برگشت از مسیر متفاوت: ' : 'برگشت از مسیر رفت: ')+inbound.join('، '));
 if (outbound.length < requested) lines.push(capacity < requested ?
  'تعداد توقف‌ها با توجه به مدت سفر کمتر شد.' : 'در این مسیر شهر میانی بیشتری ثبت نشده است.');
 return lines.join(' · ');
}

let testedRoutes=[],testedQuery='',testedLookup,restoredRoute='';
function updateTestedRoutes(auto){
 const params=new URLSearchParams();
 for(const name of ['origin','destination','tripType','returnMode'])params.set(name,field(name).value.trim());
 const key=auto&&!window.HamsafarAndroid&&params.get('origin')&&params.get('destination')&&
  locationKey(params.get('origin'))!==locationKey(params.get('destination'))?params.toString():'';
 if(key===testedQuery)return;
 testedQuery=key;
 testedRoutes=[];
 testedLookup?.abort();
 if(!key)return;
 const lookup=new AbortController();
 testedLookup=lookup;
 void testedRouteAPI('?'+key,undefined,AbortSignal.any([lookup.signal,AbortSignal.timeout(5000)])).then(({routes})=>{
  if(lookup.signal.aborted)return;
  testedRoutes=routes;
  syncStops();
 }).catch(()=>{if(!lookup.signal.aborted)testedQuery='';});
}

function syncStops() {
 const road = field('transport').value === 'road';
 const mixed = field('transport').value === 'mixed';
 const auto = road && field('stopMode').value === 'auto';
 const returning = field('tripType').value === 'round';
 get('road-stops-field').hidden = !road;
 get('road-hours-field').hidden = !road;
 field('hours').disabled = !road;
 get('road-vehicle-field').hidden = !road;
 get('transport-out-field').hidden = !mixed;
 get('transport-back-field').hidden = !mixed;
 get('transport-back-label').textContent = returning ? 'وسیلهٔ برگشت' : 'وسیلهٔ ادامهٔ مسیر';
 get('transport-via-field').hidden = !mixed || returning;
 get('outbound-field').hidden = auto;
 const different = returning && field('returnMode').value === 'different';
 get('return-route-field').hidden = !returning;
 get('return-field').hidden = auto || !different;
 field('inbound').required = road && different && !auto;
 get('stop-count-field').hidden = !auto;
 get('manual-stops-hint').hidden = auto;
 const preview = get('auto-stops-preview');
 preview.hidden = !auto;
 updateTestedRoutes(auto);
 const picker=field('autoRoute');
 const selected=restoredRoute||picker.value;
 const selection=auto?chooseRoadStops(Object.fromEntries(new FormData(form))):null;
 const options=selection?.options??[];
 const planned=options.map((option,index)=>{
  const label='رفت: '+(option.outbound.join('، ')||'مستقیم')+
   (option.inbound.length?' | برگشت: '+option.inbound.join('، '):'');
  return new Option(label,String(index));
 });
 if(!planned.length)planned.push(new Option('پیشنهاد خودکار','0'));
 const learned=testedRoutes.map(route=>new Option(executionLabel(route),route.id));
 get('auto-route-field').hidden=!auto||(!learned.length&&options.length<2);
 picker.replaceChildren(...planned,...learned);
 picker.value=[...picker.options].some(option=>option.value===selected)?selected:'0';
 const tested=testedRoutes.find(route=>route.id===picker.value);
 if(tested)restoredRoute='';
 if(auto){
  if(tested){
   preview.textContent=executionLabel(tested)+' · '+Object.entries({outbound:'رفت',inbound:'برگشت'})
    .filter(([direction])=>tested[direction].length)
    .map(([direction,title])=>'میانگین مجموع زمان ثبت‌شدهٔ '+title+' '+number.format(tested[direction].reduce((sum,leg)=>sum+leg.minutes,0))+' دقیقه').join(' · ');
   return;
  }
  preview.textContent=autoStopSummary(selection);
  if(selection.status==='ready'){
   const route=selection.via.join('، ');
   preview.append(document.createElement('br'),'شهرهای محور رفت: '+route);
   if(selection.returnVia)preview.append(document.createElement('br'),'شهرهای محور برگشت: '+selection.returnVia.join('، '));
  }
 }
}
for (const name of ['transport','tripType','returnMode','stopMode','stopCount','autoRoute','origin','destination','start','end','destinationDays']) {
 field(name).addEventListener('input',()=>{restoredRoute='';syncStops();});
}
syncStops();

get('sample').addEventListener('click',() => {
 if(plannerId){stopPlanning(true);return;}
 const today = new Date();
 const start = today.toISOString().slice(0,10);
 const end = new Date(today.valueOf()+8*86400000).toISOString().slice(0,10);
 for (const [name,value] of Object.entries({
  transport:'road',readyPackage:'',readyServices:'',origin:'تهران',destination:'شیراز',outbound:'کاشان، یزد',inbound:'یاسوج، اصفهان',stopMode:'manual',returnMode:'different',
  start,end,destinationDays:4,tripType:'round',travelers:4,party:'خانواده با کودک',budget:40,hours:5
 })) field(name).value = value;
 syncStops();
 form.requestSubmit();
});

function suggest(data, profile = {}) {
 const request=tripRequest(data,{...readTaste(),...profile});
 const {status,items:results}=suggestTrips(request,readFeedback());
 const {budget}=request;
 get('suggest-status').textContent={
  ready:'پیشنهادهای هماهنگ با مدت سفر، همراهان، سقف رانندگی و بودجهٔ تو. مقصد دلخواهت را انتخاب کن.',
  coverage:'پیشنهاد مقصد فعلاً برای سفر جاده‌ای از تهران در دسترس است. با وارد کردن مقصد می‌توانی برای شهرهای دیگر هم برنامه بسازی.',
  duration:'پیشنهاد مقصد فعلاً برای سفر یک یا دو روزه است. برای سفر طولانی‌تر، مقصد دلخواهت را وارد کن.',
  budget:'در محدودهٔ انتخاب‌ها گزینه‌ای با این بودجه پیدا نشد. بودجه یا مدت سفر را تغییر بده.',
  driving:'گزینه‌ای با سقف رانندگی و شرایط همراهان پیدا نشد. سقف رانندگی یا تاریخ سفر را بررسی کن.'
 }[status];
 get('suggest-cards').replaceChildren(...results.map(place => {
  const card = node('article','');
  const choose = node('button','انتخاب '+place.name);
  choose.type = 'button';
  choose.addEventListener('click',() => {
   field('destination').value = place.name;
   syncStops();
   if (!field('budget').value && budget) field('budget').value = budget;
   field('start').focus();
   field('start').scrollIntoView({block:'center'});
  });
  card.append(node('h3',place.name),node('p',place.first),
   node('p','حدود '+number.format(place.drive)+' دقیقه رانندگی · '+number.format(place.cost)+' میلیون تومان برآورد برای گروه'),
   ...(place.reasons.length?[node('p',place.reasons.join(' · '))]:[]),choose);
  return card;
 }));
 get('road-suggestions').hidden = false;
 get('road-suggestions').scrollIntoView({block:'start'});
}

try {
 const profile = JSON.parse(sessionStorage.getItem('hamsafar-trip-profile'));
 if (profile) {
  sessionStorage.removeItem('hamsafar-trip-profile');
  if (profile.budget) field('budget').value = profile.budget;
  suggest(Object.fromEntries(new FormData(form)),profile);
 }
} catch {}

const dayTools=get('day-tools-content');
const dayToolsPanels=[get('go-section')];
let dayToolSlots=[];

function mountDayTools(index){
 const slot=dayToolSlots[index];
 if(!slot||!slot.open)return;
 for(const other of dayToolSlots) if(other!==slot)other.open=false;
 if(dayTools.parentElement===slot)return;
 slot.append(dayTools);
 for(const panel of dayToolsPanels)panel.open=false;
 const guideDay=get('guide-day');
 if(guideDay.value!==String(index)){
  guideDay.value=String(index);
  guideDay.dispatchEvent(new Event('change'));
 }
}

document.addEventListener('hamsafar-guidance-start',event=>{
 const index=event.detail.dayIndex;
 if(!Number.isInteger(index)||!dayToolSlots[index])return;
 dayToolSlots[index].open=true;
 mountDayTools(index);
 get('go-section').open=true;
});
get('go-active').querySelector('a[href="#local-guide"]').addEventListener('click',()=>{
 document.dispatchEvent(new CustomEvent('hamsafar-trip-section',{detail:'travel-services'}));
 get('local-guide').open=true;
});

function showRoadIssue(message,fieldName){
 const status=get('road-status');
 status.textContent=message;
 const control=['end','hours','notes','returnMode','origin','destination','budget'].includes(fieldName)?field(fieldName):null;
 if(!control||control.disabled)return;
 const button=node('button',({
  origin:'ویرایش مبدأ',destination:'ویرایش مقصد',budget:'ویرایش بودجه',end:'ویرایش تاریخ پایان',hours:'بررسی سقف رانندگی',notes:'ویرایش توضیحات سفر',returnMode:'ویرایش مسیر برگشت'
 })[fieldName]);
 button.type='button';
 button.onclick=()=>{
  for(let parent=control.parentElement;parent&&parent!==form;parent=parent.parentElement){
   if(parent.tagName==='DETAILS')parent.open=true;
  }
  control.scrollIntoView({block:'center'});
  control.focus({preventScroll:true});
 };
 status.append(document.createTextNode(' '),button);
}

let loadingRoadAI=false;
form.addEventListener('submit',async event => {
 event.preventDefault();
 if(loadingRoadAI)return;
 const input = Object.fromEntries(new FormData(form));
 const request=tripRequest(input,readTaste());
 const data={...input,...request.route,party:request.group.party,travelers:request.group.travelers,
  food:request.preferences.food,pace:request.preferences.pace,lodging:request.preferences.lodging};
 data.origin = data.origin.trim();
 data.destination = data.destination.trim();
 const road = data.transport === 'road';
 const auto = road && data.stopMode === 'auto';
 data.outbound = !road || auto ? [] : request.route.outbound;
 data.inbound = !road || auto || data.tripType !== 'round' || data.returnMode !== 'different' ? [] : request.route.inbound;
 get('road-suggestions').hidden = true;
 get('road-status').textContent = '';
 if(!data.destination&&data.origin){
  suggest(input);
  return;
 }
 if (!form.reportValidity()) return;
 const parsedBudget = parsePrompt(data.prompt+' '+data.notes).options.budget;
 const rawBudget=request.budget!==null?String(request.budget):normalize(data.budget).trim()||parsedBudget||'';
 const budget = Number(rawBudget);
 if (!data.origin || !data.destination || normalize(data.origin) === normalize(data.destination)) {
  showRoadIssue('مبدأ و مقصد باید دو شهر متفاوت باشند.',data.origin?'destination':'origin');
  return;
 }
 let transport;
 try { transport = transportFor(data); }
 catch (error) { get('road-status').textContent = error.message; return; }
 const prepared = road && Object.hasOwn(packages,data.readyPackage) && data.origin === 'تهران' &&
  data.destination === 'کاشان' && data.tripType === 'round' && !auto && !data.outbound.length && !data.inbound.length &&
  Date.parse(data.end)-Date.parse(data.start) === 86400000 ? data.readyPackage : '';
 if (!(prepared && !rawBudget) && (!/^\d+(?:\.\d{1,2})?$/u.test(rawBudget) || budget <= 0 || budget > 1000000)) {
  showRoadIssue('بودجه را به میلیون تومان وارد کن، مثلاً ۳۰ یا ۳۰٫۵.','budget');
  return;
 }
 let selectedStops = '';
 let destinationIdeas=[];
 const tested=auto?testedRoutes.find(route=>route.id===data.autoRoute):null;
 const selection=auto&&!tested?chooseRoadStops(data):null;
 if(tested){
  const interior=legs=>legs.slice(0,-1).map(leg=>leg.to);
  data.outbound=interior(tested.outbound);
  data.inbound=interior(tested.inbound);
  selectedStops=executionLabel(tested);
 }else if(selection?.status==='ready'){
  data.outbound=selection.outbound;
  data.inbound=selection.inbound;
  selectedStops=autoStopSummary(selection);
 }else if(selection?.status==='missing'&&window.HamsafarAndroid){
  get('road-status').textContent=autoStopSummary(selection);
  return;
 }
 if(road&&!auto&&data.tripType==='round'){
  if(data.returnMode==='different'&&(!data.inbound.length||repeatsOutbound(data.outbound,data.inbound))){
   showRoadIssue('«مسیر برگشت متفاوت» انتخاب شده، اما توقف‌های برگشت خالی‌اند یا همان توقف‌های رفت را تکرار می‌کنند. توقف‌های برگشت را تغییر بده یا «همان مسیر رفت» را انتخاب کن.','returnMode');
   return;
  }
  selectedStops=data.returnMode==='different'?'برگشت از مسیر متفاوت: '+data.inbound.join('، '):'برگشت از همان مسیر رفت';
 }
 if(road&&!prepared){
  const days=(Date.parse(data.end)-Date.parse(data.start))/86400000+1;
  const stay=Number(data.destinationDays);
  const minimum=stay+Number(data.tripType==='round'&&!(days===1&&stay===1));
  if(Number.isInteger(days)&&days>=1&&days<=30&&days<minimum){
   showRoadIssue('بازه سفر '+number.format(days)+' روز است. برای '+number.format(stay)+' روز در مقصد'+(data.tripType==='round'?' و برگشت':'')+'، دست‌کم '+number.format(minimum)+' روز لازم است. تاریخ پایان را حداقل '+number.format(minimum-days)+' روز جلو ببر یا روزهای مقصد را تغییر بده.','end');
   return;
  }
 }
 if(road&&!prepared&&!window.HamsafarAndroid){
  loadingRoadAI=true;
  const submit=form.querySelector('[type=submit]');
  submit.disabled=true;
  const stopLoading=startAILoading(get('road-status'),{title:'هوش مصنوعی در حال تهیهٔ برنامهٔ سفر توست…',messages:['در حال بررسی مسیر رفت و برگشت، زمان سفر و ترجیحات تو…','تطبیق شهرهای بین‌راه، روزهای مقصد و سقف رانندگی ممکن است کمی زمان ببرد.','برنامه هنوز در حال تهیه است؛ لطفاً تا دریافت نتیجه صبر کن.']});
  try{
   const preferences={};
   for(const key of ['start','end','departure','destinationDays','hours','travelers','party','vehicle','food','lodging','pace','notes','priorityNotes','prompt']){
    preferences[key]=String(data[key]??'');
   }
   preferences.budget=String(budget);
   const response=await fetch('/api/road-suggestions',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({origin:data.origin,destination:data.destination,count:data.stopCount==='3+'?4:Number(data.stopCount)||2,
     round:data.tripType==='round',different:data.returnMode==='different',preferences,automatic:auto,autoRoute:data.autoRoute,testedRouteId:tested?.id,
     ...(!auto||selection?.status==='ready'?{manualStops:{outbound:data.outbound,inbound:data.inbound}}:{})}),
    signal:AbortSignal.timeout(110000)
   });
   const result=await response.json();
   if(!response.ok)throw Object.assign(Error(result.error),{field:result.field});
   if(JSON.stringify(Object.fromEntries(new FormData(form)))!==JSON.stringify(input)){
    get('road-status').textContent='مشخصات تغییر کرد. دوباره «برنامهٔ سفر را بساز» را بزن.';
    return;
   }
   if(result.source==='internal'||auto&&selection?.status!=='ready'){
    data.outbound=result.outbound;
    data.inbound=result.inbound;
    selectedStops=[result.source==='internal'?(result.executions?'آزموده‌شده · '+number.format(result.executions)+' اجرا':'پیشنهاد شبکهٔ همسفر'):'پیشنهاد هوش مصنوعی','رفت: '+(result.outbound.join('، ')||'مستقیم'),
     ...(result.inbound.length?['برگشت: '+result.inbound.join('، ')]:[])].join(' · ');
   }
   destinationIdeas=result.destinationIdeas??[];
   data.routeDays=result.daily;
   data.overnight=result.overnight;
   data.routeStages=result.stages??[];
   selectedStops=[selectedStops,result.note].filter(Boolean).join(' · ');
  }catch(error){
   showRoadIssue(error.name==='TimeoutError'?'پاسخ برنامه‌ریز طول کشید. کمی بعد دوباره تلاش کن.':error instanceof TypeError?'اتصال به برنامه‌ریز برقرار نشد. اتصال اینترنت را بررسی کن و دوباره تلاش کن.':error.message,error.field);
   return;
  }finally{stopLoading();loadingRoadAI=false;submit.disabled=false;}
 }else if(auto&&!tested&&selection?.status!=='ready'){
  get('road-status').textContent='برای پیشنهاد خودکار این مسیر نسخهٔ آنلاین را باز کن یا توقف‌ها را دستی وارد کن.';
  return;
 }
 let plan;
 try {
  plan = buildTrip(prepared ? {...data,destinationDays:1} : {...data,readyPackage:''});
  if(prepared && Number(data.destinationDays)!==2) throw new Error('این برنامهٔ آماده شامل دو روز در کاشان است. برای مدت دیگر، برنامهٔ تازه بساز.');
  if (!road) {
   plan[0].transport = transport.out;
   plan[0].returnTransport = transport.back;
   plan[0].via = transport.via;
   if (transport.via) plan[0].nextTransport = transport.back;
   if (plan.length>1 && data.tripType==='round') plan.at(-1).transport = transport.back;
  }
  let destinationDay=0;
  for(const day of plan){
   if(day.city!==data.destination||day.reserve)continue;
   const sight=destinationIdeas[destinationDay++];
   if(sight)day.sight=sight;
  }
  if (prepared) plan[1] = {...plan[1],from:'کاشان',city:'کاشان',returnTo:'تهران',finishing:false};
 } catch (error) {
  showRoadIssue(error.message,error.field);
  return;
 }
 const mappedRoster=!prepared&&plan.some(day=>day.night&&!day.reserve&&!day.finishing)?fetchPlannerStayRoster():Promise.resolve([]);
 if(!prepared&&!window.HamsafarAndroid){
  const byCity=new Map();
  for(const day of plan){
   if(day.reserve||day.finishing)continue;
   const city=byCity.get(day.city)??{city:day.city,night:false,visit:false};
   city.night ||= !!day.night;
   city.visit ||= !day.transitOnly;
   byCity.set(day.city,city);
  }
  for(const day of plan){
   for(const leg of [...(day.legs??[]),...(day.returnLegs??[])].filter((leg,index,legs)=>index<legs.length-1)){
    if(!byCity.has(leg.to))byCity.set(leg.to,{city:leg.to,night:false,visit:false});
   }
  }
  const cities=[...byCity.values()].sort((a,b)=>Number(b.city===data.destination)-Number(a.city===data.destination)).slice(0,12);
  if(cities.length){
   loadingRoadAI=true;
   const submit=form.querySelector('[type=submit]');
   submit.disabled=true;
   const stopLoading=startAILoading(get('road-status'),{title:'در حال تکمیل جزئیات برنامهٔ سفر…',messages:['در حال یافتن اقامتگاه، رستوران و دیدنی‌های مسیر…','پیشنهاد مکان‌ها با شهرها و ترجیحات سفر تطبیق داده می‌شود.']});
   try{
    const preferences=Object.fromEntries(['start','end','food','lodging','party','travelers'].map(key=>[key,String(data[key]??'')]));
    preferences.budget=String(budget);
    preferences.notes=[data.priorityNotes,data.notes,data.prompt].filter(Boolean).join('، ').slice(0,500);
    const response=await fetch('/api/trip-places',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({cities,preferences}),signal:AbortSignal.timeout(12000)});
    if(response.ok){
     const {places}=await response.json();
     const indexed=Object.fromEntries(places.map(item=>[item.city,item]));
     for(const day of plan){
      day.places=indexed[day.city];
      const stops=new Set([...(day.legs??[]),...(day.returnLegs??[])].map(leg=>leg.to));
      day.enRoutePlaces=Object.fromEntries([...stops].filter(city=>Object.hasOwn(indexed,city)).map(city=>[city,indexed[city]]));
     }
    }
   }catch{}finally{
    stopLoading();loadingRoadAI=false;
    submit.disabled=false;
   }
   if(JSON.stringify(Object.fromEntries(new FormData(form)))!==JSON.stringify(input)){
    get('road-status').textContent='مشخصات تغییر کرد. دوباره «برنامهٔ سفر را بساز» را بزن.';
    return;
   }
  }
 }
 if(!prepared){
  const roster=await mappedRoster;
  if(JSON.stringify(Object.fromEntries(new FormData(form)))!==JSON.stringify(input)){
   get('road-status').textContent='مشخصات تغییر کرد. دوباره «برنامهٔ سفر را بساز» را بزن.';return;
  }
  assignMappedOvernights(plan,roster,data.lodging);
 }
 const previous=readPlannerSessions().plans.find(item=>item.id===plannerId);
 const snapshot={id:plannerId??crypto.randomUUID(),groupId:previous?.groupId,copyScope:previous?.copyScope,input,request,data,plan,transport,prepared,selectedStops,budget,road};
 renderPlan(snapshot,true);
});

function renderPlan(snapshot,save){
 googleSnapshot=snapshot;
 const {input,request,data,plan,transport,prepared,selectedStops,budget,road}=snapshot;
 mountExecutionReport(get('tested-route-report'),snapshot);
 plannerId=snapshot.id;
 get('planner-session-status').hidden=true;
 offlineDays=[];
 get('offline-status').textContent='';
 get('taste-trip-status').textContent='';
 get('road-status').textContent = '';
 currentTrip = input;
 get('save-status').textContent = '';
 get('planner-download-panel').hidden=true;
 if(downloadURL){URL.revokeObjectURL(downloadURL);downloadURL=undefined;}
 get('selected-stops').hidden = !selectedStops;
 get('selected-stops').textContent = selectedStops;
 const logistics=get('road-stage-details');
 logistics.replaceChildren();
 logistics.hidden=!data.routeStages?.length;
 if(!logistics.hidden){
  const labels={meal:'غذا',rest:'استراحت',border:'گذرگاه مرزی',vehicle_ferry:'کشتی خودروبر',passenger_ferry:'کشتی مسافری'};
  logistics.append(node('h3','توقف‌ها و عبورهای مسیر'));
  for(const [direction,title] of [['outbound','رفت'],['inbound','برگشت']]){
   const stages=data.routeStages.filter(item=>item.direction===direction);
   if(!stages.length)continue;
   const list=node('ul');
   for(const item of stages){
    const row=node('li',labels[item.type]+' · ');
    row.append(link(item.name,'search',{query:item.name}),document.createTextNode(
     (item.minutes?' · حدود '+number.format(item.minutes)+' دقیقه':' · زمان نیازمند بررسی')+(item.note?' · '+item.note:'')
    ));
    list.append(row);
   }
   logistics.append(node('h4',title),list);
  }
 }
 get('day-nav').replaceChildren(...plan.map((day,index)=>{
  const anchor = node('a',number.format(index+1)+' · '+day.city);
  anchor.href = '#trip-day-'+(index+1);
  return anchor;
 }));
 const title = snapshot.sharedEntries || snapshot.itineraryEdited ? snapshot.title : prepared ? packages[prepared].title : 'برنامهٔ ' + data.origin + ' تا ' + data.destination;
 googleSnapshot={...snapshot,title};
 const summary = [number.format(plan.length)+' روز',number.format(data.travelers)+' مسافر',
  data.party,road ? data.vehicle : data.transport === 'mixed' ?
   (data.tripType === 'round' ? 'رفت با '+transportNames[transport.out]+'، برگشت با '+transportNames[transport.back] :
    transportNames[transport.out]+' تا '+transport.via+'، ادامه با '+transportNames[transport.back]) : transportNames[data.transport],budget ? number.format(budget)+' میلیون تومان بودجه' : 'بودجه وارد نشده'].join(' · ');
 get('road-title').textContent = title;
 get('edit-partner-trip').hidden=!snapshot.partnerOuting||!!viewToken;
 const manualEdit=get('edit-manual-trip');
 manualEdit.hidden=true;
 get('edit-itinerary').hidden=!!viewToken;
 if(!manualEdit.hidden)manualEdit.href=(snapshot.manualDraft?.builder?'./suggestions.html?':'./manual-trip.html?')+new URLSearchParams({edit:snapshot.id});
 get('road-summary').textContent = summary;
 const notes = [data.priorityNotes?.trim()&&'خواسته‌های اولویت‌دار: '+data.priorityNotes.trim(),data.notes?.trim()].filter(Boolean).join('\n');
 get('trip-notes').hidden = !notes;
 get('trip-notes-text').textContent = notes;
 get('budget-section').hidden = false;
 setSubscriberBudget({budget,hasNights:plan.length>1});
 if(get('budget-credit-link'))get('budget-credit-link').href=creditURL((Number(budget)||24)*1000000,title);
 const dayLines = [];
 const voiceDays = [];
 const visits = new Map();
 get('day-tools-parking').append(dayTools);
 dayToolSlots=[];
 get('timeline').replaceChildren(...plan.map((day,index) => {
  const item = node('li','');
  item.id = 'trip-day-'+(index+1);
  const traveling = day.from !== day.city;
  const label = 'روز '+number.format(index+1)+' · '+dateText(day.date)+' · '+(day.title?day.title+' · ':'')+(traveling ? day.from+' تا '+day.city : day.city)+(day.returnTo ? ' و برگشت' : '');
  const city = cityGuide(day.city);
  const seen = visits.get(day.city) ?? 0;
  visits.set(day.city,seen+1);
  const baseEntries=(snapshot.sharedEntries?.[index] ?? (prepared ? packageSchedule(prepared,index,data.readyServices.split(',')) : schedule(day,data.departure,seen,data.pace,request.preferences,request.group))).map(normalizeTravelEntry);
  const entries=snapshot.itineraryEdited?baseEntries:selectHamsafarVenues(baseEntries,day,{guests:data.travelers,enabled:input?.hamsafarSelect==='yes'||data.hamsafarSelect==='yes'});
  voiceDays.push({day,entries});
  const heading=node('div','');heading.className='itinerary-day-heading';heading.append(node('strong',label));if(!viewToken)heading.append(editDayButton(index,()=>editItinerary(index)));
  item.append(heading,showSchedule(entries,day,index));
  const driving=entries.filter(entry=>entry.leg&&(!entry.transport||entry.transport==='road'));
  if (driving.reduce((sum,entry)=>sum+(entry.length===null?0:entry.length-(entry.breakMinutes??0)),0)>Number(data.hours)*60) {
   item.append(node('p','مجموع رانندگی امروز از سقف انتخابی بیشتر است. برای تقسیم مسیر، یک روز به بازهٔ سفر اضافه کن.'));
  }
  if (data.food === 'غذای محلی' && day.food && !day.finishing) item.append(node('p','غذای محلی پیشنهادی · '+day.food));
  const extras = node('div','');
  extras.className = 'day-extras';
  const extraLines = [];
  if(!day.reserve&&!day.finishing&&!prepared&&!snapshot.sharedEntries){
   const lodging=data.lodging&&data.lodging!=='هر نوع اقامتگاه'?data.lodging:'هتل و اقامتگاه';
   const groups=[
    ['دیدنی‌ها',!day.transitOnly,day.places?.sights?.length?day.places.sights:city?.stops?.map(([name])=>name),'جاهای دیدنی'],
    ['رستوران‌ها',data.food!=='غذای خانگی و پیک‌نیک',day.places?.meals?.length?day.places.meals:city?.meals,data.food==='فست‌فود'?'فست‌فود':'رستوران'],
    ['اقامتگاه‌ها',day.night,day.places?.stays?.length?day.places.stays:(lodging==='هتل و اقامتگاه'||lodging==='هتل'?city?.stays??(city?.stay?[city.stay[0]]:[]):[]),lodging]
   ];
   const nearby=node('details','');
   nearby.open=true;
   nearby.append(node('summary','اقامت، غذا و دیدنی‌های '+day.city));
   const list=node('ul','');
   for(const [title,show,names,query] of groups){
    if(!show||title==='رستوران‌ها'&&(input?.hamsafarSelect==='yes'||data.hamsafarSelect==='yes')||
       title==='اقامتگاه‌ها'&&entries.some(entry=>mappedStayChoices(entry).length))continue;
    const row=node('li',title+' · ');
    const recommendations=[...new Set(names??[])].slice(0,4);
    recommendations.forEach((name,index)=>{
     if(index)row.append('، ');
     row.append(link(name,'search',{query:name+'، '+day.city}));
    });
    if(recommendations.length)row.append(' · ');
    row.append(link('جست‌وجو روی نقشه','search',{query:query+' در '+day.city}));
    list.append(row);
    if(recommendations.length)extraLines.push(title+' · '+recommendations.join('، '));
   }
   nearby.append(list);
   if(list.children.length)extras.append(nearby);
  }
  if (day.night && (prepared||snapshot.sharedEntries) && !snapshot.itineraryEdited && !snapshot.manualDraft?.builder && input?.hamsafarSelect!=='yes' && data.hamsafarSelect!=='yes') {
   if (city?.stay && data.lodging==='هر نوع اقامتگاه') {
    const [name,area,url] = city.stay;
    extras.append(node('strong',name),node('p',area),absoluteLink('جزئیات اقامتگاه',url),' · ',
     link('نقشهٔ اقامتگاه','search',{query:name+' '+day.city}),' · ');
    extraLines.push(name+' · '+area+' · '+url);
   }
   if(!entries.some(entry=>mappedStayChoices(entry).length))extras.append(link('جست‌وجوی '+data.lodging,'search',{query:data.lodging+' در '+day.city}));
  }
  const music = city?.music ?? 'موسیقی بی‌کلام ایرانی';
  const musicUrl = musicLink(music);
  const musicRow = node('p','پیشنهاد موسیقی · ');
  musicRow.append(absoluteLink(music,musicUrl));
  extraLines.push('موسیقی · '+music+' · '+musicUrl);
  extras.append(mountDayNarrations({day,entries}));
  if(city?.about)extraLines.push(city.about);
  const departure=node('div','');
  departure.className='day-departure';
  const start=node('button','بزن بریم');
  start.type='button';start.className='primary';
  start.setAttribute('aria-label','بزن بریم، روز '+number.format(index+1));
  const status=node('p','');
  status.setAttribute('role','status');
  start.addEventListener('click',()=>startTravelDay(index,start,status));
  departure.append(musicRow);
  if(!viewToken&&entries.length)departure.append(start,status);
  const tools=node('details','');
  tools.className='day-tools';
  tools.append(node('summary','هماهنگی رزرو، خدمات این سفر و سفر فعال'));
  tools.addEventListener('toggle',()=>mountDayTools(index));
  dayToolSlots.push(tools);
  const discover=node('button','اقامتگاه، رستوران و دیدنی‌های واقعی این روز');discover.type='button';discover.className='google-day-discover';
  if((input?.hamsafarSelect==='yes'||data.hamsafarSelect==='yes')&&entries.some(entry=>entry.venueId)){discover.textContent='رزرو در همسفر · '+day.city;discover.addEventListener('click',()=>{location.href='./venues.html?'+new URLSearchParams({city:day.city});});}
  else discover.addEventListener('click',()=>openGooglePlaces({city:day.city,dayIndex:index,live:googleTripActive,onChoose:!viewToken?reference=>addSelectedGoogleStop(reference,index):null}));
  extras.append(discover);
  item.append(extras,departure);
  if(!viewToken)item.append(tools);
  dayLines.push([label,...entries.map(entry=>[clockLabel(entry.minute),entry.title,...(entry.manualNote&&!entry.title.includes(entry.manualNote)?[entry.manualNote]:[]),
   entry.length===null ? '' : number.format(entry.length)+' دقیقه'].filter(Boolean).join(' · ')),...extraLines].join('\n'));
  return item;
 }));
 offlineDays=voiceDays;
 let venueSummary=get('venue-plan-summary');if(!venueSummary){venueSummary=node('section','');venueSummary.id='venue-plan-summary';venueSummary.className='venue-plan-summary';get('timeline').before(venueSummary);}venueSummary.replaceChildren();
 const venueCount=voiceDays.flatMap(d=>d.entries).filter(e=>e.venueId).length,internalMode=input?.hamsafarSelect==='yes'||data.hamsafarSelect==='yes';venueSummary.hidden=!internalMode&&!venueCount;
 if(!venueSummary.hidden){venueSummary.append(node('strong','انتخاب و رزرو با همسفر'),node('p','برای اقامت شب اول گزینه‌های دارای موقعیت در نقشهٔ همسفر را نشان می‌دهیم؛ اگر گزینهٔ مناسب نبود، پیشنهادهای معمول برنامه را می‌بینی. اقامتگاه‌های نقشه خودکار رزرو نمی‌شوند. رزروهای آزمایشی این بخش فقط برای رستوران‌هاست.'));
  if(!viewToken&&venueCount&&!snapshot.itineraryEdited){try{const records=reserveItineraryDemo(voiceDays,{planId:plannerId,guests:Number(data.travelers)||2});venueSummary.append(node('p',number.format(records.filter(r=>r.status==='demo-confirmed').length)+' رزرو آزمایشی ثبت شد · بدون پرداخت یا ارسال درخواست واقعی به میزبان'));}catch{venueSummary.append(node('p','انتخاب مکان‌ها آماده است؛ ذخیرهٔ رزرو آزمایشی روی این دستگاه ممکن نشد.'));}}
  if(snapshot.itineraryEdited&&venueCount)venueSummary.append(node('p','مکان‌های انتخابی برنامه ویرایش شده‌اند؛ رزرو قبلی خودکار تغییر یا لغو نمی‌شود. تاریخ و وضعیت رزرو را جداگانه بررسی کن.'));
  if(!venueCount)venueSummary.append(node('p','برای این برنامه رزرو آزمایشی ثبت نشده است.'));
  const catalog=node('a','مشاهدهٔ مکان‌ها و رزروهای آزمایشی');catalog.href='./venues.html#venue-reservations';venueSummary.append(catalog);
 }
 feedbackDestination=data.destination;
 setTripAssistantPlan(voiceDays,budget,{id:viewToken??plannerId,title,travelers:data.travelers,party:data.party});
 setGuidePlan(plan,data.travelers);
 setActivePlan(voiceDays,viewToken??plannerId);
 if(!viewToken)setGroupPlan(title,voiceDays,data.organizerName,groupId=>{
  try{linkPlannerGroup(snapshot.id,groupId);}catch{}
 },snapshot.groupId,snapshot.copyScope);
 setTripBooking({title,plan,travelers:data.travelers,budget,notes,all:request.services.requestAll,
  chosen:prepared ? request.services.selected : []});
 exportText = [title,summary,...(selectedStops ? [selectedStops] : []),...(notes ? ['توضیحات اضافه\n'+notes] : []),'برنامهٔ روزبه‌روز',...dayLines].join('\n\n');
 get('road-result').hidden = false;
 setNarrationPlan(voiceDays);
 get('road-result').dataset.workspaceDays=JSON.stringify(voiceDays);
 get('road-result').dataset.workspaceContext=JSON.stringify({id:plannerId,guests:data.travelers,origin:data.origin,destination:data.destination});
 document.dispatchEvent(new CustomEvent('hamsafar-plan-ready',{detail:{id:plannerId,title,summary,guests:data.travelers,origin:data.origin,destination:data.destination,days:voiceDays}}));
 if(!viewToken){
  get('planner-share-link').hidden=true;
  const {organizerName: omittedOrganizer,...formInput}=input??{};
  livePlanner={title,itineraryEdited:!!snapshot.itineraryEdited,input:formInput,data:Object.fromEntries(['origin','destination','travelers','party','vehicle','transport','tripType','priorityNotes','notes','food','lodging','hours','routeStages','hamsafarSelect'].map(key=>[key,data[key]])),
   plan,transport,selectedStops,budget,road,sharedEntries:voiceDays.map(day=>day.entries)};
 }
 if(save){
  try{savePlannerSession({...snapshot,title,days:voiceDays});}
  catch{get('save-status').textContent='ذخیرهٔ برنامه روی این دستگاه ممکن نشد.';}
 }
 if(save&&snapshot.groupId&&livePlanner)void publishPlanner(livePlanner,false).catch(()=>{
  get('save-status').textContent='برنامه ذخیره شد، اما لینک زنده به‌روز نشد. دوباره «اشتراک برنامهٔ زنده» را بزن.';
 });
 if(!viewToken)get('road-result').scrollIntoView({block:'start'});
}

function editItinerary(dayIndex=0,entryIndex){
 if(viewToken||!googleSnapshot||!offlineDays.length)return;
 const openedSnapshot=googleSnapshot;
 try{openItineraryEditor({snapshot:googleSnapshot,days:offlineDays,dayIndex,entryIndex,onSave:next=>{
  if(googleSnapshot!==openedSnapshot||googleSnapshot?.id!==next.id)throw Error('برنامهٔ بازشده تغییر کرده؛ ویرایش را دوباره باز کن.');
  // Persist first. A quota failure must leave the displayed and live plan intact.
  savePlannerSession({...next,days:next.plan.map((day,i)=>({day,entries:next.sharedEntries[i]}))});
  if(googleTripActive)get('go-end').click();
  for(const name of ['start','end'])if(field(name))field(name).value=next.input[name];
  if(next.editMethod==='ai-route')for(const [name,value] of Object.entries(next.input)){const input=field(name);if(input&&input.type!=='checkbox'&&typeof value==='string')input.value=value;}
  renderPlan(next,false);
  get('save-status').textContent=(next.editMethod==='ai-route'?'مسیر تازه تأیید و برنامهٔ کامل سفر جایگزین شد؛ ':next.editMethod==='ai'?'برنامهٔ پیشنهادی تأیید و جایگزین شد؛ ':'تغییرات دستی ذخیره شد؛ ')+'نقشه و برنامهٔ روزها به‌روز شدند. رزروها جداگانه قابل بررسی‌اند.';
  if(next.groupId&&livePlanner)void publishPlanner(livePlanner,false).catch(()=>{get('save-status').textContent+=' لینک زنده به‌روز نشد؛ دوباره اشتراک برنامه را بزن.';});
  requestAnimationFrame(()=>get('trip-day-'+Math.min(dayIndex+1,next.plan.length))?.scrollIntoView({block:'start'}));
 }});}catch(error){get('save-status').textContent=error.message;}
}
get('edit-itinerary').addEventListener('click',()=>editItinerary());
document.addEventListener('hamsafar-edit-itinerary',()=>editItinerary());

function replaceSelectedVenue(id,dayIndex,stepIndex){
 if(viewToken||!googleSnapshot||!venueById(id))return;
 const next=structuredClone(googleSnapshot);next.sharedEntries=offlineDays.map(row=>structuredClone(row.entries));next.sharedEntries[dayIndex][stepIndex]=withVenue(next.sharedEntries[dayIndex][stepIndex],venueById(id));
 if(googleTripActive)get('go-end').click();renderPlan(next,true);get('save-status').textContent='مکان انتخابی و رزرو آزمایشی برنامه به‌روز شد؛ ساعت و مدت توقف حفظ شد.';
}
function replaceSelectedGoogleStop(reference,dayIndex,stepIndex){
 if(viewToken||!googleSnapshot)throw Error('این برنامه برای ویرایش در دسترس نیست.');
 const next=replaceGoogleStop(googleSnapshot,offlineDays,dayIndex,stepIndex,reference);
 if(googleTripActive)get('go-end').click();
 renderPlan(next,true);
 get('save-status').textContent='مکان انتخابی جایگزین پیشنهاد این توقف و ذخیره شد؛ ساعت و مدت برنامه حفظ شد.';
}
function addSelectedGoogleStop(reference,dayIndex,afterIndex){
 if(viewToken||!googleSnapshot)throw Error('این برنامه برای ویرایش در دسترس نیست.');
 const next=addGoogleStop(googleSnapshot,offlineDays,dayIndex,reference,afterIndex);
 if(googleTripActive)get('go-end').click();
 renderPlan(next,true);
 get('save-status').textContent='توقف به برنامه اضافه و زمان‌بندی به‌روز شد؛ با «بزن بریم» مسیر تازه از GPS محاسبه می‌شود.';
}
document.addEventListener('hamsafar-add-google-stop',event=>{
 try{addSelectedGoogleStop(event.detail.reference,event.detail.dayIndex,event.detail.afterIndex);}catch(error){event.detail.error=error.message;get('save-status').textContent=error.message;}
});

get('share-live-plan').addEventListener('click',async event=>{
 const button=event.currentTarget;
 if(!livePlanner)return;
 button.disabled=true;
 const panel=get('planner-share-link'),status=get('planner-share-status');
 const draft=livePlanner;
 const open=get('planner-share-open'),copy=get('planner-share-copy');
 open.hidden=true;
 copy.disabled=true;
 get('planner-share-url').value='';
 panel.hidden=false;
 panel.scrollIntoView({block:'nearest'});
 status.textContent='در حال ساخت لینک…';
 try{
  const url=await publishPlanner(draft,true);
  if(draft!==livePlanner)return;
  if(!url)throw Error('برای ساخت لینک، برنامه را در نسخهٔ وب باز کن.');
  get('planner-share-url').value=url;
  open.href=url;
  open.hidden=false;
  copy.disabled=false;
  status.textContent='هرکس لینک را داشته باشد، می‌تواند برنامه و توضیحاتش را ببیند.';
 }catch(error){
  get('planner-share-url').value='';
  if(draft!==livePlanner)return;
  status.textContent=error.message;
  if(error.status===401)status.append(' ',absoluteLink('ورود به حساب همسفر','/signin-with-chatgpt?return_to=%2F'));
 }finally{button.disabled=false;}
});
get('planner-share-copy').addEventListener('click',async()=>{
 const input=get('planner-share-url');
 if(!input.value)return;
 try{await navigator.clipboard.writeText(input.value);get('planner-share-status').textContent='لینک برنامه کپی شد.';}
 catch{input.focus();input.select();get('planner-share-status').textContent='لینک انتخاب شد. از منوی گوشی کپی کن.';}
});

get('copy-live-plan').addEventListener('click',()=>{
 if(!receivedPlanner)return;
 const {title,data,plan,sharedEntries,transport,selectedStops,budget,road,itineraryEdited}=receivedPlanner;
 const input={...Object.fromEntries(new FormData(form)),...receivedPlanner.input};
 const id=crypto.randomUUID();
 try{
  savePlannerSession({id,copyScope:id,title,input,data:{...input,...data},plan,sharedEntries,transport,selectedStops,budget,road,itineraryEdited,
   request:tripRequest(input,readTaste())});
  location.assign('./?editCopy=1');
 }catch{get('planner-view-status').textContent='ذخیرهٔ نسخه روی این دستگاه ممکن نشد.';}
});

async function openLivePlanner(){
 const status=get('planner-view-status');
 status.hidden=false;
 status.textContent='در حال دریافت برنامهٔ زنده…';
 if(!/^[a-f0-9]{32}\.[a-f0-9]{32}$/.test(viewToken)){status.textContent='لینک برنامه نامعتبر است.';return;}
 let previous, pending=false;
 async function refresh(){
  if(pending)return;
  pending=true;
  try{
   const response=await fetch('/api/groups/planner/'+viewToken.replace('.','/'));
   if(response.status===404){
    get('road-result').hidden=true;
    receivedPlanner=null;
    get('copy-live-plan').hidden=true;
    previous=null;
    status.textContent='این برنامه در دسترس نیست.';
    return;
   }
   if(!response.ok)throw Error();
   const {planner,closed,step}=await response.json();
   const serialized=JSON.stringify(planner);
   if(serialized!==previous){
    renderPlan({...planner,id:null,input:null,request:{services:{requestAll:false}}},false);
    receivedPlanner=planner;
    get('copy-live-plan').hidden=false;
    if(!previous)get('road-result').scrollIntoView({block:'start'});
    previous=serialized;
   }
   status.textContent=closed?'سفر پایان یافته · برنامهٔ مشترک':'برنامهٔ زنده · فقط مشاهده'+(step>0?' · توقف جاری: '+number.format(step+1):'');
  }catch{status.textContent='به‌روزرسانی برنامه ممکن نشد. در حال تلاش دوباره…';}
  finally{pending=false;}
 }
 await refresh();
 setInterval(()=>{if(!document.hidden)void refresh();},8000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
}

const plannerNotice=get('planner-session-status');
function stopPlanning(newPlan){
 if(!plannerId)return true;
 try{selectPlannerSession(null);}
 catch{get('save-status').textContent='توقف برنامه‌ریزی ممکن نشد.';return false;}
 if(newPlan){location.href='./?new=1';return false;}
 plannerId=null;
 currentTrip=null;
 offlineDays=[];
 setActivePlan([]);
 setGroupPlan(null,[]);
 get('road-result').hidden=true;
 form.reset();
 syncStops();
 plannerNotice.hidden=false;
 document.dispatchEvent(new Event('hamsafar-plan-cleared'));
 plannerNotice.scrollIntoView({block:'center'});
 return true;
}

const cancelDialog=get('planner-cancel-dialog');
document.addEventListener('hamsafar-cancel-plan',()=>{
 if(!plannerId||cancelDialog.open)return;
 get('planner-cancel-error').textContent='';
 cancelDialog.showModal();
});
get('planner-cancel-back').addEventListener('click',()=>cancelDialog.close());
get('planner-cancel-confirm').addEventListener('click',()=>{
 if(stopPlanning(false)){
  cancelDialog.close();
  plannerNotice.querySelector('a').focus();
 }else get('planner-cancel-error').textContent='لغو سفر انجام نشد. دوباره تلاش کن.';
});
document.addEventListener('hamsafar-new-plan',()=>stopPlanning(true));
get('planner-archive').href=plannerListURL();

async function restorePlannerSession(){
 const state=readPlannerSessions();
 const params=new URLSearchParams(location.search);
 if(params.get('venueDemo')==='1'){
  const demo=venueDemoSnapshot();
  assignMappedOvernights(demo.plan,await fetchPlannerStayRoster(),demo.data.lodging);
  demo.sharedEntries=demo.sharedEntries.map((entries,index)=>entries.map(entry=>prioritizeMappedStay(entry,demo.plan[index])));
  for(const element of form.elements)if(element.name in demo.input){if(element.type==='checkbox')element.checked=element.value===demo.input[element.name];else element.value=demo.input[element.name];}
  params.delete('venueDemo');history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);syncStops();renderPlan(demo,true);return;
 }
 const requested=params.get('resume');
 const requestedGroup=params.get('resumeGroup');
 const manualAction=params.get('manualAction');
 const manualDay=params.get('day');
 const liveDay=params.get('liveDay');
 const selected=requested?state.plans.find(plan=>plan.id===requested&&(canResume(plan)||plan.cityOuting&&liveDay==='0')):null;
 let snapshot=selected??state.plans.find(plan=>plan.id===state.active);
 if(requestedGroup){
  try{
   if(!/^[a-f0-9]{32}$/.test(requestedGroup))throw Error('شناسهٔ سفر نامعتبر است.');
   const response=await fetch('/api/groups/'+requestedGroup);
   const trip=await response.json();
   if(!response.ok||!canResumeSharedTrip(trip))throw Error('این سفر برای فعال‌سازی در دسترس نیست.');
   const grouped=new Map();
   for(const stop of trip.plan){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(stop.date))continue;
    if(!grouped.has(stop.date))grouped.set(stop.date,[]);
    grouped.get(stop.date).push(stop);
   }
   const rows=[...grouped].sort(([a],[b])=>a.localeCompare(b));
   const start=rows[0][0],end=rows.at(-1)[0];
   const destination=trip.destination||rows.at(-1)[1].at(-1).city;
   const origin=/^برنامهٔ (.+?) تا /.exec(trip.title)?.[1]??field('origin').value;
   if(!destination)throw Error('مقصد برنامه پیدا نشد.');
   const sharedEntries=rows.map(([,stops])=>stops.map(sharedTripEntry));
   const plan=rows.map(([date,stops],index)=>{
    const city=stops.at(-1).city||destination;
    return {date,from:sharedEntries[index].find(entry=>entry.leg)?.leg[0]||city,city,night:index<rows.length-1};
   });
   const input={...Object.fromEntries(new FormData(form)),origin,destination,start,end,
    destinationDays:String(Math.max(1,plan.filter(day=>day.city===destination).length)),
    travelers:String(trip.members.length),organizerName:trip.members.find(member=>member.organizer)?.name??''};
   const local=state.plans.find(item=>item.groupId===trip.id);
   snapshot={id:local?.id??crypto.randomUUID(),title:trip.title,groupId:trip.id,input,data:input,
    request:tripRequest(input,readTaste()),plan,sharedEntries,road:true,budget:0};
  }catch(error){
   const result=get('road-status');
   result.textContent=error.message;
   get('planner-editor').open=true;
   return;
  }
 }
 if(requested||requestedGroup){
  params.delete('resume');
  params.delete('resumeGroup');
  params.delete('liveDay');
  if(manualAction){params.delete('manualAction');params.delete('day');}
  history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);
 }
 if(!snapshot)return;
 for(const element of form.elements){
  if(!element.name||!(element.name in snapshot.input))continue;
  if(element.type==='checkbox')element.checked=element.value===snapshot.input[element.name];
  else element.value=snapshot.input[element.name];
 }
 restoredRoute=/^[a-f0-9]{64}$/.test(snapshot.input.autoRoute)?snapshot.input.autoRoute:'';
 syncStops();
 if(selected)selectPlannerSession(selected.id);
 renderPlan(snapshot,!!requestedGroup||!!(snapshot.manualDraft&&snapshot.groupId&&manualAction&&manualAction!=='share'));
 if(selected?.id===snapshot.id){
  if(snapshot.manualDraft&&manualAction==='share')get('share-live-plan').click();
  const launchDay=(snapshot.cityOuting||snapshot.partnerOuting||snapshot.experienceOuting)?liveDay:snapshot.manualDraft&&manualAction==='go'?manualDay:null;
  if(/^\d+$/.test(launchDay??'')){
   const button=get('trip-day-'+(Number(launchDay)+1))?.querySelector('.day-departure button');
   button?.scrollIntoView({block:'center'});
   button?.focus({preventScroll:true});
   button?.click();
  }
 }
 if(params.has('editCopy')){
  params.delete('editCopy');
  history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);
  editItinerary();
 }
}


try { get('restore-plan').hidden = !localStorage.getItem(savedKey); } catch {}
get('save-plan').addEventListener('click',()=>{
 if (!currentTrip) return;
 try {
  localStorage.setItem(savedKey,JSON.stringify(currentTrip));
  get('restore-plan').hidden = false;
  get('save-status').textContent = 'این سفر روی همین دستگاه ذخیره شد.';
 } catch {
  get('save-status').textContent = 'ذخیره روی این دستگاه ممکن نشد.';
 }
});
get('save-account-plan').addEventListener('click',async event=>{
 if(!plannerId||!currentTrip||!offlineDays.length)return;
 const status=get('save-status');
 const button=event.currentTarget;
 if(window.HamsafarAndroid){
  status.replaceChildren('ذخیره در حساب از نسخهٔ وب در دسترس است. ',
   absoluteLink('باز کردن حساب همسفر','https://hamsafar.mohsen31439.chatgpt.site/account.html'));
  return;
 }
 const body={id:plannerId,title:get('road-title').textContent,start:offlineDays[0].day.date,end:offlineDays.at(-1).day.date,
  days:offlineDays.map(({day,entries})=>({date:day.date,city:day.city,stops:entries.map(entry=>
   [entry.minute===null?'':clockLabel(entry.minute),entry.title].filter(Boolean).join(' · '))}))};
 button.disabled=true;
 status.textContent='در حال ذخیره در حساب…';
 try{
  const response=await fetch('/api/account/plans',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(response.status===401){
   const login=node('a','ورود با ایمیل');
   login.href='/signin-with-chatgpt?return_to='+encodeURIComponent('/');
   login.target='_top';
   status.replaceChildren('برای ذخیره در حساب، اول وارد شو و بعد دوباره «ذخیره در حساب من» را بزن. ',login);
   return;
  }
  const data=await response.json();
  if(!response.ok)throw Error(data.error);
  const account=node('a','دیدن در ناحیهٔ کاربری');account.href='./account.html#account-plans';
  status.replaceChildren('برنامه در حساب همسفر ذخیره شد. ',account);
 }catch(error){status.textContent=error.message||'ذخیره در حساب انجام نشد.';}
 finally{button.disabled=false;}
});

get('restore-plan').addEventListener('click',()=>{
 try {
  const saved = JSON.parse(localStorage.getItem(savedKey));
  if (!saved || typeof saved !== 'object') return;
  field('stopMode').value = 'manual';
  field('transport').value = 'road';
  field('bookAll').checked = saved.bookAll === 'yes';
  field('readyPackage').value = '';
  field('readyServices').value = '';
  field('destinationDays').value = '';
  field('returnMode').value = saved.inbound && !repeatsOutbound(stops(saved.outbound ?? ''),stops(saved.inbound)) ? 'different' : 'same';
  for (const element of form.elements) {
   if (element.name && element.type !== 'checkbox' && typeof saved[element.name] === 'string') element.value = saved[element.name];
  }
  syncStops();
  form.requestSubmit();
 } catch {
  get('road-status').textContent = 'سفر ذخیره‌شده باز نشد.';
 }
});

get('download').addEventListener('click',() => {
 if (typeof androidDevice()?.save === 'function') {
  androidDevice().save(exportText);
  return;
 }
 if(!exportText)return;
 const panel=get('planner-download-panel');
 if(!downloadURL)downloadURL=URL.createObjectURL(new Blob(['\ufeff',exportText],{type:'text/plain;charset=utf-8'}));
 const anchor=get('planner-download-file');
 anchor.href=downloadURL;
 get('planner-download-text').value=exportText;
 panel.hidden=false;
 panel.open=true;
 panel.scrollIntoView({block:'nearest'});
 anchor.click();
});

try {
 const draft = JSON.parse(sessionStorage.getItem('hamsafar-open-ready'));
 sessionStorage.removeItem('hamsafar-open-ready');
 if (!readPlannerSessions().active && draft && Object.hasOwn(packages,draft.id) && Array.isArray(draft.chosen)) {
  const end = new Date(Date.parse(draft.date)+86400000).toISOString().slice(0,10);
  const choices = draft.chosen.filter(id=>Object.hasOwn(services,id));
  for (const [name,value] of Object.entries({
   transport:'road',readyPackage:draft.id,readyServices:choices.join(','),origin:'تهران',destination:'کاشان',start:draft.date,end,destinationDays:2,
   tripType:'round',stopMode:'manual',returnMode:'same',travelers:draft.people,party:packages[draft.id].party,
   budget:draft.budget,notes:'پیش‌نویس هماهنگی، خدمات انتخاب‌شده: '+choices.map(id=>services[id]).join('، ')+
    (draft.note ? '\n'+draft.note : '')
  })) field(name).value = value;
  syncStops();
  form.requestSubmit();
 }
} catch {}

get('download-offline').addEventListener('click',()=>{
 if(!exportText || !offlineDays.length) return;
 const sections=[{title:'برنامه و اطلاعات سفر',text:exportText}];
 if(get('offline-bookings').checked) {
  const references=[];
  for(const {day} of offlineDays) {
   try {
    const value=localStorage.getItem('hamsafar-booking:'+day.date+':'+day.city);
    if(value) references.push(day.date+' · '+day.city+'\n'+value);
   } catch {}
  }
  if(references.length) sections.push({title:'اطلاعات رزرو ذخیره‌شده',text:[...new Set(references)].join('\n\n')});
 }
 downloadOffline(offlineHTML({title:get('road-title').textContent,summary:get('road-summary').textContent,sections}));
 get('offline-status').textContent='فایل HTML را روی دستگاه ذخیره کن؛ برنامه و اطلاعات داخل آن بدون اینترنت باز می‌شوند. نقشه و رزرو آنلاین به اینترنت نیاز دارند.';
});
setupTaste(form,syncStops);
const releaseInitialPlan=window.HamsafarPageLoading?.hold('initial-plan');
const initialPlan=viewToken!==null?openLivePlanner():restorePlannerSession().catch(()=>{get('road-status').textContent='بازیابی برنامهٔ ذخیره‌شده ممکن نشد.';});
void initialPlan.finally(()=>releaseInitialPlan?.());
window.addEventListener('pageshow',event=>{
 if(event.persisted&&readPlannerSessions().active!==plannerId)location.reload();
});
for(const value of [1,-1]) get(value===1?'taste-liked':'taste-disliked').addEventListener('click',()=>{
 if(!feedbackDestination) return;
 try {saveFeedback(feedbackDestination,value);get('taste-trip-status').textContent='نظرت دربارهٔ '+feedbackDestination+' ذخیره شد و در پیشنهادهای بعدی اثر می‌گذارد.';}
 catch {get('taste-trip-status').textContent='ذخیرهٔ نظر روی این دستگاه ممکن نشد.';}
});
