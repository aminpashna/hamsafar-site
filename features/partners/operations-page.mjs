import {element as el,api,field,formWithStatus,notice,table,number,link} from '../../shared/account-ui.mjs';
import {selectField,dateLabel,stateBadge,editLink} from './partners-ui.mjs';
export async function renderOperations(host,context){
 const resource=context.resource;
 if(resource.type==='guide'){
  host.append(el('h2','برنامه و ظرفیت خدمات همیار'),notice('ظرفیت و جزئیات برنامه را در بخش طراحی همیار تنظیم کن. مدیریت اجراهای تاریخ‌دار در ادامه تکمیل می‌شود.'),
   link('برنامه‌های همیار من','./travel-partners.html?from=partners#partner-review','partner-link'));
  return;
 }
 host.append(el('h2',resource.type==='restaurant'?'موجودی روزانه غذا':'تقویم ظرفیت'));
 if(resource.type==='accommodation'&&resource.roomSale){
  host.append(notice('نرخ و موجودی این اقامتگاه به تفکیک اتاق مدیریت می‌شود. از تقویم همان اتاق استفاده کن.'));
  if(resource.permissions.contentEdit){
   const params=new URLSearchParams({[resource.owns?'edit':'adminEdit']:resource.id,from:'partners',rooms:'open'});
   host.append(link('باز کردن تقویم اتاق‌ها','./register-accommodation.html?'+params,'partner-link'),
    link('پیش‌نمایش اقامتگاه و آمادگی فروش','#room-preview','partner-link'));
  }
  return;
 }
 if(!resource.permissions.inventoryManage){host.append(notice('مدیریت ظرفیت این خدمت در محدوده دسترسی شما نیست.'));const edit=editLink(resource);if(edit)host.append(edit);return;}
 const data=await api('/partners/calendar?'+new URLSearchParams({type:resource.type,id:resource.id}));
 const records=el('div');
 function renderRecords(value){
  records.replaceChildren();
  if(resource.type==='restaurant'){
   if(value.inventory?.length)records.append(el('h3','موجودی‌های ثبت‌شده از امروز'),table(['غذا','تاریخ','وعده','موجودی'],value.inventory.map(i=>[
    i.name,dateLabel(i.date),{breakfast:'صبحانه',lunch:'ناهار',dinner:'شام'}[i.service],number(i.quantity)])));
  }else{
   if(value.busy.length)records.append(el('h3','شب‌های رزروشده از امروز'),el('p',value.busy.map(d=>dateLabel(d.date)).join('، ')));
   if(value.calendar.length)records.append(el('h3','تغییرات ثبت‌شده تقویم'),table(['تاریخ','وضعیت','قیمت هر شب'],value.calendar.map(c=>[
    dateLabel(c.date),c.state==='blocked'?stateBadge('paused'):stateBadge('active'),c.price==null?'قیمت پایه':number(c.price)+' تومان'])));
  }
 }
 async function refreshRecords(){renderRecords(await api('/partners/calendar?'+new URLSearchParams({type:resource.type,id:resource.id})));}
 if(resource.type==='restaurant'){
  if(!data.items.length){host.append(notice('ابتدا منوی رستوران را تکمیل کن.'));const edit=editLink(resource);if(edit)host.append(edit);return;}
  const item=selectField('غذا',data.items.map(i=>[i.id,i.name]),data.items[0].id),
   service=selectField('وعده',[['breakfast','صبحانه'],['lunch','ناهار'],['dinner','شام']],'lunch');
  const form=formWithStatus('ذخیره موجودی غذا',async(values,status)=>{
   await api('/partners/action',{type:resource.type,scopeId:resource.id,action:'inventory',payload:{itemId:item.input.value,
    date:values.get('date'),service:service.input.value,quantity:Number(values.get('quantity'))}});
   status.textContent='موجودی غذا در همسفر به‌روز شد.';
   await refreshRecords();
  });
  const quantity=field('تعداد موجود',{name:'quantity',type:'number',required:true});quantity.input.min='0';quantity.input.step='1';
  form.controls.append(item.wrap,field('تاریخ میلادی',{name:'date',type:'date',value:context.today,required:true}).wrap,service.wrap,quantity.wrap);
  host.append(form.form,notice('موجودی با رزروهای همین رستوران کنترل می‌شود؛ تعداد کمتر از سفارش‌های تخصیص‌یافته پذیرفته نمی‌شود.'));
 }else{
  const state=selectField('وضعیت ظرفیت',[['open','باز'],['blocked','بسته']],'open');
  const form=formWithStatus('ذخیره تقویم ظرفیت',async(values,status)=>{
   await api('/partners/action',{type:resource.type,scopeId:resource.id,action:'calendar',payload:{start:values.get('start'),end:values.get('end'),
    state:state.input.value,price:values.get('price')===''?null:Number(values.get('price'))}});
   status.textContent='تقویم اقامتگاه در همسفر به‌روز شد.';
   await refreshRecords();
  });
  const price=field('قیمت هر شب به تومان، اختیاری',{name:'price',type:'number'});price.input.min='0';price.input.step='1';
  form.controls.append(field('از تاریخ میلادی',{name:'start',type:'date',required:true,value:context.today}).wrap,
   field('تا تاریخ میلادی، روز خروج شامل نمی‌شود',{name:'end',type:'date',required:true}).wrap,state.wrap,price.wrap);
  host.append(form.form,notice('شب‌های دارای رزرو قطعی یا درخواست معتبر، با تغییر تقویم باز یا بسته نمی‌شوند.'));
 }
 renderRecords(data);host.append(records);
}
