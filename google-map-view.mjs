import {venueMarkerSVG} from './venue-marker.mjs';
import {mapsConfig,mapsAPI} from './google-maps-client.mjs';
import {movementHeading} from './navigation-view.mjs';
import {routeProgress} from './navigation-progress.mjs';
import {itineraryRouteColors} from './alternative-map-model.mjs';
let sdk;
const colors={NORMAL:'#2468df',SLOW:'#f2a531',TRAFFIC_JAM:'#cb403a'};
function loadSDK(key){
 if(window.google?.maps?.Map)return Promise.resolve(window.google.maps);
 if(!sdk)sdk=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.async=true;script.referrerPolicy='strict-origin-when-cross-origin';
  const timer=setTimeout(()=>reject(Error('بارگذاری نقشهٔ گوگل طول کشید.')),15000);
  window.hamsafarGoogleMapReady=()=>{clearTimeout(timer);resolve(window.google.maps);};
  window.gm_authFailure=()=>{clearTimeout(timer);reject(Error('گوگل کلید مرورگر یا دامنهٔ سایت را نپذیرفت.'));document.dispatchEvent(new Event('hamsafar-google-map-error'));};
  script.src='https://maps.googleapis.com/maps/api/js?'+new URLSearchParams({key,callback:'hamsafarGoogleMapReady',loading:'async',v:'weekly',language:'fa',region:'IR'});
  script.onerror=()=>{clearTimeout(timer);reject(Error('اتصال به نقشهٔ گوگل ممکن نشد.'));};document.head.append(script);
 }).catch(error=>{sdk=null;throw error;});
 return sdk;
}
export function kmBetween(a,b){const r=n=>n*Math.PI/180,h=Math.sin(r(a[0]-b[0])/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(r(a[1]-b[1])/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)));}
export function nextTurn(route,fix,index=0){
 const steps=route?.steps??[];if(!steps.length)return null;
 let at=Math.min(index,steps.length-1);
 while(at<steps.length-1&&kmBetween(fix.point,steps[at].end)*1000<Math.min(80,Math.max(25,fix.accuracy)))at++;
 const here=routeProgress(route,fix.point),end=routeProgress(route,steps[at].end);
 return {index:at,instruction:steps[at].instruction,meters:Math.round(here&&end?Math.max(0,end.travelledKM-here.travelledKM)*1000:kmBetween(fix.point,steps[at].end)*1000),maneuver:steps[at].maneuver};
}
export class GoogleMapView{
 constructor(canvas,{onReady=()=>{},onFailure=()=>{},onDrag=()=>{},onSelect=()=>{}}={}){Object.assign(this,{canvas,onReady,onFailure,onDrag,onSelect});this.ready=false;this.markers=[];this.lines=[];this.following=true;this.mode='north';this.theme='day';this.points=[];this.trafficVisible=true;this.trafficScope=false;}
 async init(){
  if(this.ready)return true;
  if(this.starting)return this.starting;
  this.starting=(async()=>{
   const config=await mapsConfig();this.config=config;
   if(!config.browserKey){this.onFailure('کلید مرورگر گوگل هنوز تنظیم نشده؛ نقشهٔ فعلی فعال است.');return false;}
   this.g=await loadSDK(config.browserKey);this.canvas.hidden=false;this.createMap();this.ready=true;this.onReady();return true;
  })().catch(error=>{this.onFailure(error.message);return false;}).finally(()=>{this.starting=null;});
  return this.starting;
 }
 createMap(){
  const g=this.g,center=this.map?.getCenter()??{lat:35.69,lng:51.39},zoom=this.map?.getZoom()??8;
  const heading=this.map?.getHeading?.()??0,tilt=this.map?.getTilt?.()??0;
  this.traffic?.setMap(null);if(this.map)g.event?.clearInstanceListeners(this.map);
  this.map=new g.Map(this.canvas,{center,zoom,heading,tilt,...(this.config.mapId?{mapId:this.config.mapId}:{}),renderingType:g.RenderingType?.VECTOR??'VECTOR',colorScheme:this.theme==='night'?(g.ColorScheme?.DARK??'DARK'):(g.ColorScheme?.LIGHT??'LIGHT'),fullscreenControl:false,mapTypeControl:true,streetViewControl:false,gestureHandling:'greedy',zoomControl:true,rotateControl:true});
  this.traffic=new g.TrafficLayer({autoRefresh:true});this.setTraffic(this.trafficVisible);
  this.map.addListener('dragstart',()=>{this.following=false;this.onDrag();});
 }
 setTraffic(visible){this.trafficVisible=!!visible;this.traffic?.setMap(null);if(this.ready&&this.route)this.showRoute(this.route,{fit:false});}
 setTrafficScope(active){this.trafficScope=!!active;if(this.ready&&this.route)this.showRoute(this.route,{fit:false});}
 setTheme(theme){if(theme===this.theme)return;this.theme=theme;if(!this.ready)return;const route=this.route,overview=this.overviewRoutes,stops=this.stops,position=this.lastFix;this.clear();this.createMap();if(route)this.showRoute(route,{fit:false});else{this.setStops(stops??[]);if(overview)this.showOverviewRoutes(overview);}this.setVenuePins(this.venuePins??[]);if(position)this.position(position);}
 setVenuePins(venues,{fit=false}={}){
  this.venuePins=venues;for(const m of this.venueMarkers??[])m.setMap(null);this.venueMarkers=[];if(!this.ready)return;
  const bounds=new this.g.LatLngBounds();
  for(const venue of venues){const position={lat:venue.point[0],lng:venue.point[1]},marker=new this.g.Marker({map:this.map,position,title:venue.name+' · نمونهٔ همسفر',icon:{url:'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(venueMarkerSVG(venue.kind)),scaledSize:new this.g.Size(36,44),anchor:new this.g.Point(18,44)},zIndex:1100});marker.addListener('click',()=>{location.href=venue.url;});this.venueMarkers.push(marker);bounds.extend(position);}
  if(fit&&venues.length){this.map.moveCamera?.({heading:0,tilt:0});if(venues.length===1)this.map.moveCamera({center:{lat:venues[0].point[0],lng:venues[0].point[1]},zoom:16});else this.map.fitBounds(bounds,65);}
 }
 clear(){for(const m of this.markers)m.setMap(null);for(const l of this.lines)l.setMap(null);this.markers=[];this.lines=[];this.route=null;this.overviewRoutes=null;this.points=[];this.vehicle?.setMap(null);this.vehicle=null;this.placeMarker?.setMap(null);this.placeMarker=null;this.placeInfo?.close();this.placeInfo=null;}
 setStops(stops){this.stops=stops;if(!this.ready)return;this.clear();this.route=null;const bounds=new this.g.LatLngBounds();
  for(const s of stops){const point={lat:s.point[0],lng:s.point[1]};const marker=new this.g.Marker({map:this.map,position:point,title:s.city,label:String(s.number)});marker.addListener('click',()=>this.onSelect(s.dayIndex));this.markers.push(marker);bounds.extend(point);}
  if(stops.length)this.map.fitBounds(bounds,60);
 }
 showRoute(route,{fit=true}={}){
  this.overviewRoutes=null;this.route=route;if(!this.ready)return;for(const l of this.lines)l.setMap(null);this.lines=[];
  const path=route.points.map(([lat,lng])=>({lat,lng}));this.points=path;
  const line=(points,color,width,z)=>{const p=new this.g.Polyline({map:this.map,path:points,strokeColor:color,strokeOpacity:1,strokeWeight:width,zIndex:z});this.lines.push(p);};
  line(path,'#ffffff',10,1);line(path,'#2468df',6,2);
  if(this.trafficVisible&&this.trafficScope)for(const interval of route.intervals??[]){const a=Math.max(0,interval.start),b=Math.min(path.length-1,interval.end);if(b>a)line(path.slice(a,b+1),colors[interval.speed]||colors.NORMAL,6,3);}
  if(fit)this.fit();
 }
 showOverviewRoutes(routes,{fit=true}={}){
  this.route=null;this.overviewRoutes=routes;if(!this.ready)return;
  for(const line of this.lines)line.setMap(null);this.lines=[];this.points=[];
  for(const row of routes){
   const path=row.points.map(([lat,lng])=>({lat,lng})),dotted=row.sketch||row.nonRoad,dashed=dotted||row.direction==='inbound';this.points.push(...path);
   const options={map:this.map,path,strokeColor:itineraryRouteColors[row.direction],strokeOpacity:dotted?.45:1,strokeWeight:dotted?3:row.direction==='outbound'?6:4,zIndex:row.direction==='inbound'?3:2};
   if(dashed){options.strokeOpacity=0;options.icons=[{icon:{path:'M 0,-1 0,1',strokeColor:options.strokeColor,strokeOpacity:dotted?.45:1,strokeWeight:options.strokeWeight,scale:1.5},offset:'0',repeat:dotted?'13px':'17px'}];}
   this.lines.push(new this.g.Polyline(options));
  }
  if(fit)this.fit();
 }
 fit(){if(!this.ready||!this.points.length)return;const bounds=new this.g.LatLngBounds();this.points.forEach(p=>bounds.extend(p));this.map.moveCamera?.({heading:0,tilt:0});this.map.fitBounds(bounds,80);}
 setMode(mode){this.mode=mode;if(this.lastFix)this.position(this.lastFix);}
 position(fix){
  if(!this.ready)return;const heading=movementHeading(fix,this.lastFix);this.lastFix=fix;
  const position={lat:fix.point[0],lng:fix.point[1]};
  const icon={path:this.g.SymbolPath.FORWARD_CLOSED_ARROW,scale:6,fillColor:'#176b60',fillOpacity:1,strokeColor:'#fff',strokeWeight:2,rotation:heading??0};
  if(!this.vehicle)this.vehicle=new this.g.Marker({map:this.map,position,icon,zIndex:2000,title:'موقعیت فعلی'});else{this.vehicle.setPosition(position);this.vehicle.setIcon(icon);}
  if(this.following){const driving=this.mode==='driving';this.map.moveCamera({center:position,zoom:driving?17:16,heading:driving?heading??this.map.getHeading()??0:0,tilt:driving?45:0});}
 }
 showPlace(place){
  this.showPlaces([place]);
 }
 showPlaces(places){
  if(!this.ready)return;this.clear();this.following=false;
  const bounds=new this.g.LatLngBounds();
  for(const [index,place] of places.filter(p=>p.point).entries()){
   const position={lat:place.point[0],lng:place.point[1]},marker=new this.g.Marker({map:this.map,position,title:place.name,label:String(place.number??index+1)});
   marker.addListener('click',()=>{this.placeInfo?.close();const content=document.createElement('strong');content.textContent=place.name;this.placeInfo=new this.g.InfoWindow({content});this.placeInfo.open({map:this.map,anchor:marker});});
   this.markers.push(marker);bounds.extend(position);
  }
  this.map.moveCamera?.({heading:0,tilt:0});
  if(this.markers.length===1){const p=places.find(p=>p.point);this.map.moveCamera({center:{lat:p.point[0],lng:p.point[1]},zoom:16});}
  else if(this.markers.length)this.map.fitBounds(bounds,70);
 }
 async routeRequest(points,options={}){
  const result=await mapsAPI('route',{points,destination:options.destination,travelMode:options.travelMode??'DRIVE',traffic:this.trafficScope});return result;
 }
}
