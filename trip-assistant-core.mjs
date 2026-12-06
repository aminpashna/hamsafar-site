import {attachmentName} from './assistant-attachments-core.mjs';
export function assistantContext(days,budget,{title='',travelers=null,party=''}={}){
 return {title:String(title).slice(0,160),budget:Number(budget)||null,travelers:Number.isInteger(Number(travelers))&&Number(travelers)>0?Number(travelers):null,party:String(party).slice(0,80),days:days.slice(0,30).map(({day,entries})=>({date:day.date,city:day.city,from:day.from??'',stops:entries.slice(0,15).map(entry=>({title:entry.title,kind:entry.kind??'',minutes:Number.isFinite(entry.length)?entry.length:null,time:Number.isInteger(entry.minute)&&entry.minute>=0&&entry.minute<1440?String(Math.floor(entry.minute/60)).padStart(2,'0')+':'+String(entry.minute%60).padStart(2,'0'):''}))}))};
}
export function assistantHistory(value){
 if(!Array.isArray(value))return [];
 return value.filter(item=>item&&['user','assistant'].includes(item.role)&&typeof item.content==='string'&&item.content.trim()).slice(-12).map(item=>({role:item.role,content:item.content.slice(0,4000),...(item.source?{source:item.source}:{}),...(item.role==='assistant'&&assistantPlaces(item.places).length?{places:assistantPlaces(item.places)}:{}),...(Array.isArray(item.attachments)&&item.attachments.length?{attachments:item.attachments.slice(0,3).filter(f=>typeof f?.name==='string').map(f=>({name:attachmentName(f.name),type:String(f.type??'').slice(0,60)}))}:{})}));
}
export function assistantPlaces(value){
 return Array.isArray(value)?value.slice(0,3).filter(p=>p&&typeof p.name==='string'&&p.name.trim()&&typeof p.city==='string'&&p.city.trim()&&['restaurant','lodging','cafe','fuel','parking','medical','sights'].includes(p.category)).map(p=>({name:p.name.trim().slice(0,120),city:p.city.trim().slice(0,90),category:p.category})):[];
}
export function assistantWireHistory(value){
 const result=[];let size=0;
 for(const item of assistantHistory(value).reverse()){if(size+item.content.length>17000)break;result.unshift({role:item.role,content:item.content});size+=item.content.length;}
 return result;
}
export const assistantStorageKey=(user,trip)=>user&&trip?'hamsafar-trip-conversation-v2:'+encodeURIComponent(user)+':'+encodeURIComponent(trip):null;
