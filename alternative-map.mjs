import {alternativeMapPlan,alternativeRoadBatches,itineraryRouteColors} from './alternative-map-model.mjs';
import {roadGeometry} from './road-geometry.mjs';
const nf=new Intl.NumberFormat('fa-IR');
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const button=(text,click,className='')=>{const b=node('button',text,className);b.type='button';b.onclick=click;return b;};
export function openAlternativeMap({snapshot,title}){
 const focus=document.activeElement,model=alternativeMapPlan(snapshot),box=node('dialog','','itinerary-editor-dialog itinerary-route-map-dialog'),head=node('header'),body=node('div','','itinerary-route-map-body'),canvas=node('div','','itinerary-route-map-canvas'),status=node('p','','itinerary-route-map-status'),foot=node('footer');
 box.dir='rtl';box.setAttribute('aria-label','نقشهٔ پیشنهاد سفر');canvas.setAttribute('aria-label','نقشهٔ کلی مسیر پیشنهادی');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 let map=null,closed=false,routeBounds=null;
 const close=()=>box.close(),cross=button('×',close,'itinerary-editor-close');cross.setAttribute('aria-label','بستن نقشهٔ پیشنهاد');head.append(node('h2','نقشهٔ '+title),cross);
 const legend=node('div','','itinerary-route-map-legend');legend.append(node('span','مسیر رفت','is-outbound'),node('span','مسیر برگشت','is-inbound'));if(!model.legs.some(leg=>leg.direction==='inbound'))legend.children[1].hidden=true;
 const details=node('details','','itinerary-route-map-cities');details.append(node('summary','شهرهای مسیر'));
 for(const [direction,label] of [['outbound','رفت'],['inbound','برگشت']]){const rows=model.legs.filter(leg=>leg.direction===direction);if(rows.length)details.append(node('p',label+': '+[rows[0].from,...rows.map(leg=>leg.to)].join('، ')));}
 body.append(legend,canvas,status,details);
 const fit=()=>{if(routeBounds?.isValid()&&map)map.fitBounds(routeBounds,{padding:[35,35],maxZoom:12});};
 foot.append(button('کل مسیر',fit),button('بازگشت به پیشنهاد',close,'primary'));box.append(head,body,foot);document.body.append(box);
 box.addEventListener('close',()=>{closed=true;map?.remove();box.remove();if(focus?.isConnected)focus.focus({preventScroll:true});},{once:true});box.showModal();
 if(!globalThis.L){status.textContent='نقشه بارگیری نشد. شهرهای مسیر را در همین پنجره ببین یا پس از بررسی اتصال دوباره تلاش کن.';details.open=true;return box;}
 map=L.map(canvas,{scrollWheelZoom:true}).setView([32.6,53],5);routeBounds=L.latLngBounds(model.stops.map(stop=>stop.point));
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors · مسیر: OSRM / FOSSGIS · GeoNames'}).addTo(map);
 for(const stop of model.stops){
  const icon=L.divIcon({className:'itinerary-route-map-marker'+(stop.origin?' is-origin':stop.destination?' is-destination':''),html:'<span>'+nf.format(stop.number)+'</span>',iconSize:[30,30],iconAnchor:[15,15]});
  const label=node('div');label.append(node('strong',(stop.origin?'مبدأ · ':stop.destination?'مقصد · ':'')+stop.city),node('p','روز '+stop.days.map(day=>nf.format(day)).join('، ')));
  L.marker(stop.point,{icon,title:stop.city}).addTo(map).bindPopup(label).bindTooltip(stop.city);
 }
 const colors=itineraryRouteColors,batches=alternativeRoadBatches(model.legs),nonRoad=model.legs.filter(leg=>leg.type!=='drive'&&leg.fromPoint&&leg.toPoint);
 for(const leg of nonRoad)L.polyline([leg.fromPoint,leg.toPoint],{color:colors[leg.direction],weight:3,dashArray:'3 9',opacity:.65}).addTo(map);
 const missing=model.unmapped.length?' مختصات '+model.unmapped.join('، ')+' در دسترس نیست.':'';
 let complete=0,finished=0;
 if(batches.length){status.textContent='در حال دریافت شکل جاده برای مسیر رفت و برگشت…';box.dataset.routeState='loading';}
 else{status.textContent='شهرهای برنامه مشخص‌اند؛ خط‌چین فقط ارتباط شهرهاست و مسیر جاده، پرواز یا ریل را نشان نمی‌دهد.'+missing;box.dataset.routeState='overview';}
 for(const batch of batches){
  const sketch=L.polyline(batch.points,{color:colors[batch.direction],weight:2,dashArray:'3 9',opacity:.4}).addTo(map);
  void roadGeometry(batch.points).then(route=>{
   if(closed)return;finished++;
   if(route){complete++;sketch.remove();routeBounds.extend(L.latLngBounds(route.points));L.polyline(route.points,{color:colors[batch.direction],weight:batch.direction==='outbound'?6:4,opacity:.9,...(batch.direction==='inbound'?{dashArray:'9 7'}:{})}).addTo(map);}
   if(finished===batches.length)fit();
   box.dataset.routeState=finished===batches.length?(complete===batches.length?'ready':complete?'partial':'unavailable'):'loading';
   status.textContent=(finished<batches.length?'در حال تکمیل مسیر جاده‌ای…':complete===batches.length?'مسیر جاده‌ای پیشنهاد نمایش داده شد.':complete?'بخشی از مسیر جاده‌ای دریافت نشد؛ خط‌چین کم‌رنگ فقط ترتیب شهرهاست.':'مسیر جاده‌ای دریافت نشد؛ خط‌چین کم‌رنگ فقط ترتیب شهرهاست.')+(nonRoad.length?' خط‌چین نقطه‌ای، ارتباط بخش‌های غیرجاده‌ای یا عبور مرزی است.':'')+missing;
  });
 }
 fit();requestAnimationFrame(()=>{if(!closed){map.invalidateSize();fit();}});return box;
}
