export const tasteKey='raftani-companion-v1';
export const feedbackKey='hamsafar-taste-feedback-v1';
export const tasteChoices={group:['family','friends','couple','solo'],mood:['any','nature','quiet','history'],days:['1','2'],near:['yes','no'],pace:['light','balanced','full'],transport:['road','plane','train','bus','ferry','mixed'],lodging:['هر نوع اقامتگاه','هتل','بوم‌گردی','ویلا'],party:['بزرگسال','خانواده با کودک','همراه سالمند'],food:['غذای محلی','غذای خانگی و پیک‌نیک','رستوران','فست‌فود']};
export function cleanTaste(value) {
 if(!value||typeof value!=='object'||Array.isArray(value)) return {};
 const result={};
 for(const [key,choices] of Object.entries(tasteChoices)) if(choices.includes(value[key])) result[key]=value[key];
 if(typeof value.name==='string') result.name=value.name.trim().slice(0,45);
 for(const [field,max] of [['travelers',50],['hours',12],['budget',1000000]]) {
  const number=Number(value[field]);
  if(Number.isFinite(number)&&number>0&&number<=max&&(field==='budget'||Number.isInteger(number))) result[field]=String(number);
 }
 return result;
}
export function cleanFeedback(value) {
 return Array.isArray(value)?value.filter(item=>typeof item?.name==='string'&&item.name.length<=80&&[1,-1].includes(item.value)).slice(-50).map(({name,value})=>({name,value})):[];
}
