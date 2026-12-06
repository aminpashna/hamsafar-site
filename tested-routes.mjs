import {splitMeasuredRoad} from './road-timing.mjs';

const labels={drive:'رانندگی',border:'گذرگاه مرزی',vehicle_ferry:'کشتی خودروبر'};
const directions={outbound:'رفت',inbound:'برگشت'};
const number=new Intl.NumberFormat('fa-IR');
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});

export async function testedRouteAPI(path='',body,signal){
 const response=await fetch('/api/tested-routes'+path,{
  signal,...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 });
 const data=await response.json();
 if(!response.ok)throw Object.assign(new Error(data.error),{status:response.status});
 return data;
}

export function executionLabel(route){
 return 'آزموده‌شده · '+number.format(route.executions)+' اجرا · '+Object.entries(directions)
  .filter(([direction])=>route[direction].length)
  .map(([direction,label])=>label+' از '+([route[direction][0].from,...route[direction].map(leg=>leg.to)].join(' ← '))).join(' | ');
}

export function scheduleTestedRoute(route,hours){
 const cap=Number(hours)*60;
 return {
  outbound:splitMeasuredRoad(route.outbound,cap),
  inbound:splitMeasuredRoad(route.inbound,cap)
 };
}

function reportField(label,type,value='',max=90){
 const wrapper=node('label',label);
 const input=node(type==='textarea'?'textarea':'input');
 if(type!=='textarea')input.type=type;
 input.value=value??'';
 input.maxLength=max;
 input.required=true;
 if(type==='number'){input.min=1;input.max=1440;input.step=1;}
 wrapper.append(input);
 return {wrapper,input};
}

function directionEditor(label,initial){
 const panel=node('fieldset'),rows=node('div'),add=node('button','افزودن بخش '+label);
 panel.append(node('legend',label),rows,add);
 const controls=new Map();
 const append=(leg={},after=null)=>{
  const row=node('fieldset'),from=reportField('از شهر یا ایستگاه','text',leg.from);
  const to=reportField('تا شهر یا ایستگاه','text',leg.to),minutes=reportField('مدت واقعی (دقیقه)','number');
  const type=node('select'),typeLabel=node('label','نوع عبور');
  for(const [value,title] of Object.entries(labels))type.add(new Option(title,value));
  type.value=leg.type??'drive';
  typeLabel.append(type);
  const insert=node('button','افزودن بخش بعد از این'),remove=node('button','حذف این بخش');
  insert.type=remove.type='button';
  insert.onclick=()=>append({from:to.input.value},row);
  remove.onclick=()=>{controls.delete(row);row.remove();};
  row.append(from.wrapper,to.wrapper,typeLabel,minutes.wrapper,insert,remove);
  if(after)after.after(row);else rows.append(row);
  controls.set(row,()=>({from:from.input.value,to:to.input.value,type:type.value,minutes:Number(minutes.input.value)}));
 };
 add.type='button';
 add.onclick=()=>append({from:controls.get(rows.lastElementChild)?.().to});
 initial.forEach(leg=>append(leg));
 return {panel,read:()=>Array.from(rows.children,row=>controls.get(row)())};
}

function executionDraft(snapshot){
 const {data}=snapshot;
 if(data.routeDays){
  const skeleton=rows=>rows.flatMap(row=>row.legs)
   .filter(leg=>Object.hasOwn(labels,leg.type));
  return {outbound:skeleton(data.routeDays.outbound),inbound:skeleton(data.routeDays.inbound)};
 }
 const legs=points=>points.slice(1).map((to,index)=>({from:points[index],to}));
 const names=value=>Array.isArray(value)?value:String(value??'').split(/[,،\n]/u).map(name=>name.trim()).filter(Boolean);
 const outbound=names(data.outbound),inbound=names(data.inbound);
 const outward=[data.origin,...outbound,data.destination];
 const home=[data.destination,...(inbound.length?inbound:[...outbound].reverse()),data.origin];
 return {outbound:legs(outward),inbound:data.tripType==='round'?legs(home):[]};
}

