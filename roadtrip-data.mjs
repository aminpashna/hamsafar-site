import {isMajorRoadCity} from './map-data.mjs';
import {destinations} from './planner.mjs';

const dayMs = 86400000;
export const styles = [
 {name:'اقتصادی',ratios:[28,32,30,10],note:'سهم بیشتر برای رفت‌وآمد و خوراک'},
 {name:'متعادل',ratios:[23,40,25,12],note:'تقسیم هزینه بین اقامت، خوراک و گردش'},
 {name:'ویژه',ratios:[18,50,20,12],note:'سهم بیشتر برای اقامت'}
];
const guide = {
 'کاشان':{sights:['باغ فین','خانهٔ بروجردی‌ها','بازار سنتی کاشان'],food:'گوشت‌لوبیا'},
 'یزد':{sights:['مجموعهٔ امیرچخماق','باغ دولت‌آباد','مسجد جامع یزد'],food:'آش شولی'},
 'شیراز':{sights:['حافظیه','باغ ارم','بازار وکیل','سعدیه','تخت جمشید'],food:'کلم‌پلو شیرازی و فالوده'},
 'یاسوج':{sights:['آبشار یاسوج','پارک کوهستانی یاسوج'],food:'دمپختک یاسوجی'},
 'اصفهان':{sights:['میدان نقش‌جهان','سی‌وسه‌پل','کاخ چهلستون'],food:'بریانی و خورش ماست'}
};
const sampleMinutes = {'تهران|کاشان':210,'کاشان|یزد':240,'یزد|شیراز':240,'شیراز|یاسوج':210,'یاسوج|اصفهان':240,'اصفهان|تهران':240};
function driveMinutes(from,to) {
 if (from === to) return undefined;
 const sample = sampleMinutes[from+'|'+to] ?? sampleMinutes[to+'|'+from];
 if (sample) return sample;
 if (from === 'تهران' || to === 'تهران') return destinations.find(place=>place.name === (from === 'تهران' ? to : from))?.minutes;
}
function roadDateError(available,required,stay,hours){
 const fa=new Intl.NumberFormat('fa-IR');
 const limit=Number(hours);
 const driving=Number.isFinite(limit)&&limit>0?' و سقف '+fa.format(limit)+' ساعت رانندگی در روز':'';
 return Object.assign(new Error('بازه‌ای که انتخاب کردی '+fa.format(available)+' روز است. با '+fa.format(stay)+' روز در مقصد'+driving+
  '، این برنامه '+fa.format(required)+' روز لازم دارد. تاریخ پایان را دست‌کم '+fa.format(required-available)+' روز جلو ببر یا تعداد روزهای مقصد را تغییر بده.'),
 {field:'end'});
}
function roadDays(input,count,stay){
 if(input.routeDays){
  const {outbound,inbound}=input.routeDays;
  const cap=Number(input.hours)*60;
  const driving=row=>row.legs.reduce((sum,leg)=>sum+(leg.type==='drive'?leg.minutes:0),0);
  if([...outbound,...inbound].some(row=>driving(row)>cap))throw new Error('سقف رانندگی روزانه در مسیر رعایت نشده است.');
  const sameDay=count===1&&stay===1&&outbound.length===1&&inbound.length===1&&driving(outbound[0])+driving(inbound[0])<=cap;
  const rows=[...outbound.map((row,index)=>({...row,transitOnly:index<outbound.length-1})),
   ...Array.from({length:stay-1},()=>({from:input.destination,city:input.destination})),
   ...(sameDay?[]:inbound.map((row,index)=>({...row,transitOnly:true,finishing:index===inbound.length-1})))];
  if(sameDay){rows[0].returnTo=input.origin;rows[0].returnLegs=inbound[0].legs;}
  if(rows.length>count)throw roadDateError(count,rows.length,stay,input.hours);
  const visited=new Set();
  let spare=count-rows.length;
  const expanded=rows.flatMap(row=>{
   if(!spare||!row.transitOnly||row.finishing||!isMajorRoadCity(row.city)||visited.has(row.city))return [row];
   visited.add(row.city);
   spare--;
   return [row,{from:row.city,city:row.city}];
  });
  return expanded.map((row,index)=>({...row,night:index<expanded.length-1,date:new Date(Date.parse(input.start)+index*dayMs).toISOString().slice(0,10)}));
 }
 const round=input.tripType==='round';
 const sameDay=round&&count===1&&stay===1;
 const back=round?(input.inbound.length?input.inbound:[...input.outbound].reverse()):[];
 const extra=count-stay-Number(round&&!sameDay);
 if(extra<0){
  const minimum=stay+Number(round);
  throw new Error('برای '+new Intl.NumberFormat('fa-IR').format(stay)+' روز در مقصد'+(round?' و یک روز برگشت':'')+'، دست‌کم '+new Intl.NumberFormat('fa-IR').format(minimum)+' روز لازم است. تاریخ پایان را جلو ببر یا تعداد روزهای مقصد را کمتر کن.');
 }
 const routes=[[input.origin,...input.outbound,input.destination],[input.destination,...back,input.origin]];
 const overnight=routes.map(()=>new Set());
 const selected=[input.overnight?.outbound,input.overnight?.inbound];
 const overnightDays=input.overnight
  ? selected.reduce((total,places,direction)=>{
   if(direction===1&&!round)return total;
   for(const [index,city] of routes[direction].entries()){
    if(index>0&&index<routes[direction].length-1&&places?.includes(city))overnight[direction].add(index);
   }
   return total+overnight[direction].size;
  },0)
  : Math.min(extra,input.outbound.length+back.length);
 if(overnightDays>extra)throw roadDateError(count,count+overnightDays-extra,stay,input.hours);
 for(let day=0;!input.overnight&&day<overnightDays;day++){
  let best;
  routes.forEach((route,direction)=>{
   if(direction===1&&!round)return;
   const boundaries=[0,...[...overnight[direction]].sort((a,b)=>a-b),route.length-1];
   for(let i=1;i<boundaries.length;i++){
    const first=boundaries[i-1],last=boundaries[i];
    if(last-first<2)continue;
    const lengths=route.slice(first,last).map((city,j)=>driveMinutes(city,route[first+j+1])??90);
    const total=lengths.reduce((sum,length)=>sum+length,0);
    let elapsed=0;
    for(let stop=first+1;stop<last;stop++){
     elapsed+=lengths[stop-first-1];
     const score=total-Math.abs(total/2-elapsed);
     if(!best||score>best.score)best={direction,stop,score};
    }
   }
  });
  overnight[best.direction].add(best.stop);
 }
 const segments=(route,ends)=>{
  let from=0;
  return [...ends,route.length-1].sort((a,b)=>a-b).map(end=>{
   const places=route.slice(from,end+1);
   from=end;
   return {from:places[0],city:places.at(-1),legs:places.slice(1).map((city,index)=>({
    from:places[index],to:city,minutes:driveMinutes(places[index],city)
   }))};
  });
 };
 const outward=segments(routes[0],overnight[0]);
 const home=round?segments(routes[1],overnight[1]):[];
 const rows=[...outward,...Array.from({length:stay-1},()=>({from:input.destination,city:input.destination})),...(sameDay?[]:home)];
 if(sameDay){rows[0].returnTo=input.origin;rows[0].returnLegs=home[0].legs;}
 return rows.map((row,index)=>({...row,night:!row.reserve&&row!==home.at(-1)&&index<rows.length-1,finishing:round&&!sameDay&&row===home.at(-1),
  food:guide[row.city]?.food,date:new Date(Date.parse(input.start)+index*dayMs).toISOString().slice(0,10)}));
}

