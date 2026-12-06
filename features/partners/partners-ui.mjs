import { element, link, field, badge } from '../../shared/account-ui.mjs';
export const typeLabels = { accommodation: 'اقامتگاه و بوم‌گردی', restaurant: 'رستوران', guide: 'خدمات همیار سفر' };
export const statusLabels = {
  draft:'پیش‌نویس', pending:'در انتظار تأیید', approved:'تأییدشده', published:'منتشرشده', paused:'متوقف',
  rejected:'نیازمند اصلاح', hidden:'نمایش متوقف', testing:'در حال تجربه', submitted:'در صف بررسی',
  confirmed:'رزرو قطعی', accepted:'رزرو تأییدشده', active:'فعال', seated:'پذیرش‌شده', completed:'انجام‌شده',
  cancelled:'لغوشده', declined:'ردشده', expired:'منقضی', no_show:'عدم مراجعه', suspended:'تعلیق‌شده', legacy:'ثبت‌شده',
};
export const stateBadge = (state) => {
  const node=badge(state); node.textContent=statusLabels[state] || state; return node;
};
export function selectField(label, options, value = '') { return field(label, { options, value }); }
export function dateLabel(value) {
  if (!value) return 'زمان اجرا تعیین نشده';
  const date=new Date(/^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? value+'T12:00:00+03:30' : Number(value));
  return Number.isNaN(date.valueOf()) ? 'تاریخ نامشخص' : new Intl.DateTimeFormat('fa-IR', { dateStyle:'medium',timeZone:'Asia/Tehran' }).format(date);
}
export function editLink(resource) {
  if (!resource.permissions.contentEdit) return null;
  const path = resource.type === 'restaurant' ? './register-restaurant.html'
    : resource.type === 'accommodation' ? './register-accommodation.html' : './travel-partners.html';
  const params=new URLSearchParams({ [resource.type==='accommodation'&&!resource.owns?'adminEdit':'edit']:resource.id,from:'partners' });
  return link(resource.type==='guide' ? 'ویرایش پکیج و برنامه' : 'ویرایش اطلاعات و بارگذاری',
    path+'?'+params+(resource.type==='guide'?'#partner-designer':''), 'partner-link');
}
export function metric(value, label) {
  const node=element('div','','partner-metric');
  node.append(element('strong',value),element('span',label));return node;
}
export function resourceKey(resource) { return resource.type+':'+resource.id; }
