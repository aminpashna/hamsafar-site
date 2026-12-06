import {normalize,parsePrompt} from './planner.mjs';

const rules={
 pace:[[/سبک|آرام|دیر راه/,'light','برنامهٔ سبک'],[/پرگردش|فشرده/,'full','برنامهٔ پرگردش'],[/متعادل/,'balanced','برنامهٔ متعادل']],
 lodging:[[/بوم.?گردی/,'بوم‌گردی','بوم‌گردی'],[/هتل/,'هتل','هتل'],[/ویلا/,'ویلا','ویلا']],
 party:[[/سالمند/,'همراه سالمند','همراه سالمند'],[/کودک|بچه/,'خانواده با کودک','خانواده با کودک']],
 food:[[/غذای محلی/,'غذای محلی','غذای محلی'],[/پیک.?نیک|غذای خانگی/,'غذای خانگی و پیک‌نیک','پیک‌نیک'],[/رستوران/,'رستوران','رستوران'],[/فست.?فود/,'فست‌فود','فست‌فود']]
};
export function priorityOptions(value='',labels=[]){
 const options={};
 for(const line of value.split('\n')){
  const text=normalize(line);
  const {budget}=parsePrompt(text).options;
  if(budget){options.budget=budget;labels.push('بودجهٔ '+budget+' میلیون تومان');}
  for(const [field,choices] of Object.entries(rules)){
   const choice=choices.find(([pattern])=>pattern.test(text));
   if(choice){options[field]=choice[1];labels.push(choice[2]);}
  }
 }
 return options;
}
export function setupTripChat(form){
 const get=id=>document.getElementById(id);
 const toggle=get('plan-chat-toggle'),chat=get('plan-chat'),message=get('plan-chat-message');
 const log=get('plan-chat-log'),notes=form.elements.priorityNotes;
 function append(who,text){
  const item=document.createElement('li');
  item.textContent=who+' — '+text;
  log.append(item);
  log.scrollTop=log.scrollHeight;
 }
 toggle.addEventListener('click',()=>{
  chat.hidden=!chat.hidden;
  toggle.setAttribute('aria-expanded',String(!chat.hidden));
  if(!chat.hidden){
   if(!log.children.length)append('همسفر','برای این سفر چه چیزی برات مهم‌تره؟ از همراهان، بودجه، اقامت یا ریتم سفر بگو.');
   message.focus();
  }
 });
 function send(){
  const text=message.value.trim();
  if(!text)return;
  const next=[notes.value.trim(),text].filter(Boolean).join('\n');
  if(next.length>notes.maxLength){append('همسفر','جای یادداشت‌ها پر شده. بخشی از خواسته‌های قبلی را کوتاه کن.');return;}
  notes.value=next;message.value='';
  const recognized=[];
  priorityOptions(text,recognized);
  append('تو',text);
  append('همسفر',recognized.length?'این گزینه‌ها در اولویت قرار گرفتند: '+recognized.join('، ')+'‌. خواستهٔ دیگری داری؟':'در خواسته‌های سفر اضافه شد. این مورد به‌صورت یادداشت به برنامه می‌رود. مورد دیگری هست؟');
  message.focus();
 }
 get('plan-chat-send').addEventListener('click',send);
 message.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();send();}});
}
