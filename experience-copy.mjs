// Personal itinerary copies never mutate a published experience.
import {tripRequest} from './trip-request.mjs';
const key='hamsafar-experience-copies-v1';
export function normalizeExperience(item){
 if(!item||!Array.isArray(item.days)||!item.days.length)throw Error('برنامهٔ این سفر در دسترس نیست.');
 return {...item,days:item.days.map(day=>Array.isArray(day)?day.map(String):[])};
}
export function validateExperience(item){
 if(!item?.title?.trim()||!item?.place?.trim())throw Error('عنوان و مقصد سفر را وارد کن.');
 if(!Array.isArray(item.days)||!item.days.length||item.days.length>30||item.days.some(day=>!Array.isArray(day)||!day.length||day.length>50||day.some(stop=>typeof stop!=='string'||!stop.split('|')[0].trim()||stop.length>500)))throw Error('هر روز باید دست‌کم یک مکان و حداکثر ۵۰ مکان داشته باشد.');
 return item;
}
export function addExperienceStop(item,day,place,note=''){
 if(!item.days[day])throw Error('روز سفر معتبر نیست.');
 const title=String(place).trim(),details=String(note).trim();
 if(!title||title.includes('|')||title.length>180||details.length>240)throw Error('نام مکان معتبر و توضیح کوتاه وارد کن.');
 const copy=normalizeExperience(item);copy.days[day].push(title+(details?' | '+details:''));return validateExperience(copy);
}
export function removeExperienceStop(item,day,index){
 if(!item.days[day]||index<0||index>=item.days[day].length)throw Error('این مکان در برنامه نیست.');
 if(item.days[day].length===1)throw Error('آخرین مکان روز را نمی‌توان حذف کرد؛ اول مکان جایگزین را اضافه کن.');
 const copy=normalizeExperience(item);copy.days[day].splice(index,1);return copy;
}
export function readExperienceCopy(id,sourceId){
 try{const copy=JSON.parse(localStorage.getItem(key)||'{}')[id];if(copy?.sourceId===sourceId)return {...copy,item:validateExperience(normalizeExperience(copy.item))};}catch{}
 return null;
}
export function saveExperienceCopy(id,sourceId,item){
 validateExperience(item);
 let copies={};try{copies=JSON.parse(localStorage.getItem(key)||'{}');}catch{}
 const copy={id,sourceId,item:normalizeExperience(item),updated:Date.now()};
 copies[id]=copy;
 const retained=Object.values(copies).sort((a,b)=>b.updated-a.updated).slice(0,100);
 localStorage.setItem(key,JSON.stringify(Object.fromEntries(retained.map(entry=>[entry.id,entry]))));return copy;
}
export function experienceSession(item,id,{start=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),personal=false}={}){
 validateExperience(item);
 const origin=item.type==='route'?item.origin:item.place;
 const plan=item.days.map((_,index)=>({date:new Date(Date.parse(start+'T00:00:00Z')+index*86400000).toISOString().slice(0,10),from:index===0?origin:item.place,city:item.place}));
 const sharedEntries=item.days.map(day=>day.map(stop=>{const parts=stop.split('|').map(part=>part.trim());return {kind:'visit',title:parts.filter(Boolean).join(' · '),map:item.type==='local'?[parts[0],item.place].filter(Boolean).join('، '):parts[0],minute:null,length:null};}));
 const input={origin,destination:item.place,start:plan[0].date,end:plan.at(-1).date,travelers:'1',destinationDays:String(plan.length),transport:'road',tripType:'oneway',vehicle:'خودروی شخصی',party:'بزرگسال',lodging:item.stay||'هر نوع اقامتگاه'};
 return {id,title:personal?item.title+' · نسخهٔ من':item.title,input,data:input,request:tripRequest(input),plan,sharedEntries,road:true,budget:0,experienceOuting:true,experienceSource:item.id};
}
