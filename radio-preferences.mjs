import {isRadioTravel} from './radio-core.mjs';
const prefix='hamsafar-radio-route-v1:';
const signature=entry=>JSON.stringify([entry.leg,entry.transport||'road']);
export function radioRouteKey(planId,date,entries,index){
 const entry=entries[index];if(!planId||!isRadioTravel(entry))return '';
 const route=signature(entry),occurrence=entries.slice(0,index).filter(e=>isRadioTravel(e)&&signature(e)===route).length;
 // Inserting a meal/visit does not move a saved radio choice onto another leg.
 return JSON.stringify([planId,date,route,occurrence]);
}
function valid(choice){
 if(!choice||typeof choice.name!=='string')return false;
 if(choice.type==='playlist')return typeof choice.playlistId==='string';
 if(choice.type==='track')return typeof choice.trackId==='string';
 if(choice.type==='archive')return typeof choice.episodeId==='string';
 if(choice.type==='auto')return ['all','music','podcast'].includes(choice.kind)&&Array.isArray(choice.ids)&&choice.ids.every(x=>typeof x==='string');
 return choice.type==='live';
}
export function readRadioChoice(key,storage){
 if(!key)return null;
 try{const choice=JSON.parse((storage??globalThis.localStorage).getItem(prefix+key));return valid(choice)?choice:null;}catch{return null;}
}
export function saveRadioChoice(key,choice,storage){
 if(!key||!valid(choice))throw Error('انتخاب رادیوی مسیر معتبر نیست.');
 try{(storage??globalThis.localStorage).setItem(prefix+key,JSON.stringify(choice));}
 catch{throw Error('ذخیرهٔ انتخاب رادیو روی این دستگاه ممکن نشد؛ فضای مرورگر را بررسی کن.');}
}
