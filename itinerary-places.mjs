import {mappedStayURL} from './planner-stays.mjs';
import {cityPoint} from './map-data.mjs';
import {venueById,venueURL} from './venue-catalog.mjs';

const text=value=>typeof value==='string'?value.trim():'';
export const placeNameKey=value=>text(value).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200f]/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase();
export function itineraryPlaceContext(entry={},day={}){
 const title=text(entry.title),firstQuery=text(entry.choices?.[0]?.query)||text(entry.map);
 const queryCity=firstQuery.includes('،')?firstQuery.split('،').at(-1).trim():'';
 const city=text(entry.placeCity)||queryCity||text(day.city)||text(entry.city);
 const category=entry.kind==='stay'?'lodging':entry.kind==='meal'?(/کافه|قهوه/.test(title)?'cafe':'restaurant'):/پمپ.?بنزین/.test(title)?'fuel':/پارکینگ/.test(title)?'parking':/داروخانه|درمانگاه|بیمارستان/.test(title)?'medical':'sights';
 const label=entry.kind==='stay'?'اقامت':entry.kind==='meal'?(/صبحانه/.test(title)?'صبحانه':/شام/.test(title)?'شام':'ناهار'):'این توقف';
 return {city,category,label,center:cityPoint(city)};
}
export function itineraryPlaces(entry={},day={}){
 const {city}=itineraryPlaceContext(entry,day);
 if(entry.venueId)return (entry.venueChoices?.length?entry.venueChoices:[entry.venueId]).map(venueById).filter(Boolean).map(v=>({venueId:v.id,name:v.name,point:v.point,date:day.date,url:venueURL(v.id,{date:day.date}),demo:true}));
 const qualify=name=>city&&!placeNameKey(name).includes(placeNameKey(city))?name+'، '+city:name;
 if(entry.googlePlaceId)return [{id:entry.googlePlaceId,name:text(entry.title)}];
 if(entry.choices?.length)return entry.choices.slice(0,4).map(choice=>({name:text(choice.name),query:text(choice.query)||qualify(text(choice.name)),...(choice.googlePlaceId?{id:choice.googlePlaceId}:{}),...(choice.point?{point:choice.point}:{}),...(mappedStayURL(choice.stayGuideId)?{url:mappedStayURL(choice.stayGuideId)}:{})})).filter(p=>p.name||p.query||p.id);
 // Older shared plans kept the two names only in the title.
 const choices=/انتخاب (?:بین|میان)\s+(.+)/u.exec(text(entry.title));
 if(choices)return choices[1].split(/\s+یا\s+/u).slice(0,4).map(name=>({name:name.trim(),query:qualify(name.trim())}));
 const name=text(entry.title).replace(/^(?:ناهار|شام|صبحانه|اقامت شب|بازدید)\s*[·:：]\s*/u,'');
 return [{name,query:text(entry.map)||qualify(name),...(entry.point?{point:entry.point}:{})}];
}
export function alternativePlaceOptions(entry,day){
 const context=itineraryPlaceContext(entry,day);
 return {...context,scope:'city',query:'',mode:'alternatives',search:true,exclude:itineraryPlaces(entry,day),replacement:true};
}
export function otherPlaces(places,exclude=[]){
 const ids=new Set(exclude.map(p=>p.id).filter(Boolean)),names=new Set(exclude.map(p=>placeNameKey(p.name)).filter(Boolean));
 return places.filter(p=>!ids.has(p.id)&&!names.has(placeNameKey(p.name)));
}
export function matchItineraryPlace(proposal,places){
 const name=placeNameKey(proposal.name);
 const exact=places.find(p=>name&&placeNameKey(p.name)===name);
 if(exact)return exact;
 const words=name.split(' ').filter(w=>w.length>2&&!['رستوران','اقامتگاه','هتل','سنتی','کبابی'].includes(w));
 const ranked=places.map(p=>({p,score:words.filter(w=>placeNameKey(p.name).includes(w)).length/Math.max(1,words.length)})).sort((a,b)=>b.score-a.score);
 return ranked[0]?.score>=0.6?ranked[0].p:null;
}
