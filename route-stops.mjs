import {cityPoint,locationKey} from './map-data.mjs';

const corridors = [
 ['تهران','قم','کاشان','اصفهان','شهرضا','آباده','سورمق','صفاشهر','سعادت‌شهر','مرودشت','زرقان','شیراز'],
 ['تهران','قم','کاشان','نائین','یزد','تفت','ابرکوه','سورمق','صفاشهر','سعادت‌شهر','مرودشت','زرقان','شیراز'],
 // Separate road axes: the western Eqlid/Sepidan road and eastern Marvast/Bavanat road.
 ['یزد','تفت','ابرکوه','سورمق','اقلید','سده اقلید','دژکرد','سپیدان','شیراز'],
 ['یزد','مهریز','مروست','بوانات','صفاشهر','سعادت‌شهر','مرودشت','زرقان','شیراز'],
 ['تهران','قم','اراک','خمین','گلپایگان','اصفهان','سمیرم','یاسوج','شیراز'],
 ['تهران','گرمسار','سمنان','دامغان','شاهرود','سبزوار','نیشابور','مشهد'],
 ['تهران','فیروزکوه','قائم‌شهر','ساری','بهشهر','گرگان','مینودشت','بجنورد','شیروان','قوچان','مشهد'],
 ['تهران','کرج','قزوین','منجیل','رودبار','رشت'],
 ['تهران','کرج','چالوس','تنکابن','رامسر','رودسر','لاهیجان','رشت'],
 ['تهران','کرج','قزوین','ابهر','زنجان','میانه','بستان‌آباد','تبریز'],
 ['تهران','قم','اراک','بروجرد','خرم‌آباد','اندیمشک','اهواز'],
 ['یزد','مهریز','انار','رفسنجان','باغین','کرمان'],
 ['انار','شهربابک','سیرجان','حاجی‌آباد','بندرعباس'],
 ['اصفهان','نائین','اردکان','یزد']
];

