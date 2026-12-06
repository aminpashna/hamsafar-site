import { element as el, api, table, date } from '../../shared/account-ui.mjs';
const actionLabels = {
  'rooms.approved':'تأیید و فعال‌سازی فروش اتاق',
  'rooms.rejected':'رد انتشار اتاق',
  'rooms.paused':'توقف فروش اتاق',
  'accommodation.self_booking': 'رزرو اقامتگاه خود توسط مدیر کل',
  'role.assigned': 'واگذاری نقش',
  'role.revoked': 'لغو نقش',
  'role.created': 'ساخت قالب نقش',
  'role.updated': 'ویرایش قالب نقش',
  'account.active': 'فعال‌کردن حساب',
  'account.suspended': 'تعلیق حساب',
  'invitation.created': 'ساخت دعوت',
  'invitation.accepted': 'پذیرش دعوت',
  'invitation.revoked': 'لغو دعوت',
  'application.submitted': 'ثبت درخواست همکاری',
  'application.resubmitted': 'اصلاح درخواست همکاری',
  'application.approved': 'تأیید همکاری',
  'application.rejected': 'رد همکاری',
  'application.changes_requested': 'درخواست اصلاح',
  'document.uploaded': 'بارگذاری مدرک',
  'document.downloaded': 'دریافت مدرک',
  'preferences.updated': 'تغییر تنظیمات حساب',
  'support.claimed': 'پذیرش پرونده پشتیبانی',
  'support.replied': 'پاسخ پشتیبانی',
  'support.closed': 'بستن پشتیبانی',
  'publication.approved': 'تأیید انتشار',
  'publication.rejected': 'رد انتشار',
  'users.imported': 'انتقال کاربران قبلی',
};
export async function renderAudit(host) {
  const data = await api('/admin/audit');
  host.append(
    el('h2', 'سوابق اقدامات'),
    el(
      'p',
      'صد رویداد اخیر؛ این سوابق در پنل قابل ویرایش یا پاک‌کردن نیستند. اطلاعات مدرک، رمز یا توکن دعوت در این گزارش ثبت نمی‌شود.',
      'muted',
    ),
    table(
      ['زمان', 'اقدام', 'دلیل', 'مرجع پیگیری'],
      data.items.map((e) => [
        date(e.created_at),
        actionLabels[e.action] || e.action,
        e.reason || '—',
        e.target_id,
      ]),
    ),
  );
}
