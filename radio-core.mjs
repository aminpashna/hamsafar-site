export function isRadioTravel(entry){
 return Array.isArray(entry?.leg)&&entry.leg.length===2&&entry.leg.every(x=>typeof x==='string'&&x.trim())&&entry.leg[0]!==entry.leg[1]&&!['meal','stay','visit','rest','border','arrival'].includes(entry.kind);
}
export const radioStageKey=(date,dayIndex,stepIndex)=>`${date}/${dayIndex}/${stepIndex}`;
export function stageStopsRadio(scope,step){return !!scope&&(!step?.travel||step.key!==scope.key);}
export function radioQueue(tracks,{kind='all',shuffle=false,random=Math.random}={}){
 const ids=tracks.filter(t=>kind==='all'||t.kind===kind).map(t=>t.id);
 if(shuffle)for(let i=ids.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[ids[i],ids[j]]=[ids[j],ids[i]];}
 return ids;
}
export function cleanRadioPlaylist(value,tracks){
 const valid=new Set(tracks.map(t=>t.id));
 return {...value,name:String(value.name??'').trim().slice(0,80),ids:[...new Set(value.ids??[])].filter(id=>valid.has(id))};
}
export function radioTime(seconds){
 if(!Number.isFinite(seconds)||seconds<0)return '۰:۰۰';
 const n=new Intl.NumberFormat('fa-IR',{minimumIntegerDigits:2,useGrouping:false});
 return new Intl.NumberFormat('fa-IR',{useGrouping:false}).format(Math.floor(seconds/60))+':'+n.format(Math.floor(seconds%60));
}
export function validateRadioFile(file){
 if(!Number.isFinite(file?.size)||file.size<=0||file.size>200*1024*1024)throw Error('فایل صوتی باید خالی نباشد و حداکثر ۲۰۰ مگابایت حجم داشته باشد.');
 if(!String(file.type??'').trim().toLowerCase().startsWith('audio/')&&!/\.(mp3|mpga|m4a|m4b|aac|ogg|oga|opus|wav|flac|webm|weba|amr|3ga|aif|aiff)$/i.test(String(file.name??'').trim()))throw Error('این فایل صوتی نیست یا قالبش پشتیبانی نمی‌شود؛ موسیقی یا پادکست انتخاب کن.');
}
