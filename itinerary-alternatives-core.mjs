import {beginItineraryEdit,finishItineraryEdit,setEditPlace} from './itinerary-editor-core.mjs';
import {alternativeContext,normalizeAlternativeProposals} from './itinerary-alternatives-model.mjs';
export function applyItineraryAlternative(snapshot,days,proposal){
 const checked=normalizeAlternativeProposals([proposal],alternativeContext(snapshot,days))[0];
 if(!checked)throw Error('این پیشنهاد با برنامهٔ فعلی سازگار نیست؛ دوباره پیشنهاد بگیر.');
 const draft=beginItineraryEdit(snapshot,days);
 for(const change of checked.changes){
  const row=draft.days[change.day],entry=row.entries[change.index];
  setEditPlace(entry,{title:change.title,map:change.place,placeCity:entry.placeCity||row.day.city});entry.kind=change.kind;row.routeChanged=true;
 }
 const next=finishItineraryEdit(draft);next.editMethod='ai';return next;
}
