import {mountManualTripEditor} from './manual-editor.mjs';
import {programTypes,programDayTypes,programModes,partnerToManual,manualToPartner} from './partner-program.mjs';
import {savePlannerSession} from './planner-sessions.mjs';
const root=document.getElementById('partner-designer-content');
const element=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const localKey='hamsafar-partner-manual-draft-v2';
function control(label,name,value='',options={}){
 const wrapper=element('label',label);
 const input=element(options.values?'select':options.type==='textarea'?'textarea':'input');
 if(options.values)for(const [key,title] of Object.entries(options.values)){const option=element('option',title);option.value=key;input.append(option);}
 Object.assign(input,{name,required:!!options.required});
 if(input.tagName==='INPUT')input.type=options.type||'text';
 if(options.max)input.maxLength=options.max;
 if(options.min!=null)input.min=options.min;
 if(options.maximum!=null)input.max=options.maximum;
 if(options.step)input.step=options.step;
 input.value=value??'';wrapper.append(input);return wrapper;
}
export function mountDesigner(api,reload){
 let editor;
 function open(model={},testing=false,localDraft){
  let initial;
  try{initial=localDraft??partnerToManual(model);}catch(error){root.replaceChildren(element('p',error.message));return;}
  editor?.destroy();root.replaceChildren();
  let cloudId=model.id;
  const host=element('div','','manual-editor-layout partner-manual-editor');
  const kindPanel=element('section','','partner-kind-panel');
  const kindControl=control('نوع برنامه','kind',model.kind||'route',{values:programTypes});
  const offer=element('details','','partner-offer-settings');offer.append(element('summary','مشخصات همیار، خدمات و پکیج'));
  const offerForm=element('form');offerForm.id='partner-offer-form';
  const fields=element('div','','partner-offer-fields');
  fields.append(
   control('نام نمایشی همیار','name',model.name,{required:true,max:60}),
   control('نوع همراهی','mode',model.mode||programModes[0],{values:Object.fromEntries(programModes.map(mode=>[mode,mode]))}),
   control('ظرفیت نفرات','capacity',model.capacity||1,{required:true,type:'number',min:1,maximum:999}),
   control('قیمت پیشنهادی و واحد پول','price',model.price,{max:80}),
   control('راه تماس برای هماهنگی','contact',model.contact,{required:true,max:120}),
   control('شرایط پشتیبانی','support',model.support,{type:'textarea',required:true,max:500}),
   control('خدمات داخل قیمت','included',model.included,{type:'textarea',max:600}),
   control('خدمات با پرداخت جداگانه','excluded',model.excluded,{type:'textarea',max:600})
  );
  const packageLabel=element('label','','partner-package-toggle');
  const packageEnabled=element('input');packageEnabled.type='checkbox';packageEnabled.checked=model.kind==='package'||!!model.package;
  packageLabel.append(packageEnabled,element('span','این برنامه به‌صورت پکیج ارائه شود'));
  kindPanel.append(kindControl,packageLabel,element('p','برای برنامهٔ ترکیبی یا پکیج، نوع فعالیت و شهر هر روز را جداگانه مشخص کن.','hint'));
  const pack=element('fieldset','','partner-package-fields');pack.append(element('legend','مشخصات پکیج'));
  const packFields=element('div','','partner-offer-fields');
  packFields.append(
   control('قیمت پکیج','amount',model.package?.amount??'',{type:'number',min:.01,maximum:1e12,step:'.01'}),
   control('واحد پول','currency',model.package?.currency||'IRT',{values:{IRT:'تومان',USD:'دلار',EUR:'یورو',AED:'درهم',TRY:'لیر'}}),
   control('مبنای قیمت','basis',model.package?.basis||'person',{values:{person:'برای هر نفر',group:'برای کل گروه'}}),
   control('حداقل نفرات','minimum',model.package?.minimum||1,{type:'number',min:1,maximum:999}),
   control('شرایط شرکت در پکیج','conditions',model.package?.conditions,{type:'textarea',max:600})
  );pack.append(packFields);
  const actions=element('div','','partner-publish-actions');
  const save=element('button',testing?'ذخیرهٔ گزارش اجرا':'ذخیرهٔ پیش‌نویس همیار');save.type='submit';save.className='primary';
  const preview=element('button','پیش‌نمایش خدمات و پکیج');preview.type='button';
  const notice=element('p');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
  const summary=element('div','','designer-preview');
  actions.append(save,preview);
  offerForm.append(fields,pack,actions,element('p','این برنامه پس از تجربهٔ کامل توسط خود شما و تأیید پشتیبانی قابل انتشار است.','hint'),notice,summary);offer.append(offerForm);
  function metadata(){
   const values=Object.fromEntries([...fields.querySelectorAll('[name]')].map(input=>[input.name,input.value]));
   const packageData=Object.fromEntries([...pack.querySelectorAll('[name]')].map(input=>[input.name,input.value]));
   return {...values,id:cloudId,kind:kindControl.querySelector('select').value,package:packageEnabled.checked?packageData:null};
  }
  function persist(draft=editor?.getDraft()){
   if(!draft)return;
   try{localStorage.setItem(localKey,JSON.stringify({model:{...metadata(),...draft.details},manualDraft:draft,testing}));}
   catch{notice.textContent='ذخیرهٔ پیش‌نویس روی این دستگاه ممکن نشد.';}
  }
  function packageVisibility(){
   const kind=kindControl.querySelector('select').value;
   if(kind==='package')packageEnabled.checked=true;
   packageEnabled.disabled=kind==='package';pack.hidden=!packageEnabled.checked;
   for(const input of pack.querySelectorAll('input'))input.required=packageEnabled.checked&&input.name!=='conditions';
   fields.querySelector('[name=price]').disabled=packageEnabled.checked;
   if(packageEnabled.checked)offer.open=true;
   persist();
  }
  kindControl.addEventListener('change',packageVisibility);packageEnabled.addEventListener('change',packageVisibility);
  offerForm.addEventListener('input',()=>persist());
  editor=mountManualTripEditor({root:host,initialDraft:initial,draftKey:'hamsafar-partner-editor-v2',title:'طراحی برنامهٔ جدید',defaultStop:{time:'09:00',duration:'30'},notesMax:400,onChange:draft=>persist(draft),
   dayFields:({date,draft,saveDraft})=>{
    const settings=draft.daySettings??={};
    const current=settings[date]??={kind:Object.hasOwn(programDayTypes,metadata().kind)?metadata().kind:'city',city:draft.details.destination,title:''};
    const section=element('div','','fields partner-day-settings');
    const config=[control('نوع برنامهٔ این روز','dayKind',current.kind,{values:programDayTypes}),control('شهر یا منطقهٔ این روز','dayCity',current.city,{max:60}),control('عنوان این روز (اختیاری)','dayTitle',current.title,{max:100})];
    for(const [index,label] of config.entries()){
     label.querySelector('[name]').addEventListener('input',event=>{current[['kind','city','title'][index]]=event.target.value;saveDraft();});section.append(label);
    }
    return section;
   },
   stopFields:({stop,field,node,button,saveDraft})=>{
    const extra=element('div','','fields partner-stop-extras');const cost=node('input');cost.maxLength=80;extra.append(field('هزینهٔ حدودی و واحد پول',cost,stop,'cost'));
    if(testing){const actual=node('input');actual.type='time';const report=node('textarea');report.maxLength=300;report.rows=2;
     extra.append(field('ساعت اجرای واقعی',actual,stop,'actual'),field('یادداشت اجرا',report,stop,'executionNote'),button('ثبت ساعت الان',()=>{const now=new Date();stop.actual=[now.getHours(),now.getMinutes()].map(value=>String(value).padStart(2,'0')).join(':');actual.value=stop.actual;saveDraft();}));
    }return extra;
   },
   onAction:({action,index,draft,session})=>{
    const current=manualToPartner(draft,metadata(),{strict:false});
    sessionStorage.setItem('hamsafar-partner-live-draft',JSON.stringify({model:current,testing}));persist(draft);
    savePlannerSession({...session,partnerOuting:true});
    const query=new URLSearchParams({resume:session.id,manualAction:action});if(action==='go')query.set('liveDay',String(index));
    location.href='./index.html?'+query;
   }
  });
  host.querySelector('#trip-details').before(kindPanel);
  host.querySelector('.editor').append(offer);
  root.append(host);packageVisibility();
  preview.addEventListener('click',()=>{
   if(!editor.commitDetails()){notice.textContent='ابتدا مشخصات و روزهای سفر را تنظیم کن.';return;}
   const current=manualToPartner(editor.getDraft(),metadata(),{strict:false});
   summary.replaceChildren(element('h3',current.title||'برنامهٔ همیار'),element('p',programTypes[current.kind]+' · '+current.mode+' · ظرفیت '+current.capacity));
   if(current.package)summary.append(element('p','پکیج · '+current.price));
   for(const day of current.days)summary.append(element('p','روز '+day.day+' · '+day.city+' · '+programDayTypes[day.kind]+(day.title?' · '+day.title:'')));
   if(current.included)summary.append(element('p','داخل قیمت · '+current.included));
   if(current.excluded)summary.append(element('p','پرداخت جداگانه · '+current.excluded));
   if(current.package?.conditions)summary.append(element('p','شرایط · '+current.package.conditions));
  });
  offerForm.addEventListener('submit',async event=>{
   event.preventDefault();if(!editor.commitDetails()){notice.textContent='مشخصات و تاریخ‌های سفر را کامل کن.';return;}
   save.disabled=true;
   try{
    const payload=manualToPartner(editor.getDraft(),metadata());
    const result=await api('/draft',payload);cloudId=result.id;persist();
    notice.textContent=testing?'گزارش اجرا ذخیره شد. از بخش وضعیت برنامه‌ها آن را برای بررسی بفرست.':'پیش‌نویس همیار ذخیره شد.';await reload();
   }catch(error){notice.textContent=error.message;
    if(error.status===401){const login=element('a','ورود به حساب همسفر');login.href='/signin-with-chatgpt?return_to='+encodeURIComponent('/travel-partners.html#partner-designer');login.target='_top';notice.append(' ',login);}
   }finally{save.disabled=false;}
  });
  const previousBack=window.hamsafarGoBack;window.hamsafarGoBack=()=>editor.isMapOpen()?(editor.closeMap(),true):previousBack?.()??false;
 }
 const launch=element('button','طراحی برنامهٔ جدید','primary');launch.type='button';launch.addEventListener('click',()=>open());root.append(launch);
 try{const cached=JSON.parse(localStorage.getItem(localKey));if(cached?.manualDraft){const resume=element('button','ادامهٔ پیش‌نویس این دستگاه');resume.type='button';resume.addEventListener('click',()=>open(cached.model,cached.testing,cached.manualDraft));root.append(resume);}}catch{}
 for(const link of document.querySelectorAll('#partner-create a[href="#partner-designer"]'))link.addEventListener('click',()=>open({kind:link.dataset.designKind||'route'}));
 if(new URLSearchParams(location.search).has('resumeDesign'))try{const saved=JSON.parse(sessionStorage.getItem('hamsafar-partner-live-draft'));if(saved?.model)open(saved.model,saved.testing);}catch{}
 return (draft,testing)=>{open(draft,testing);root.scrollIntoView({block:'start'});};
}
