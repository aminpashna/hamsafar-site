import {
  element as el,
  api,
  field,
  formWithStatus,
  card,
  notice,
  button,
  badge,
  date,
  cooperationLabels,
  link,
} from '../../shared/account-ui.mjs';
export async function renderApplications(host, context) {
  host.append(
    el('h2', 'درخواست‌های همکاری'),
    el('p', 'تأیید همکاری، واگذاری نقش و انتشار مجموعه سه اقدام جدا هستند.', 'muted'),
  );
  const data = await api('/admin/applications');
  if (!data.items.length) host.append(notice('هنوز درخواست همکاری ثبت نشده است.'));
  const detail = el('div');
  for (const application of data.items) {
    const row = el('article', '', 'list-card');
    row.append(
      el('h3', application.name),
      el('p', cooperationLabels[application.kind] + '؛ ' + application.city),
      badge(application.status),
      el('p', date(application.updated_at)),
      button('بررسی پرونده', () => open(application.id)),
    );
    host.append(row);
  }
  host.append(detail);
  async function open(id) {
    const data = await api('/admin/applications?id=' + encodeURIComponent(id));
    const a = data.application,
      section = card(a.name, a.description);
    detail.replaceChildren(section);
    section.append(
      el('p', 'شهر: ' + a.city + '؛ شماره تماس اعلام‌شده: ' + (a.phone || 'ثبت نشده')),
      badge(a.status),
    );
    section.append(el('h3', 'مدارک'));
    if (!data.documents.length) section.append(notice('مدرکی بارگذاری نشده است.'));
    for (const document of data.documents) {
      const row = el('p', document.file_name + ' — اسکن خودکار انجام نشده؛ ');
      if (context.permissions.includes('documents.read'))
        row.append(link('دریافت مدرک', '/api/identity/documents/' + document.id));
      section.append(row);
    }
    for (const review of data.reviews)
      section.append(
        notice(
          (review.decision === 'approved'
            ? 'تأیید'
            : review.decision === 'rejected'
              ? 'رد'
              : 'درخواست اصلاح') +
            '؛ ' +
            review.feedback +
            '؛ ' +
            date(review.created_at),
        ),
      );
    if (a.status === 'submitted' && context.permissions.includes('applications.review')) {
      const form = formWithStatus('ثبت تصمیم', async (values, status) => {
        const result = await api('/admin/applications/review', {
          id: a.id,
          version: a.version,
          decision: values.get('decision'),
          feedback: values.get('feedback'),
        });
        status.textContent = result.note;
        await open(id);
      });
      form.controls.append(
        field('نتیجه بررسی', {
          name: 'decision',
          options: [
            ['changes_requested', 'درخواست اصلاح'],
            ['approved', 'تأیید همکاری'],
            ['rejected', 'رد درخواست'],
          ],
        }).wrap,
        field('توضیح قابل نمایش به متقاضی', {
          name: 'feedback',
          required: true,
          type: 'textarea',
          maxLength: 1000,
        }).wrap,
      );
      section.append(form.form);
    }
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