const roadCityKey=value=>cityPoint(value)?.join(',')||locationKey(value);
const same=(a,b)=>roadCityKey(a)===roadCityKey(b);
function sliceRoute(cities,from,to){
 const start=cities.findIndex(city=>same(city,from));
 const end=cities.findIndex(city=>same(city,to));
 if(start<0||end<0)return null;
 const section=cities.slice(Math.min(start,end),Math.max(start,end)+1);
 return start<end?section:section.reverse();
}
function pickStops(route,count,avoid=[]){
 const interior=route.slice(1,-1);
 const candidates=interior.map((city,index)=>({city,index}));
 const selected=[];
 for(let i=1;i<=count&&candidates.length;i++){
  const target=i*(interior.length+1)/(count+1)-1;
  candidates.sort((a,b)=>score(a)-score(b));
  selected.push(candidates.shift());
  function score({city,index}){
   return Math.abs(index-target)+(avoid.some(stop=>same(stop,city))?interior.length:0);
  }
 }
 return selected.sort((a,b)=>a.index-b.index).map(({city})=>city);
}
function routeLength(route){
 return route.slice(1).reduce((total,city,index)=>{
  const a=cityPoint(route[index]),b=cityPoint(city);
  if(!a||!b)return total+1;
  return total+Math.hypot(a[0]-b[0],(a[1]-b[1])*Math.cos((a[0]+b[0])*Math.PI/360));
 },0);
}
const network=new Map();
const edgeKey=(from,to)=>[from,to].sort().join('|');
for(const corridor of corridors){
 for(const [index,city] of corridor.entries()){
  const key=roadCityKey(city);
  if(!network.has(key))network.set(key,{city,links:new Map()});
  for(const neighbor of [corridor[index-1],corridor[index+1]].filter(Boolean))
   network.get(key).links.set(roadCityKey(neighbor),routeLength([city,neighbor]));
 }
}
function shortestRoute(from,to,excluded=new Set(),blocked=new Set()){
 const pending=[{key:from,route:[],cost:0}],visited=new Set(blocked);
 while(pending.length){
  pending.sort((a,b)=>b.cost-a.cost);
  const {key,route,cost}=pending.pop();
  if(visited.has(key))continue;
  visited.add(key);
  const node=network.get(key);if(!node)continue;
  const path=[...route,node.city];
  if(key===to)return path;
  for(const [next,weight] of node.links)
   if(!visited.has(next)&&!excluded.has(edgeKey(key,next)))pending.push({key:next,route:path,cost:cost+weight});
 }
 return null;
}
function routesBetween(from,to){
 const main=shortestRoute(from,to);if(!main)return [];
 const routes=[main],pending=new Map(),limit=routeLength(main)*1.8;
 const signature=route=>route.map(roadCityKey).join('|');
 // Yen's loopless paths: branch from previously accepted paths, retaining complete town chains.
 while(routes.length<8){
  const previous=routes.at(-1);
  for(let at=0;at<previous.length-1;at++){
   const root=previous.slice(0,at+1),excluded=new Set();
   for(const route of routes)if(root.every((city,i)=>same(city,route[i])))
    if(route[at+1])excluded.add(edgeKey(roadCityKey(route[at]),roadCityKey(route[at+1])));
   const spur=shortestRoute(roadCityKey(root.at(-1)),to,excluded,new Set(root.slice(0,-1).map(roadCityKey)));
   if(!spur)continue;
   const candidate=[...root.slice(0,-1),...spur],key=signature(candidate);
   if(routeLength(candidate)<=limit&&!routes.some(route=>signature(route)===key))pending.set(key,candidate);
  }
  const next=[...pending.values()].sort((a,b)=>routeLength(a)-routeLength(b))[0];if(!next)break;
  pending.delete(signature(next));routes.push(next);
 }
 const direct=corridors.map(route=>sliceRoute(route,network.get(from).city,network.get(to).city)).filter(route=>route&&routeLength(route)<=limit);
 return [...new Map([...direct,...routes].map(route=>[signature(route),route])).values()].slice(0,8);
}
// Expand sparse saved/AI waypoints on a known axis so towns cannot disappear from the trip.
export function expandRoadRoute(names){
 if(!Array.isArray(names)||!names.length)return [];
 const output=[names[0]];
 for(const name of names.slice(1)){
  const from=roadCityKey(output.at(-1)),to=roadCityKey(name);if(from===to)continue;
  const section=network.has(from)&&network.has(to)?shortestRoute(from,to):null;
  output.push(...(section?section.slice(1,-1):[]),name);
 }
 return output;
}
export function repeatsOutbound(outbound,inbound){
 return outbound.length===inbound.length&&inbound.every((city,index)=>same(city,outbound[outbound.length-1-index]));
}
export function roadRouteOptions(origin,destination){
 const from=roadCityKey(origin),to=roadCityKey(destination);
 return network.has(from)&&network.has(to)?routesBetween(from,to):[];
}
export function chooseRoadStops({origin,destination,start,end,tripType,stopCount,returnMode,autoRoute}){
 const days=(Date.parse(end)-Date.parse(start))/86400000+1;
 if(!locationKey(origin)||!locationKey(destination)||same(origin,destination)||!Number.isInteger(days)||days<1||days>30)return {status:'missing'};
 const from=roadCityKey(origin),to=roadCityKey(destination);
 const unlisted=[origin,destination].filter(city=>!network.has(roadCityKey(city)));
 if(unlisted.length)return {status:'unsupported',unlisted};
 const routes=routesBetween(from,to);
 if(!routes.length)return {status:'unsupported',unlisted:[]};
 const round=tripType==='round',different=round&&returnMode==='different';
 const capacity=Math.max(...routes.map(route=>route.length-2));
 const requested=stopCount==='3+'?Math.max(3,capacity):Number(stopCount)||2;
 if(different&&!capacity)return {status:'short'};
 const options=[];
 for(const route of routes){
  const outbound=pickStops(route,Math.min(requested,capacity));
  if(!different){
   options.push({outbound,inbound:round?[...outbound].reverse():[],routeStops:route.length-2,via:route});
   continue;
  }
  for(const alternate of routes){
   if(alternate===route)continue;
   const inbound=pickStops([...alternate].reverse(),Math.min(requested,capacity),outbound);
   if(!inbound.length||repeatsOutbound(outbound,inbound))continue;
   const variety=inbound.filter(city=>!outbound.some(stop=>same(city,stop))).length;
   options.push({outbound,inbound,routeStops:route.length-2,variety,via:route,returnVia:[...alternate].reverse()});
  }
 }
 if(!options.length)return {status:'no-alternative'};
 if(different)options.sort((a,b)=>b.variety-a.variety);
 const unique=[...new Map(options.map(option=>[JSON.stringify([option.outbound,option.inbound]),option])).values()].slice(0,6);
 return {status:'ready',...(unique[Number(autoRoute)]??unique[0]),options:unique,capacity,requested,different};
}
