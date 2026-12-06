// Only activity/place substitutions are accepted. Travel legs, dates, clocks and bookings are anchors.
const alternativeText=(value,max=180)=>typeof value==='string'?value.trim().slice(0,max):'';
const alternativeKey=value=>alternativeText(value).replace(/[\s‌]/g,'').replaceAll('ي','ی').replaceAll('ك','ک').toLowerCase();
const alternativePlaceKey=(value,city)=>alternativeKey(value).replaceAll(alternativeKey(city),'').replace(/[،,؛:()\-]/g,'');
export function alternativeEditable(entry){return !entry.leg&&!entry.routeNodeId&&!entry.reservationId&&!entry.reservationCode&&['visit','rest','meal','stay'].includes(entry.kind);}
export function alternativeContext(snapshot,days){
 return {title:alternativeText(snapshot.title),preferences:Object.fromEntries(['origin','destination','travelers','party','budget','hours','food','lodging','notes','priorityNotes','pace'].map(key=>[key,alternativeText(snapshot.data?.[key]??snapshot.input?.[key]??snapshot[key],650)])),days:days.map(({day,entries})=>({date:day.date,city:alternativeText(day.city,100),from:alternativeText(day.from,100),slots:entries.map((entry,index)=>({index,kind:entry.kind,editable:alternativeEditable(entry),title:alternativeText(entry.title),place:alternativeText(entry.map||entry.title),city:alternativeText(entry.placeCity||day.city,100),minute:entry.minute??null,length:entry.length??null,note:alternativeText(entry.manualNote,500)}))}))};
}
export function normalizeAlternativeProposals(raw,context){
 const result=[],seen=new Set();
 for(const item of Array.isArray(raw)?raw:[]){
  if(!Array.isArray(item?.changes)||!item.changes.length||item.changes.length>120)continue;
  const changes=[],slots=new Set();let valid=true;
  for(const change of item.changes){
   const day=change?.day,index=change?.index,slot=context.days[day]?.slots[index],title=alternativeText(change?.title),place=alternativeText(change?.place),kind=change?.kind;
   const id=day+':'+index;
   if(!Number.isInteger(day)||!Number.isInteger(index)||!slot?.editable||slots.has(id)||!title||!place||!['visit','rest','meal','stay'].includes(kind)||(kind!==slot.kind&&!(['visit','rest'].includes(kind)&&['visit','rest'].includes(slot.kind)))||kind===slot.kind&&[slot.place,slot.title].some(old=>alternativePlaceKey(place,slot.city)===alternativePlaceKey(old,slot.city))){valid=false;break;}
   slots.add(id);changes.push({day,index,title,place,kind});
  }
  if(!valid)continue;
  changes.sort((a,b)=>a.day-b.day||a.index-b.index);
  const signature=JSON.stringify(changes.map(c=>[c.day,c.index,c.kind,alternativeKey(c.place)]));
  if(seen.has(signature))continue;seen.add(signature);
  result.push({title:alternativeText(item.title,100)||'برنامهٔ جایگزین',summary:alternativeText(item.summary,650),changes});
  if(result.length===3)break;
 }
 return result;
}
