const weights={
 balanced:[.20,.20,.24,.16,.10,.10],
 fresh:[.10,.10,.38,.22,.15,.05],
 saving:[.15,.45,.17,.10,.08,.05],
 quick:[.45,.10,.18,.10,.12,.05],
 scenic:[.12,.12,.18,.10,.08,.40]
};
const bound=value=>Math.min(100,Math.max(0,value));
const minutes=value=>{
 const [hour,minute]=value.split(':').map(Number);
 return hour*60+minute;
};

export function compareTravel(options,profile){
 const ranked=[],excluded=[];
 const budget=profile.budget;
 const importance=weights[profile.priority]??weights.balanced;
 for(const option of options){
  const {hours,cost,changes,driving,buffer,comfort}=option;
  const departure=minutes(option.departure||profile.departure);
  const arrival=departure+Math.round(hours*60);
  const arrivalClock=arrival%1440;
  const reasons=[];
  if(budget>0&&cost>budget)reasons.push('بیشتر از بودجهٔ گروه');
  if(profile.drivingCap>0&&driving>profile.drivingCap)reasons.push('بیشتر از سقف رانندگی روزانه');
  if(profile.deadline&&arrival>minutes(profile.deadline))reasons.push('رسیدن بعد از مهلت همان روز');
  if(reasons.length){excluded.push({...option,reasons});continue;}
  const night=(departure<360?15:0)+(arrivalClock>=1320||arrivalClock<360?15:0);
  const groupLoad=profile.party==='بزرگسال'?0:changes*5;
  const physical=bound(hours*5+driving*6+night+groupLoad);
  const mental=bound(changes*14+driving*3+(5-comfort)*12+(changes&&buffer<45?12:0));
  const risk=bound(changes*7+(changes?Math.max(0,60-buffer)*1.2:0));
  const metrics=[bound(hours*8),budget>0?bound(cost/budget*100):0,physical,mental,risk,(comfort-1)*25];
  const score=100-metrics.reduce((sum,value,index)=>sum+importance[index]*(index===5?100-value:value),0);
  ranked.push({...option,arrival,physical,mental,risk,score});
 }
 return {ranked:ranked.sort((a,b)=>b.score-a.score),excluded};
}

const comparison=globalThis.document?.getElementById('travel-comparison');
if(comparison){
 const form=document.getElementById('road-form');
 const rows=comparison.querySelector('[data-options]');
 const result=comparison.querySelector('[data-result]');
 const number=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1});
 const modes=['خودروی شخصی','هواپیما','قطار','ترکیبی'];
 for(const mode of modes){
  const row=document.createElement('fieldset');
  row.innerHTML=`<legend>${mode}</legend><div class="fields">
   <label>ساعت حرکت این گزینه (اختیاری)<input data-departure type="time"></label>
   <label>زمان در‌به‌در (ساعت)<input data-hours type="number" min="0.1" max="168" step="any"></label>
   <label>هزینهٔ کل گروه (میلیون تومان)<input data-cost type="number" min="0" step="any"></label>
   <label>رضایت از این شیوه (۱ تا ۵)<input data-comfort type="number" min="1" max="5" value="3"></label>
   ${mode==='ترکیبی'?'<label>جزئیات (مثلاً قطار تا قم + خودرو)<input data-description maxlength="100"></label><label>تعداد تعویض وسیله<input data-changes type="number" min="1" max="20" value="1"></label><label>کمترین حاشیهٔ تعویض (دقیقه)<input data-buffer type="number" min="0" max="1440" value="60"></label>':''}
   ${mode==='خودروی شخصی'||mode==='ترکیبی'?'<label>بیشترین رانندگی یک نفر در یک روز (ساعت)<input data-driving type="number" min="0" max="24" step="any"></label>':''}
  </div>`;
  row.dataset.mode=mode;
  rows.append(row);
 }
 comparison.querySelector('button').addEventListener('click',()=>{
  const value=(root,key)=>root.querySelector('[data-'+key+']')?.value??'';
  const add=(tag,message,parent=result)=>{
   const node=document.createElement(tag);
   node.textContent=message;
   parent.append(node);
   return node;
  };
  result.replaceChildren();
  const origin=form.elements.origin.value.trim(),destination=form.elements.destination.value.trim();
  const departure=form.elements.departure.value;
  if(!origin||!destination||!departure){
   add('p','مبدأ، مقصد و ساعت شروع را در فرم سفر وارد کن.');
   return;
  }
  const options=[];
  for(const row of rows.children){
   const hours=value(row,'hours'),cost=value(row,'cost');
   if(!hours&&!cost)continue;
   const inputs=[...row.querySelectorAll('input[type=number]')];
   if(inputs.some(input=>!input.value||!input.validity.valid)){
    add('p','زمان، هزینه و جزئیات گزینهٔ «'+row.dataset.mode+'» را کامل کن.');
    return;
   }
   options.push({mode:row.dataset.mode,departure:value(row,'departure'),description:value(row,'description'),hours:Number(hours),cost:Number(cost),
    comfort:Number(value(row,'comfort')),changes:Number(value(row,'changes')),buffer:Number(value(row,'buffer')),
    driving:Number(value(row,'driving'))});
  }
  if(!options.length){add('p','زمان و هزینهٔ دست‌کم یک گزینه را وارد کن.');return;}
  const budget=Number(form.elements.budget.value.trim().replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace('٫','.'));
  if(!(budget>0)){add('p','بودجهٔ کل گروه را در فرم سفر وارد کن.');return;}
  const {ranked,excluded}=compareTravel(options,{departure,budget,deadline:value(comparison,'deadline'),
   drivingCap:Number(form.elements.hours.value),party:form.elements.party.value,priority:value(comparison,'priority')});
  add('h3',origin+' تا '+destination);
  if(!ranked.length)add('p','هیچ‌کدام از گزینه‌های واردشده در محدودهٔ شرایط سفر نیست.');
  const list=add('ol','');
  for(const option of ranked){
   const row=add('li','',list);
   add('strong',option.mode+(option.description?' · '+option.description:'')+' · امتیاز '+number.format(option.score)+' از ۱۰۰',row);
   const arrival=new Intl.DateTimeFormat('fa-IR',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(option.arrival*60000);
   const days=Math.floor(option.arrival/1440);
   add('p','رسیدن حدود '+arrival+(days?'، '+number.format(days)+' روز بعد':'')+' · '+number.format(option.hours)+' ساعت · '+number.format(option.cost)+' میلیون تومان',row);
   add('p','خستگی برآوردی '+number.format(option.physical)+' · فشار ذهنی '+number.format(option.mental)+' · ریسک تعویض '+number.format(option.risk)+' از ۱۰۰',row);
  }
  for(const option of excluded)add('p',option.mode+' · '+option.reasons.join('، '));
 });
}