export function mountExecutionReport(host,snapshot){
 host.replaceChildren();
 if(!snapshot?.input||!snapshot.road||!snapshot.id){host.hidden=true;return;}
 host.hidden=false;
 const details=node('details'),summary=node('summary','گزارش اجرای واقعی مسیر'),status=node('p');
 status.setAttribute('role','status');
 details.append(summary,status);
 host.append(details);
 const show=async()=>{
  if(!details.open)return;
  details.removeEventListener('toggle',show);
  status.textContent='در حال بررسی وضعیت گزارش…';
  try{
   const {report}=await testedRouteAPI('/reports?'+new URLSearchParams({plan:snapshot.id}));
   if(report?.suspended){status.textContent='نمایش این اجرا در پیشنهادهای عمومی تعلیق شده است.';return;}
   if(report?.state==='approved'){status.textContent='پشتیبانی اجرا را تأیید کرد. این اجرا در شبکهٔ مسیرهای آزموده‌شده ثبت شد.';return;}
   if(report?.state==='pending'){status.textContent='گزارش این اجرا در صف بررسی پشتیبانی است.';return;}
   status.textContent=report?.feedback?'دلیل درخواست اصلاح: '+report.feedback:'پس از پایان سفر، شهرها و زمان واقعی هر بخش را ثبت کن. گزارش و مدرک فقط برای پشتیبانی است.';
   const form=node('form'),draft=executionDraft(snapshot);
   const outbound=directionEditor('رفت',draft.outbound),inbound=directionEditor('برگشت',draft.inbound);
   const date=reportField('تاریخ پایان واقعی سفر','date'),evidence=reportField('گزارش اجرا یا لینک مدرک','textarea','',1200);
   date.input.max=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
   const submit=node('button','ارسال برای بررسی پشتیبانی'),feedback=node('p');
   feedback.setAttribute('role','status');
   form.append(outbound.panel,inbound.panel,date.wrapper,evidence.wrapper,submit,feedback);
   details.append(form);
   form.onsubmit=async event=>{
    event.preventDefault();
    submit.disabled=true;
    try{
     await testedRouteAPI('/reports',{planId:snapshot.id,date:date.input.value,evidence:evidence.input.value,
      outbound:outbound.read(),inbound:inbound.read()});
     form.remove();status.textContent='گزارش در صف بررسی پشتیبانی ثبت شد.';
    }catch(error){feedback.textContent=error.message;}
    finally{submit.disabled=false;}
   };
  }catch(error){
   status.textContent=error.message;
   if(error.status===401){
    const link=node('a','ورود به حساب همسفر');
    link.href='/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.search);
    link.target='_top';details.append(link);
   }else details.addEventListener('toggle',show);
  }
 };
 details.addEventListener('toggle',show);
}

export async function mountExecutionQueue(host){
 const {reports}=await testedRouteAPI('/reports');
 host.append(node('h3','بررسی گزارش اجرای مسیرهای همسفر'));
 if(!reports.length)host.append(node('p','گزارش اجرایی در صف نیست.'));
 for(const item of reports){
  const details=node('details'),form=node('form');
  const {outbound,inbound}=item.route;
  details.append(node('summary',outbound[0].from+' تا '+outbound.at(-1).to+' · '+item.date),node('p',item.evidence));
  for(const [direction,legs] of [['رفت',outbound],['برگشت',inbound]]){
   if(!legs.length)continue;
   const list=node('ul');
   legs.forEach(leg=>list.append(node('li',leg.from+' تا '+leg.to+' · '+labels[leg.type]+' · '+number.format(leg.minutes)+' دقیقه')));
   details.append(node('h4',direction),list);
  }
  const feedback=reportField('دلیل رد (در صورت رد گزارش)','textarea','',500),status=node('p');
  feedback.input.required=false;
  status.setAttribute('role','status');
  const approve=node('button','تأیید و افزودن به شبکه'),reject=node('button','رد گزارش');
  form.append(feedback.wrapper,approve,reject,status);
  form.onsubmit=async event=>{
   event.preventDefault();
   approve.disabled=reject.disabled=true;
   const decision=event.submitter===reject?'rejected':'approved';
   try{
    await testedRouteAPI('/review',{id:item.id,decision,feedback:feedback.input.value});
    details.replaceChildren(node('summary',decision==='approved'?'اجرا تأیید شد':'گزارش رد شد'));
   }catch(error){status.textContent=error.message;}
   finally{approve.disabled=reject.disabled=false;}
  };
  details.append(form);host.append(details);
 }
}
