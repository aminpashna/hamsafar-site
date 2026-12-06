import {an,ab,dateLabel,faNumber,money} from '../../accommodation-ui.mjs';
import {accommodationToday,accommodationAddDays,accommodationDate} from '../../accommodation-model.mjs';

const dayNumber=new Intl.DateTimeFormat('en-US-u-ca-persian',{day:'numeric',timeZone:'UTC'});
const monthTitle=new Intl.DateTimeFormat('fa-IR',{month:'long',year:'numeric',timeZone:'UTC'});
const noon=iso=>new Date(iso+'T12:00:00Z');
const monthOf=iso=>accommodationAddDays(iso,1-Number(dayNumber.format(noon(iso))));
const nextMonth=iso=>monthOf(accommodationAddDays(iso,32));
const thousands=value=>faNumber(value/1000);
const duration=(start,end)=>(Date.parse(end)-Date.parse(start))/86400000;
const dayNotes={existing_reservation:'رزرو شده',not_enough_units:'تکمیل',closed:'بسته',notice:'ورود ممکن نیست',no_rate:'بدون نرخ'};

export function mountPricedRoomCalendar(root,{arrival,departure,loadDays,onDates,onApply=()=>{},today=accommodationToday(),last}){
 let cursor=monthOf(today),room=null,dates=new Map(),seq=0,pending=false,loadError=false,choosingEnd=false,quantity=1,keyboardDate=null;
 const summary=an('summary','','priced-calendar-trigger');
 const summaryLabel=an('span','تقویم شمسی','priced-calendar-trigger-label'),summaryValue=an('strong');
 summary.append(summaryLabel,summaryValue);
 const disclosure=an('details','','priced-calendar');
 const panel=an('div','','priced-calendar-panel');
 const range=an('p','','priced-calendar-selection');range.setAttribute('aria-live','polite');
 const stock=an('small','','priced-calendar-stock');
 const status=an('p','','priced-calendar-status');status.setAttribute('role','status');
 const nav=an('div','','priced-calendar-nav');
 const prev=ab('ماه قبل',()=>navigate(-1),'light'),next=ab('ماه بعد',()=>navigate(1),'light');
 const months=an('div','','priced-calendar-months');
 const unit=an('span','نرخ هر شب · هزار تومان','priced-calendar-unit');
 const dayHint=an('p','','priced-calendar-hint');dayHint.setAttribute('aria-live','polite');
 const legend=an('div','','priced-calendar-key');legend.append(an('span','قابل رزرو','key-open'),an('span','رزرو یا بسته','key-closed'),an('span','ظرفیت محدود','key-limited'),an('span','بازهٔ انتخابی','key-selected'));
 const footer=an('div','','priced-calendar-footer'),actions=an('div','','priced-calendar-actions');
 const clear=ab('پاک‌کردن تاریخ',()=>{arrival.value='';departure.value='';choosingEnd=false;keyboardDate=null;status.textContent='';onDates();render();summary.focus({preventScroll:true});},'light priced-calendar-clear');
 const apply=ab('تأیید تاریخ‌ها',()=>{if(apply.disabled)return;disclosure.open=false;onApply();},'primary priced-calendar-apply');
 const recap=an('div');recap.append(range,stock);
 actions.append(clear,apply);footer.append(recap,actions);
 const caption=an('p','ارزان‌ترین نرخ هر شب برای یک واحد، به هزار تومان. مبلغ نهایی با تاریخ، تعداد مهمان و طرح رزرو محاسبه می‌شود.','priced-calendar-legend');
 nav.append(prev,unit,next);panel.append(dayHint,nav,months,status,legend,caption,footer);
 disclosure.append(summary,panel);root.replaceChildren(disclosure);

 function paintSummary(){
  const start=arrival.value,end=departure.value;
  const nights=start&&end?duration(start,end):0;
  summaryValue.textContent=start?(dateLabel(start)+(nights>0?' تا '+dateLabel(end)+' · '+faNumber(nights)+' شب':' · انتخاب خروج')):'انتخاب تاریخ ورود و خروج';
  range.textContent=nights>0?dateLabel(start)+' تا '+dateLabel(end)+' · '+faNumber(nights)+' شب':
   'هنوز بازه‌ای انتخاب نشده است.';
  dayHint.textContent=choosingEnd?'حالا روز خروج را انتخاب کنید. روز خروج، شب اقامت نیست.':nights>0?'بازهٔ انتخابی آماده است. می‌توانید تأییدش کنید یا تاریخ دیگری بزنید.':'روز ورود را از روی تقویم انتخاب کنید.';
  const current=[...dates.values()].filter(d=>start&&d.date>=start&&d.date<(nights>0?end:accommodationAddDays(start,1)));
  const expected=nights>0?nights:1;
  const stocks=current.map(d=>d.availableUnits);
  stock.textContent=stocks.length===expected&&stocks.every(Number.isInteger)
   ?faNumber(Math.min(...stocks))+' واحد آزاد '+(nights>0?'در تمام این بازه':'در شب ورود'):'';
  clear.disabled=!start&&!end;apply.disabled=!(nights>0);
 }
 function isStartable(date){
  const day=dates.get(date);
  return !pending&&date>=today&&date<last&&!day?.reason;
 }
 function pick(date){
  status.textContent='';
  if(choosingEnd&&arrival.value&&date>arrival.value){
   const conflict=[...dates.values()].find(d=>d.date>=arrival.value&&d.date<date&&d.reason&&d.reason!=='notice');
   if(conflict){
    status.textContent=conflict.reason==='not_enough_units'&&conflict.availableUnits>0
     ?'در شب '+dateLabel(conflict.date)+' فقط '+faNumber(conflict.availableUnits)+' واحد آزاد است و برای '+faNumber(quantity)+' واحد کافی نیست.'
     :'بازه از شبِ '+dateLabel(conflict.date)+' عبور می‌کند که قابل رزرو نیست. روز خروج یا ورود را عوض کنید.';
    return;
   }
   departure.value=date;choosingEnd=false;
  }else if(isStartable(date)){
   arrival.value=date;departure.value='';choosingEnd=true;
  }else return;
  keyboardDate=date;onDates();render(date);
 }
 function month(start){
  const title=monthTitle.format(noon(start));
  const section=an('section','','priced-month');section.setAttribute('aria-label',title);
  section.append(an('h4',title));
  const grid=an('div','','priced-month-grid');
  for(const day of ['ش','ی','د','س','چ','پ','ج'])grid.append(an('span',day,'priced-weekday'));
  const offset=(noon(start).getUTCDay()+1)%7,end=nextMonth(start);
  for(let n=0;n<offset;n++)grid.append(an('span','','priced-pad'));
  for(let date=start;date<end;date=accommodationAddDays(date,1)){
   const day=dates.get(date),departing=!pending&&choosingEnd&&arrival.value&&date>arrival.value&&date<=last;
   const cell=ab('',()=>pick(date),'light priced-day');cell.dataset.day=date;
   cell.disabled=!departing&&!isStartable(date);cell.tabIndex=-1;
   const rate=day?.nightlyPrice,remaining=day?.availableUnits;
   const shortage=day?.reason==='not_enough_units'&&remaining>0;
   const limited=day?.limited===true&&remaining>0;
   const flag=dayNotes[day?.reason],amount=Number.isInteger(remaining)?faNumber(remaining)+' واحد آزاد':'';
   cell.append(an('span',faNumber(Number(dayNumber.format(noon(date))))));
   if(rate)cell.append(an('small',thousands(rate),'priced-day-rate'));
   else if(!shortage)cell.append(an('small',day?.reason==='notice'?'بسته':flag||'—'));
   if(limited||shortage){
    const count=an('small','','priced-day-capacity');
    count.append(document.createTextNode(faNumber(remaining)+' '),an('span','واحد ','priced-day-capacity-unit'),document.createTextNode('آزاد'));
    cell.append(count);
   }
   const selected=date===arrival.value||date===departure.value;
   cell.setAttribute('aria-pressed',String(selected));
   if(selected)cell.classList.add('is-edge');
   if(arrival.value&&departure.value&&date>arrival.value&&date<departure.value)cell.classList.add('is-within');
   if(flag)cell.classList.add('is-unavailable');
   if(limited)cell.classList.add('is-limited');
   const availability=shortage?amount+'؛ برای '+faNumber(quantity)+' واحد کافی نیست':flag||
    (rate?'هر شب '+money(rate)+(amount?'، '+amount:''):'')+(limited?'؛ ظرفیت محدود':'');
   const label=dateLabel(date)+(availability?'، '+availability:'')+(flag&&departing?'؛ قابل انتخاب برای خروج':'');
   cell.setAttribute('aria-label',label);
   if(limited||shortage)cell.title=label;
   grid.append(cell);
  }
  section.append(grid);return section;
 }
 function render(focus){
  const active=focus||document.activeElement?.dataset.day;
  const adjacent=nextMonth(cursor);
  prev.disabled=cursor<=monthOf(today);next.disabled=adjacent>last;
  months.replaceChildren(month(cursor),month(adjacent));
  for(const m of months.children){
   const enabled=[...m.querySelectorAll('button:not(:disabled)')];
   const tab=enabled.find(b=>b.dataset.day===(active||keyboardDate||arrival.value))||enabled[0];
   if(tab)tab.tabIndex=0;
  }
  if(active)months.querySelector('[data-day="'+active+'"]:not(:disabled)')?.focus({preventScroll:true});
  paintSummary();
  months.setAttribute('aria-busy',String(pending));
  if(pending)status.textContent='در حال دریافت قیمت‌ها…';
  else if(loadError){
   status.replaceChildren(document.createTextNode('نرخ‌های تقویم دریافت نشد. '),ab('تلاش دوباره',refresh));
  }
 }
 async function refresh(){
  if(!room)return;
  const n=++seq,min=cursor>today?cursor:today,max=nextMonth(nextMonth(cursor)),end=max<last?max:last;
  dates=new Map();pending=min<end;loadError=false;
  status.textContent='';render();
  if(!pending)return;
  try{
   const data=await loadDays(room.id,min,end,quantity);
   if(n!==seq)return;
   dates=new Map(data.days.map(day=>[day.date,day]));
  }catch{
   if(n!==seq)return;
   loadError=true;
  }finally{if(n===seq){pending=false;status.textContent='';render();}}
 }
 function navigate(by){
  const dest=by<0?monthOf(accommodationAddDays(cursor,-1)):nextMonth(cursor);
  if(dest<monthOf(today)||dest>last)return;
  cursor=dest;keyboardDate=null;void refresh();
 }
 months.addEventListener('keydown',event=>{
  const from=event.target.dataset.day,delta={ArrowLeft:1,ArrowRight:-1,ArrowUp:-7,ArrowDown:7}[event.key];
  if(!from||delta===undefined)return;event.preventDefault();
  for(let i=1;i<=7;i++){
   const to=accommodationAddDays(from,delta*i);if(to<today||to>last)break;
   const match=months.querySelector('[data-day="'+to+'"]:not(:disabled)');
   if(match?.getClientRects().length){
    event.target.tabIndex=-1;match.tabIndex=0;keyboardDate=to;match.focus();return;
   }
  }
 });
 return {
  setRoom(value,count){
   room=value;quantity=count;choosingEnd=!!arrival.value&&!departure.value;
   cursor=monthOf(accommodationDate(arrival.value)&&arrival.value>=today&&arrival.value<last?arrival.value:today);
   disclosure.open=true;void refresh();
  },
  setQuantity(count){quantity=count;void refresh();},
  manualChange(){choosingEnd=!!arrival.value&&!departure.value;status.textContent='';render();},
  collapse(){disclosure.open=false;},
  focus(){disclosure.open=true;summary.focus({preventScroll:true});summary.scrollIntoView({block:'start'});}
 };
}
