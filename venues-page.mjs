import {venueLeafletIcon} from './venue-marker.mjs';
import {hamsafarVenues,venueById,venueURL} from './venue-catalog.mjs';
import {venueCard,vn,venueMoney} from './venue-ui.mjs';
import {readVenueReservations,cancelVenueDemo} from './venue-reservations.mjs';
const form=document.getElementById('venue-filters'),list=document.getElementById('venue-directory'),params=new URLSearchParams(location.search),nf=new Intl.NumberFormat('fa-IR');
const cities=[...new Set(hamsafarVenues.map(v=>v.city))];form.elements.city.add(new Option('همهٔ شهرها',''));for(const city of cities)form.elements.city.add(new Option(city,city));form.elements.city.value=cities.includes(params.get('city'))?params.get('city'):'کاشان';form.elements.kind.value=params.get('kind')==='food'?'food':'';
let map,markers,visible=[];
function showMap(){
 if(!window.L)return;
 if(!map){map=L.map('venue-directory-map',{scrollWheelZoom:false}).setView([33.98,51.43],12);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap · موقعیت‌های نمونهٔ همسفر'}).addTo(map);markers=L.featureGroup().addTo(map);}
 markers.clearLayers();for(const venue of visible){const label=vn('div');const a=vn('a',venue.name);a.href=venueURL(venue.id);label.append(a,vn('p',venueMoney(venue.price)+' · نمونهٔ نمایشی'));L.marker(venue.point,{title:venue.name,icon:venueLeafletIcon(L,venue.kind)}).addTo(markers).bindTooltip(venue.name).on('click',()=>{location.href=venueURL(venue.id,{guests:form.elements.guests.value});});}
 if(markers.getLayers().length)map.fitBounds(markers.getBounds(),{padding:[35,35],maxZoom:14});map.invalidateSize();
}
function render(){const data=new FormData(form);visible=hamsafarVenues.filter(v=>(!data.get('city')||v.city===data.get('city'))&&(!data.get('kind')||v.kind===data.get('kind'))&&v.capacity>=Number(data.get('guests')||1));list.replaceChildren(...visible.map(v=>venueCard(v,{guests:data.get('guests')})));document.getElementById('venue-count').textContent=nf.format(visible.length)+' مکان در فهرست نمونهٔ همسفر';if(!visible.length)list.append(vn('p','برای این ترکیب شهر، نوع مکان و تعداد مهمان، نمونه‌ای در فهرست نداریم.'));showMap();}
form.addEventListener('submit',e=>e.preventDefault());form.addEventListener('input',render);document.getElementById('venue-list-map').addEventListener('click',()=>document.dispatchEvent(new CustomEvent('hamsafar-venues-show',{detail:{venues:visible,title:'رزرو در همسفر'}})));
function receipts(){const box=document.getElementById('venue-my-reservations'),records=readVenueReservations();box.replaceChildren();if(!records.length)box.append(vn('p','هنوز رزرو آزمایشی ثبت نکرده‌ای.'));for(const r of records.slice().reverse()){const v=venueById(r.venueId),item=vn('article','','venue-receipt'),a=vn('a',v.name);a.href=venueURL(v.id,{date:r.date,guests:r.guests,planId:r.planId});const cancel=vn('button','لغو رزرو آزمایشی');cancel.type='button';cancel.disabled=r.status==='cancelled';cancel.addEventListener('click',()=>{cancelVenueDemo(r.id);receipts();});item.append(a,vn('p',r.date+' · '+nf.format(r.guests)+' مهمان · '+(r.status==='cancelled'?'لغوشده':'تأیید آزمایشی')),vn('code',r.code),cancel);box.append(item);}}
render();receipts();
