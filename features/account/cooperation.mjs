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
export async function renderCooperation(host) {
  host.append(
    el('h2', 'همکاری‌های من'),
    el(
      'p',
      'برای همکاری جدید درخواست بده یا نتیجه بررسی پرونده‌هایت را پیگیری کن. فعال‌کردن نقش و کارکنان مجموعه فقط توسط تیم همسفر انجام می‌شود.',
    ),
  );
  const editor = el('div'),
    items = el('div'),
    detail = el('div');
  host.append(
    button('درخواست همکاری جدید', () => showForm()),
    editor,
    items,
    detail,
  );
  function showForm(old) {
    editor.replaceChildren();
    const section = card(old ? 'اصلاح درخواست' : 'درخواست همکاری');
    editor.append(section);
    const form = formWithStatus(
      old ? 'ارسال دوباره برای بررسی' : 'ثبت درخواست',
      async (values, status) => {
        await api('/applications', {
          ...Object.fromEntries(values),
          id: old?.id,
          version: old?.version,
        });
        status.textContent = 'درخواست برای بررسی تیم همسفر ثبت شد.';
        editor.replaceChildren(
          notice('درخواست ثبت شد. می‌توانی مدارک را در جزئیات پرونده اضافه کنی.'),
        );
        await load();
      },
    );
    form.controls.classList.add('two-columns');
    form.controls.append(
      field('نوع همکاری', {
        name: 'kind',
        options: Object.entries(cooperationLabels),
        value: old?.kind || new URL(location.href).searchParams.get('kind') || 'restaurant',
      }).wrap,
      field('نام فرد یا مجموعه', {
        name: 'name',
        required: true,
        value: old?.name || '',
        maxLength: 100,
      }).wrap,
      field('شماره تماس اعلام‌شده', {
        name: 'phone',
        type: 'tel',
        value: old?.phone || '',
        maxLength: 20,
      }).wrap,
      field('شهر فعالیت', { name: 'city', value: old?.city || '', maxLength: 80 }).wrap,
      field('معرفی، سابقه و شرح همکاری', {
        name: 'description',
        type: 'textarea',
        required: true,
        value: old?.description || '',
        maxLength: 3000,
        rows: 5,
      }).wrap,
    );
    section.append(form.form);
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  async function load() {
    const data = await api('/applications');
    items.replaceChildren();
    if (!data.items.length) items.append(notice('هنوز درخواست همکاری نداری.'));
    for (const a of data.items) {
      const section = el('article', '', 'list-card');
      section.append(
        el('h3', a.name),
        el('p', cooperationLabels[a.kind] + '؛ ' + a.city),
        badge(a.status),
        el('p', date(a.updated_at)),
        button('جزئیات و مدارک', () => open(a.id)),
      );
      if (['changes_requested', 'rejected'].includes(a.status))
        section.append(button('اصلاح درخواست', () => showForm(a)));
      if (a.feedback) section.append(notice('نظر تیم همسفر: ' + a.feedback));
      items.append(section);
    }
  }
  async function open(id) {
    const data = await api('/applications?id=' + id),
      a = data.application,
      section = card(a.name, a.description);
    detail.replaceChildren(section);
    section.append(badge(a.status));
    for (const review of data.reviews)
      section.append(
        notice('نتیجه بررسی: ' + (review.feedback || '—') + '؛ ' + date(review.created_at)),
      );
    section.append(
      el('h3', 'مدارک پرونده'),
      el(
        'p',
        'حداکثر هشت فایل JPG، PNG یا PDF تا پنج مگابایت. مدارک عمومی نیستند. اسکن خودکار بدافزار در این نسخه انجام نمی‌شود.',
        'muted',
      ),
    );
    for (const document of data.documents)
      section.append(
        link(document.file_name, '/api/identity/documents/' + document.id, 'quick-link'),
      );
    if (['submitted', 'changes_requested', 'rejected'].includes(a.status)) {
      const upload = formWithStatus('افزودن مدرک', async (_, status) => {
        const file = input.input.files[0];
        if (!file) throw Error('فایل مدرک را انتخاب کن.');
        if (file.size > 5 * 1024 * 1024) throw Error('حداکثر اندازه فایل پنج مگابایت است.');
        const response = await fetch(
          '/api/identity/documents?' + new URLSearchParams({ applicationId: id, name: file.name }),
          {
            method: 'POST',
            headers: { 'Content-Type': file.type || 'application/octet-stream' },
            body: file,
          },
        );
        const result = await response.json();
        if (!response.ok) throw Error(result.error);
        status.textContent = 'مدرک اضافه شد.';
        await load();
        await open(id);
      });
      const input = field('انتخاب مدرک', { type: 'file', required: true });
      input.input.accept = 'image/jpeg,image/png,application/pdf';
      upload.controls.append(input.wrap);
      section.append(upload.form);
    }
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  await load();
}