export function buildTrip(input) {
 const count = Math.round((Date.parse(input.end)-Date.parse(input.start))/dayMs)+1;
 const returnStops = input.tripType === 'round'
  ? [...(input.inbound.length ? input.inbound : [...input.outbound].reverse()),input.origin] : [];
 const chosen=input.destinationDays===undefined?null:Number(input.destinationDays);
 if(chosen!==null&&(!Number.isInteger(chosen)||chosen<1||chosen>30)) throw new Error('تعداد روزهای اقامت در مقصد اصلی را انتخاب کن.');
 if(chosen!==null&&input.transport==='road'&&!input.readyPackage&&Number.isInteger(count)&&count>=1&&count<=30) return roadDays(input,count,chosen);
 if (count === 1 && (chosen===null||chosen===1) && input.tripType === 'round' && !input.outbound.length && !input.inbound.length) {
  const {origin,destination,start} = input;
  const activity = guide[destination]?.sights[0];
  return [{from:origin,city:destination,date:start,night:false,returnTo:origin,
   activity:activity ? 'بازدید پیشنهادی از '+activity+' و بازگشت به مبدأ' : 'گشت، استراحت و بازگشت به مبدأ',
   food:guide[destination]?.food,minutes:driveMinutes(origin,destination),returnMinutes:driveMinutes(destination,origin)}];
 }
 const minimum = input.outbound.length+1+returnStops.length;
 if (!Number.isInteger(count) || count < 1 || count > 30) throw new Error('بازهٔ سفر باید بین یک تا ۳۰ روز باشد.');
 if (count < minimum) throw new Error('این مسیر حداقل ' + new Intl.NumberFormat('fa-IR').format(minimum) + ' روز می‌خواهد. تاریخ پایان را تغییر بده یا توقفی را حذف کن.');
 const stay = count-minimum;
 if(chosen!==null&&chosen!==stay+1){
  const required=minimum+chosen-1;
  throw new Error('با تعداد روزهای انتخاب‌شده در مقصد و توقف‌های مسیر، طول سفر باید '+new Intl.NumberFormat('fa-IR').format(required)+' روز باشد. تاریخ پایان، توقف‌ها یا تعداد روزهای مقصد را تغییر بده.');
 }
 const stops = [...input.outbound,...Array(stay+1).fill(input.destination),...returnStops];
 let previous = input.origin;
 return stops.map((city,index) => {
  const from = previous;
  previous = city;
  const inDestination = index >= input.outbound.length && index <= input.outbound.length+stay;
  const finishing = index === stops.length-1;
  const sights = guide[city]?.sights ?? [];
  const sightIndex = inDestination ? index-input.outbound.length : 0;
  const activity = finishing && input.tripType === 'round'
   ? 'بازگشت به مبدأ و پایان سفر'
   : sights.length ? 'بازدید پیشنهادی از ' + sights[sightIndex%sights.length] : 'زمان آزاد برای گشت و استراحت';
  return {from,city,activity,food:guide[city]?.food,minutes:driveMinutes(from,city),finishing:finishing && input.tripType === 'round',
   date:new Date(Date.parse(input.start)+index*dayMs).toISOString().slice(0,10),
   night:!finishing};
 });
}

export function splitBudget(value,ratios,hasNights) {
 const total = Math.round(value*100);
 const shares = hasNights ? ratios : [ratios[0]+Math.floor(ratios[1]/2),0,ratios[2]+Math.ceil(ratios[1]/2),ratios[3]];
 const result = shares.map(ratio => Math.floor(total*ratio/100));
 result[2] += total-result.reduce((sum,part)=>sum+part,0);
 return result.map(amount=>amount/100);
}
