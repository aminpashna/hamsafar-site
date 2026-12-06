export const notificationDefaults={reminders:true,changes:true,messages:true,quiet:false,quietFrom:22,quietTo:7,trips:{}};
const categories=['reminders','changes','messages'];
export function cleanNotificationSettings(value={}){
 const next={...notificationDefaults,trips:{}};
 for(const key of [...categories,'quiet'])if(typeof value?.[key]==='boolean')next[key]=value[key];
 for(const key of ['quietFrom','quietTo'])if(Number.isInteger(value?.[key])&&value[key]>=0&&value[key]<24)next[key]=value[key];
 for(const [id,entry] of Object.entries(value?.trips??{}).slice(0,150))if(/^[a-zA-Z0-9:-]{1,100}$/.test(id)&&entry&&typeof entry==='object'){
  next.trips[id]={};for(const category of categories)if(typeof entry[category]==='boolean')next.trips[id][category]=entry[category];
 }
 return next;
}
export function notificationAllowed(settings,category,trip){return settings[category]!==false&&settings.trips?.[trip]?.[category]!==false;}
export function safeNotificationHref(href){return typeof href==='string'&&/^\/(?:\?(?:[^\\]*)|(?:index\.html|group-trip\.html|trip-chat\.html|notifications\.html)(?:[?#][^\\]*)?)?$/.test(href)&&!/[\r\n]/.test(href)?href:'/notifications.html';}
export function quietNotificationHour(settings,date=new Date()){
 if(!settings.quiet||settings.quietFrom===settings.quietTo)return false;
 const hour=date.getHours();return settings.quietFrom<settings.quietTo?hour>=settings.quietFrom&&hour<settings.quietTo:hour>=settings.quietFrom||hour<settings.quietTo;
}
export function tripStartTime(date,time){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date??'')||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time??''))return null;
 const stamp=new Date(date+'T'+time+':00');
 if(!Number.isFinite(+stamp)||stamp.getFullYear()!==Number(date.slice(0,4))||stamp.getMonth()+1!==Number(date.slice(5,7))||stamp.getDate()!==Number(date.slice(8,10)))return null;
 return +stamp;
}
export function localNotificationTrips(plans=[]){
 return plans.filter(plan=>plan.id&&!plan.cancelled).map(plan=>{
  const days=Array.isArray(plan.days)?plan.days:Array.isArray(plan.plan)?plan.plan.map((day,i)=>({day,entries:plan.sharedEntries?.[i]??[]})):[];
  const entries=days.flatMap(item=>(Array.isArray(item?.entries)?item.entries:[]).filter(entry=>Number.isInteger(entry?.minute)&&entry.minute>=0&&entry.minute<1440).map(entry=>({date:item.day?.date,time:String(Math.floor(entry.minute/60)).padStart(2,'0')+':'+String(entry.minute%60).padStart(2,'0')})));
  entries.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  return {id:plan.groupId??'local:'+plan.id,title:plan.title??'سفر من',start:entries[0]??null,href:'/?resume='+encodeURIComponent(plan.id),local:true};
 });
}
export function tripReminderItems(trips,settings,now=Date.now()){
 const items=[];
 for(const trip of trips){
  if(trip.closed||!notificationAllowed(settings,'reminders',trip.id))continue;
  const start=tripStartTime(trip.start?.date,trip.start?.time);if(start===null||start<=now)continue;
  for(const [type,delta,title] of [['day',86400000,'یادآوری سفر فردا'],['departure',1800000,'نزدیک زمان حرکت']]){
   const at=start-delta;if(at<now-300000)continue;
   items.push({id:'reminder:'+trip.id+':'+type+':'+start,trip:trip.id,category:'reminders',date:trip.start.date,time:trip.start.time,lead:delta,title:title+' · '+trip.title,body:type==='day'?'برنامه و وسایل سفرت را مرور کن.':'برنامهٔ حرکتت را بررسی کن؛ زمان برنامه‌ریزی‌شده '+trip.start.time+' است.',href:safeNotificationHref(trip.href??'/group-trip.html?trip='+trip.id),at,expires:start});
  }
 }
 return items.sort((a,b)=>a.at-b.at).slice(0,100);
}
export function notificationFeedEvents(previous,feed,settings,now=Date.now()){
 const reset=!previous||previous.user!==feed.user;
 const before=reset?{}:previous.revisions??{},known=new Set(reset?[]:previous.messages??[]),events=[];
 for(const trip of feed.trips??[])if(!reset&&before[trip.id]&&before[trip.id]!==trip.revision&&!trip.organizer&&notificationAllowed(settings,'changes',trip.id))events.push({id:'change:'+trip.id+':'+trip.revision,trip:trip.id,category:'changes',at:now,title:'برنامهٔ سفر تغییر کرد · '+trip.title,body:trip.closed?'برگزارکننده این سفر را پایان داده است.':'برنامه یا قرار گروه به‌روز شده؛ پیش از حرکت جزئیات را ببین.',href:'/group-trip.html?trip='+trip.id});
 for(const message of feed.messages??[])if(notificationAllowed(settings,'messages',message.trip))events.push({...message,href:safeNotificationHref(message.href),quiet:reset||known.has(message.id)});
 return {reset,events:events.filter(event=>event.category!=='messages'||!known.has(event.id)),snapshot:{user:feed.user,revisions:Object.fromEntries((feed.trips??[]).map(trip=>[trip.id,trip.revision])),messages:[...new Set([...(reset?[]:previous.messages??[]),...(feed.messages??[]).map(message=>message.id)])].slice(-500)}};
}
