import {mapsAPI,googlePlaceLink,googlePlaceReference,googleSearchFallback} from './google-maps-client.mjs';
import {itineraryPlaceContext} from './itinerary-places.mjs';
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const requests=new Map();
export function fallbackSearch(entry,day){
 const {city,category,center,label}=itineraryPlaceContext(entry,day);
 return {city,category,label,query:(category==='lodging'?'اقامتگاه':'رستوران')+' در '+city,...(center?{center}:{}),radius:10000};
}
export async function fallbackSuggestions(entry,day,api=mapsAPI){
 const {city,label,...query}=fallbackSearch(entry,day);
 const result=await api('places',query);
 return (result.places??[]).filter(p=>p.id&&p.name).slice(0,2);
}
function suggestions(entry,day){
 const key=JSON.stringify(fallbackSearch(entry,day)),existing=requests.get(key);
 if(existing&&Date.now()-existing.created<60000)return existing.task;
 const task=fallbackSuggestions(entry,day);requests.set(key,{created:Date.now(),task});
 if(requests.size>40)requests.delete(requests.keys().next().value);
 return task;
}
export function mountVenueFallback(target,entry,day,{onChoose}={}){
 const context=fallbackSearch(entry,day),box=node('div','','venue-google-fallback');
 box.append(node('small',context.category==='lodging'&&entry.choices?.length?'پیشنهاد برنامه‌ریز · قیمت و رزرو را جداگانه بررسی کن.':'پیشنهاد از گوگل و نقشه · رزرو داخلی همسفر برای این توقف فعال نیست.'));
 const direct=node('a','دیدن رستوران‌های '+context.city+' در گوگل');direct.textContent=context.category==='lodging'?'دیدن اقامتگاه‌های '+context.city+' در گوگل':direct.textContent;
 direct.href=googleSearchFallback({category:context.category==='lodging'?'اقامتگاه':'رستوران',city:context.city});direct.target='_blank';direct.rel='noopener';box.append(direct);target.append(box);
 // Named proposals already have their own map action; selected IDs are resolved on demand.
 if(entry.googlePlaceId||entry.choices?.length)return;
 const list=node('div','','venue-google-suggestions'),status=node('small','در حال دریافت پیشنهادهای گوگل…');list.append(status);box.append(list);
 async function load(){
  try{
   const places=await suggestions(entry,day);if(!box.isConnected)return;
   list.replaceChildren();if(!places.length){list.append(node('small','پیشنهاد دیگری دریافت نشد؛ نتیجه‌های بیشتر را در گوگل ببین.'));return;}
   for(const place of places){const card=node('div','','venue-google-suggestion'),a=node('a',place.name);a.href=googlePlaceLink(place.id);a.target='_blank';a.rel='noopener';card.append(a);if(place.address)card.append(node('small',place.address));
    if(onChoose){const choose=node('button','انتخاب برای '+context.label);choose.type='button';choose.addEventListener('click',async()=>{choose.disabled=true;try{await onChoose(googlePlaceReference({id:place.id,label:context.label+' انتخابی من',kind:entry.kind}));}catch(e){status.textContent=e.message;card.append(status);choose.disabled=false;}});card.append(choose);}
    card.append(node('small','Google Maps · رزرو از طریق ارائه‌دهنده'));list.append(card);
   }
  }catch{if(box.isConnected)status.textContent='پیشنهادهای تازه فعلاً درون برنامه در دسترس نیست؛ نتیجه‌ها را در گوگل ببین.';}
 }
 if(typeof IntersectionObserver==='function'){const observer=new IntersectionObserver(rows=>{if(!box.isConnected){observer.disconnect();return;}if(rows.some(row=>row.isIntersecting)){observer.disconnect();void load();}},{rootMargin:'200px'});observer.observe(box);}
 else queueMicrotask(()=>void load());
}
