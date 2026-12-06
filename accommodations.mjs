import {venueLeafletIcon} from './venue-marker.mjs';
import {accommodationTypes,accommodationAmenities,accommodationToday} from './accommodation-model.mjs';
import {an,aapi,aerror,accommodationCard,dateLabel,renderBooking} from './accommodation-ui.mjs';
const form=document.getElementById('stay-search'),list=document.getElementById('stay-directory'),status=document.getElementById('stay-directory-status'),error=document.getElementById('stay-directory-error'),more=document.getElementById('stay-load-more');
for(const type of accommodationTypes)form.elements.type.add(new Option(type,type));for(const amenity of Object.values(accommodationAmenities).flat())form.elements.amenity.add(new Option(amenity,amenity));
const params=new URLSearchParams(location.search);for(const i of form.elements)if(i.name&&params.has(i.name)){if(i.type==='checkbox')i.checked=params.get(i.name)==='1';else i.value=params.get(i.name);}
form.elements.arrival.min=accommodationToday();form.elements.departure.min=accommodationToday();
const get=id=>document.getElementById(id);
const mapShell=get('stay-directory-map-shell'),mapStatus=get('stay-map-status-line'),mapToggle=get('stay-directory-map-toggle'),listToggle=get('stay-directory-list-toggle');
const countFa=new Intl.NumberFormat('fa-IR');
let visible=[],catalogPins=null,map,markers,seq=0,nextOffset=0,latestParams=new URLSearchParams(),mapRun=0;
function mapView(){return !mapShell.hidden;}
function updateURL(){
 const p=new URLSearchParams(latestParams);p.delete('offset');if(mapView())p.set('map','1');
 history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash);
}
function setView(useMap,{focus=false}={}){
 mapShell.hidden=!useMap;get('stay-directory-results').hidden=useMap;
 mapToggle.setAttribute('aria-pressed',String(useMap));listToggle.setAttribute('aria-pressed',String(!useMap));
 if(!useMap){mapRun++;if(focus)listToggle.focus();}else{
  if(!window.L)mapStatus.textContent='نقشه بارگذاری نشد؛ از نمای فهرست استفاده کن.';
  else {renderMap();void loadCatalogPins();}
 }
 updateURL();
}
function updateFilterCount(){
 const filters=['arrival','departure','maxPrice','amenity'].filter(n=>form.elements[n].value).length,badge=get('stay-filter-count');
 badge.hidden=!filters;badge.textContent=filters?countFa.format(filters)+' فعال':'';
}
if(['arrival','departure','maxPrice','amenity'].some(n=>params.has(n)))get('stay-advanced').open=true;
function dates(){document.getElementById('stay-search-dates').textContent=form.elements.arrival.value||form.elements.departure.value?'اقامت از '+dateLabel(form.elements.arrival.value)+' تا '+dateLabel(form.elements.departure.value):'معرفی‌ها قیمت و ظرفیت تأییدشده ندارند. با انتخاب تاریخ، قیمت، امکانات یا «فقط قابل رزرو»، فقط گزینه‌های قابل بررسی برای رزرو دیده می‌شوند.';}
form.addEventListener('input',()=>{dates();updateFilterCount();});dates();updateFilterCount();
async function search(append=false){
 const generation=++seq;error.replaceChildren();more.disabled=true;list.setAttribute('aria-busy','true');if(!append)mapRun++;
 try{
  const p=new URLSearchParams();for(const [k,v]of new FormData(form))if(v)p.set(k,v);
  if(append)p.set('offset',String(nextOffset));
  status.textContent='در حال بررسی اقامتگاه‌ها و موجودی…';
  const apiParams=new URLSearchParams(p);apiParams.set('includeCatalog','1');
  const data=await aapi('?'+apiParams);if(generation!==seq)return;
  if(!append){visible=[];catalogPins=null;latestParams=new URLSearchParams(p);list.replaceChildren();updateURL();}
  nextOffset=data.nextOffset;visible.push(...data.listings);list.append(...data.listings.map(accommodationCard));more.hidden=!data.hasMore;
  status.textContent=data.total?new Intl.NumberFormat('fa-IR').format(data.total)+' اقامتگاه مطابق انتخاب شما':'هنوز اقامتگاهی با این شرایط منتشر نشده است.';
  if(!visible.length){const empty=an('div','','stay-empty');empty.append(an('strong','نتیجه‌ای برای این جست‌وجو پیدا نشد'),an('p','تاریخ یا فیلترها را تغییر بده، یا تیک «فقط قابل رزرو» را بردار.'));list.append(empty);}
  renderMap();if(!append)void loadCatalogPins();
 }catch(e){if(generation===seq){status.textContent='دریافت فهرست کامل نشد.';aerror(error,e);}}
 finally{if(generation===seq){more.disabled=false;list.setAttribute('aria-busy','false');}}
}
function renderMap(){
 const box=document.getElementById('stay-directory-map');if(!mapView()||!window.L)return;
 if(!map){map=L.map(box,{scrollWheelZoom:false,preferCanvas:true}).setView([32.4,53.7],5);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="/api/accommodations/catalog/osm">منبع و مجوز داده</a>'}).addTo(map);markers=L.featureGroup().addTo(map);}
 markers.clearLayers();
 for(const a of visible.filter(a=>a.listingMode!=='catalog')){const {latitude:lat,longitude:lng}=a.location;if(lat===null||lng===null)continue;const marker=L.marker([lat,lng],{title:a.title,icon:venueLeafletIcon(L,'stay')}).addTo(markers),tip=an('a',a.title+' · '+a.city);tip.href='./accommodation.html?id='+a.id;marker.bindPopup(tip);}
 const loaded=catalogPins??visible.filter(a=>a.listingMode==='catalog').map(a=>({id:a.catalogRef,title:a.title,latitude:a.location.latitude,longitude:a.location.longitude,approximate:a.location.approximate}));
 for(const a of loaded){
  if(!Number.isFinite(a.latitude)||!Number.isFinite(a.longitude))continue;
  const tip=an('a',a.title+(a.approximate?' · موقعیت تقریبی':''));tip.href='./accommodation.html?catalog='+encodeURIComponent(a.id);
  L.circleMarker([a.latitude,a.longitude],{radius:5,weight:1.5,color:a.approximate?'#825425':'#146347',fillColor:a.approximate?'#d8a76a':'#33ad81',fillOpacity:.85}).addTo(markers).bindPopup(tip);
 }
 const count=markers.getLayers().length;map.invalidateSize();
 if(count)map.fitBounds(markers.getBounds(),{padding:[26,26],maxZoom:12});
 else map.setView([32.4,53.7],5);
 mapStatus.textContent=count?countFa.format(count)+' موقعیت روی نقشه':'در این جست‌وجو موقعیتی برای نمایش روی نقشه نیست.';
}
async function loadCatalogPins(){
 const run=++mapRun;
 if(!mapView()||['arrival','departure','maxPrice','amenity','bookable'].some(key=>latestParams.get(key)))return;
 try{
  const filters=new URLSearchParams(latestParams);filters.delete('offset');
  const response=await fetch('./api/accommodations/catalog/map?'+filters,{signal:AbortSignal.timeout(6000)});
  if(!response.ok)return;
  const {stays}=await response.json();
  if(run===mapRun&&Array.isArray(stays)){catalogPins=stays;renderMap();}
 }catch{}
}
form.addEventListener('submit',e=>{e.preventDefault();search();});form.addEventListener('reset',()=>setTimeout(()=>{dates();updateFilterCount();search();},0));more.onclick=()=>search(true);
mapToggle.onclick=()=>setView(true);listToggle.onclick=()=>setView(false);
get('stay-map-close').onclick=()=>setView(false,{focus:true});
mapShell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();setView(false,{focus:true});}});
list.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="./accommodation.html"]');if(!a)return;
 try{sessionStorage.setItem('hamsafar-accommodation-last-results',location.search);}catch{}
});
async function bookings(){const box=document.getElementById('stay-my-bookings-list');try{const data=await aapi('/bookings');box.replaceChildren();if(!data.bookings.length)box.append(an('p','هنوز درخواست رزرو اقامت ثبت نکرده‌ای.'));for(const b of data.bookings)box.append(renderBooking(b,{onAction:async(b,action)=>{try{await aapi('/booking-action',{id:b.id,action});await bookings();await search();}catch(e){aerror(error,e);}}}));}catch(e){box.replaceChildren();aerror(box,e);}}
document.getElementById('stay-refresh-bookings').onclick=bookings;await search();if(params.get('map')==='1')setView(true);await bookings();
