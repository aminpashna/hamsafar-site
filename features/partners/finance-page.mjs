import {element as el,api,notice,number,table,button,link} from '../../shared/account-ui.mjs';
import {dateLabel,metric} from './partners-ui.mjs';
export async function renderFinance(host,context){
 const resource=context.resource;
 host.append(el('h2','دریافت‌ها و پیگیری مالی'));
 host.append(notice('گزارش این بخش، دریافت‌ها و بازپرداخت‌های ثبت‌شده رستوران است. مانده قابل‌تسویه با همسفر پس از تعیین قرارداد و قواعد مالی فعال می‌شود.'));
 if(resource.type==='restaurant'&&!resource.permissions.financeRead){host.append(notice('مجوز مشاهده رویدادهای مالی این مجموعه برای حساب شما فعال نیست.'));return;}
 const body=el('div');host.append(body);let offset=0;
 async function load(){
  const data=await api('/partners/finance?'+new URLSearchParams({type:resource.type,id:resource.id,offset}));
  body.replaceChildren();
  if(!data.available){body.append(notice(data.message));return;}
  const metrics=el('div','','partner-metrics');metrics.append(metric(number(data.totals.received)+' تومان','دریافت ثبت‌شده'),
   metric(number(data.totals.refunded)+' تومان','بازپرداخت ثبت‌شده'),metric(number(data.totals.records),'تعداد رویدادها'));
  body.append(metrics,el('p','جمع مبالغ برای تمام رویدادهای ثبت‌شده همین رستوران است.','muted'));
  if(!data.items.length)body.append(notice('هنوز رویداد مالی برای این رستوران ثبت نشده است.'));
  else body.append(table(['نوع','مهمان و رزرو','مبلغ','مرجع','تاریخ ثبت'],data.items.map(p=>[
   {deposit:'بیعانه',settlement:'تسویه صورتحساب',refund:'بازپرداخت'}[p.kind],p.guest_name+'، '+p.reservation_id.slice(0,8),
   number(p.amount)+' تومان',p.reference,dateLabel(p.created)])));
  const paging=el('div','','actions');
  if(offset)paging.append(button('صفحه قبل',async()=>{offset=Math.max(0,offset-25);await load();}));
  if(data.hasMore)paging.append(button('صفحه بعد',async()=>{offset=data.nextOffset;await load();}));body.append(paging);
 }
 await load();host.append(link('پیگیری صورتحساب از پشتیبانی','#support','partner-link'));
}
