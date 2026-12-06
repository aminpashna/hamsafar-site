import {installPartnerReturn} from './features/partners/editor-return.mjs';
import {mountExecutionQueue} from './tested-routes.mjs';
import {mountDesigner} from './partner-designer.mjs';
installPartnerReturn();
const status=document.getElementById('partner-review-status');
const content=document.getElementById('partner-review-content');
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const labels={draft:'پیش‌نویس',pending:'در انتظار بررسی',approved:'تأییدشده',rejected:'نیازمند اصلاح'};

async function api(path='',body){
 const response=await fetch('/api/partner-review'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const data=await response.json();
 if(!response.ok)throw Object.assign(Error(data.error),{status:response.status});
 return data;
}
function field(label,name,type='text',max=500){
 const wrap=node('label',label),input=node(type==='textarea'?'textarea':'input');
 input.name=name;input.required=true;input.maxLength=max;
 if(type!=='textarea')input.type=type;
 wrap.append(input);return wrap;
}
function action(label,path,fields,extra={}){
 const form=node('form'),button=node('button',label),feedback=node('p');
 feedback.setAttribute('role','status');
 form.append(...fields,button,feedback);
 form.addEventListener('submit',async event=>{
  event.preventDefault();button.disabled=true;
  try{await api(path,{...Object.fromEntries(new FormData(form)),...extra});await load();}
  catch(error){feedback.textContent=error.message;}
  finally{button.disabled=false;}
 });
 return form;
}

let requestedEditorOpened=false;
async function load(){
 try{
  const {application,drafts,queue}=await api();
  content.replaceChildren();
  const requestedId=new URLSearchParams(location.search).get('edit');
  if(requestedId&&!requestedEditorOpened){
   requestedEditorOpened=true;
   const selected=drafts.find(d=>d.id===requestedId&&['draft','rejected'].includes(d.state));
   if(selected)openDesigner(selected,false);
   else content.append(node('p','برنامه انتخاب‌شده در وضعیت قابل ویرایش این حساب نیست.'));
  }
  const approved=application?.state==='approved';
  status.textContent=application?'وضعیت تأییدیهٔ همیار: '+labels[application.state]:'برای شروع، درخواست تأییدیهٔ همیار را ثبت کن.';
  if(application?.feedback)content.append(node('p',application.feedback));
  if(!application||application.state==='rejected')content.append(action('ثبت درخواست تأییدیه','/apply',[
   field('نام','name','text',80),field('سابقه، زمینهٔ فعالیت و اطلاعات قابل بررسی','bio','textarea',1500)
  ]));
  for(const draft of drafts){
   const section=node('details');
   section.append(node('summary',draft.title+' · '+labels[draft.state]),node('p',draft.plan));
   if(draft.feedback)section.append(node('p',draft.feedback));
   if(['draft','rejected'].includes(draft.state)){
    const edit=node('button','ویرایش برنامه');
    edit.onclick=()=>openDesigner(draft,false);
    section.append(edit);
    if(draft.stops?.length){
     const run=node('button','شروع اجرای آزمایشی');
     run.onclick=()=>openDesigner(draft,true);
     section.append(run);
     if(draft.stops.some(stop=>!stop.actual)){
      section.append(node('p','برای ارسال، ساعت اجرای واقعی همه توقف‌ها را ثبت کن.'));
      content.append(section);
      continue;
     }
    }
   }
   if(approved&&['draft','rejected'].includes(draft.state))section.append(action('ارسال برای بررسی پشتیبانی','/submit',[
    field('تاریخ اجرای واقعی','date','date',10),field('گزارش اجرا یا لینک مدرک','evidence','textarea',1200)
   ],{id:draft.id}));
   content.append(section);
  }
  if(queue){
   const executions=node('section');
   content.append(executions);
   void mountExecutionQueue(executions).catch(error=>executions.append(node('p',error.message)));
   content.append(node('h3','صف بررسی تیم پشتیبانی'));
   for(const [kind,items] of Object.entries({application:queue.applications,route:queue.routes})){
    for(const item of items){
     const section=node('details');
     section.append(node('summary',kind==='application'?'تأییدیهٔ همیار · '+item.name:'بررسی اجرا · '+item.title));
     if(kind==='application')section.append(node('p',item.bio));
     else{
      section.append(node('p',item.origin+' تا '+item.destination),node('p',item.plan),node('p',item.support),node('p',item.executionDate),node('p',item.evidence));
      for(const stop of item.stops||[])section.append(node('p',stop.name+' · ساعت واقعی '+stop.actual+' '+stop.executionNote));
     }
     section.append(action('تأیید','/decide',[],{id:item.id,kind,decision:'approved'}),
      action('رد و ارسال دلیل','/decide',[field('دلیل رد','feedback','textarea')],{id:item.id,kind,decision:'rejected'}));
     content.append(section);
    }
   }
   if(!queue.applications.length&&!queue.routes.length)content.append(node('p','صف بررسی خالی است.'));
  }
 }catch(error){
  content.replaceChildren();
  status.textContent=error.message;
  if(error.status===401){
   const link=node('a','ورود به حساب همسفر');
   link.href='/signin-with-chatgpt?return_to='+encodeURIComponent('/travel-partners.html#partner-review');
   link.target='_top';content.append(link);
  }
 }
}
const openDesigner=mountDesigner(api,load);
void load();
