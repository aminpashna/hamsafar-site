import {discardDemoStay} from './planner-stays.mjs';
// Older shared plans retained only titles/maps, losing the transfer metadata.
// Recover only an unambiguous movement title; never turn an activity into a drive.
export function normalizeTravelEntry(entry){
 if(!entry||typeof entry!=='object')return entry;
 entry=discardDemoStay(entry);
 if(Array.isArray(entry.leg)&&entry.leg.length===2&&entry.leg.every(x=>typeof x==='string'&&x.trim()))return entry;
 if(entry.googlePlaceId||['meal','stay','rest','border','arrival'].includes(entry.kind))return entry;
 const title=String(entry.title??'').trim();
 const match=/^(?:حرکت|ادامهٔ? مسیر|بازگشت) از\s+(.+?)\s+(?:به|تا)\s+(.+?)\s*[.!؟]?$/u.exec(title);
 if(!match||/[·؛،\n]|بازدید|توقف|استراحت|ناهار|صبحانه|شام|گردش|اقامت|رستوران/u.test(match[1]+' '+match[2]))return entry;
 const leg=match.slice(1).map(x=>x.trim());
 if(leg[0]===leg[1]||leg.some(x=>x.length>90))return entry;
 const {map:oldCityMap,...rest}=entry;
 return {...rest,kind:'drive',leg};
}

export function sharedTripEntry(stop){
 const time=/^(\d{1,2}):(\d{2})$/.exec(stop.time??'');
 return normalizeTravelEntry({...stop,kind:stop.kind||'visit',map:stop.map||stop.city,
  minute:time?Number(time[1])*60+Number(time[2]):null,
  length:Number.isFinite(stop.length)?stop.length:null});
}
