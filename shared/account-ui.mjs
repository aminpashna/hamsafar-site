export const element = (tag, text = '', className = '') =>
  Object.assign(document.createElement(tag), { textContent: text, className });
export const number = (value) => new Intl.NumberFormat('fa-IR').format(value || 0);
export const date = (value) =>
  value
    ? new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(value),
      )
    : 'بدون محدودیت';
export const stateLabels = {
  active: 'فعال',
  suspended: 'تعلیق‌شده',
  closed: 'بسته',
  submitted: 'در صف بررسی',
  changes_requested: 'نیازمند اصلاح',
  approved: 'تأییدشده',
  rejected: 'ردشده',
  withdrawn: 'انصراف',
  pending: 'در انتظار',
  accepted: 'پذیرفته‌شده',
  revoked: 'لغوشده',
  draft: 'پیش‌نویس',
  published: 'منتشرشده',
  paused: 'متوقف',
  legacy: 'ثبت‌شده پیش از این تغییر',
  confirmed: 'تأییدشده',
  seated: 'پذیرش‌شده',
  completed: 'تکمیل‌شده',
  declined: 'ردشده',
  cancelled: 'لغوشده',
  expired: 'منقضی',
  no_show: 'عدم مراجعه',
  open: 'باز',
  answered: 'پاسخ داده شده',
};
export const cooperationLabels = {
  restaurant: 'رستوران',
  accommodation: 'اقامتگاه',
  guide: 'همیار و راهنمای سفر',
  media: 'رسانه و روایت',
  service: 'ارائه خدمات',
  employee: 'معرفی همکار مجموعه',
};
export const scopeLabels = {
  platform: 'کل سامانه',
  restaurant: 'رستوران',
  accommodation: 'اقامتگاه',
};
export async function api(path, body, options = {}) {
  const response = await fetch('/api/identity' + path, {
    cache: 'no-store',
    ...options,
    ...(body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  });
  const result = await response.json();
  if (!response.ok)
    throw Object.assign(Error(result.error || 'انجام درخواست ممکن نشد.'), {
      status: response.status,
    });
  return result;
}
export function link(label, href, className = '') {
  const a = element('a', label, className);
  a.href = href;
  return a;
}
export function button(label, action, className = '') {
  const b = element('button', label, className);
  b.type = 'button';
  b.onclick = async () => {
    b.disabled = true;
    try {
      await action();
    } catch (error) {
      (b.closest('section,article') || b.parentElement)?.append(
        notice(error.message || 'انجام درخواست ممکن نشد.', 'error'),
      );
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
export function field(
  label,
  {
    name = '',
    value = '',
    type = 'text',
    required = false,
    maxLength = 200,
    options,
    rows = 3,
  } = {},
) {
  const wrap = element('label', label, 'field');
  const input = element(options ? 'select' : type === 'textarea' ? 'textarea' : 'input');
  if (options)
    for (const option of options) {
      const [key, label] = Array.isArray(option) ? option : [option, option];
      const item = element('option', label);
      item.value = key;
      input.append(item);
    }
  else if (type === 'textarea') input.rows = rows;
  else input.type = type;
  Object.assign(input, { name, required, value, maxLength });
  wrap.append(input);
  return { wrap, input };
}
export function notice(text, kind = 'info') {
  const node = element('p', text, 'notice ' + kind);
  node.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  return node;
}
export function card(title, description = '') {
  const node = element('section', '', 'access-card');
  node.append(element('h2', title));
  if (description) node.append(element('p', description, 'muted'));
  return node;
}
export function formWithStatus(saveLabel, onSave) {
  const form = element('form', '', 'access-form'),
    controls = element('div', '', 'form-fields'),
    submit = element('button', saveLabel, 'primary'),
    status = notice('');
  submit.type = 'submit';
  form.append(controls, submit, status);
  form.onsubmit = async (event) => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = 'در حال ذخیره…';
    status.className = 'notice';
    try {
      await onSave(new FormData(form), status);
      if (status.textContent === 'در حال ذخیره…') status.textContent = 'ذخیره شد.';
    } catch (error) {
      status.textContent = error.message;
      status.className = 'notice error';
    } finally {
      submit.disabled = false;
    }
  };
  return { form, controls, submit, status };
}
export function badge(value) {
  return element('span', stateLabels[value] || value, 'badge state-' + value);
}
export function table(headers, rows) {
  const wrap = element('div', '', 'table-scroll');
  wrap.tabIndex = 0;
  const t = element('table'),
    head = element('thead'),
    headRow = element('tr'),
    body = element('tbody');
  t.className = 'responsive-data-table';
  for (const label of headers) {
    const th = element('th', label);
    th.scope = 'col';
    headRow.append(th);
  }
  head.append(headRow);
  for (const values of rows) {
    const row = element('tr');
    for (const [index, value] of values.entries()) {
      const td = element('td');
      td.dataset.label = headers[index] || '';
      const content = element('div', '', 'table-cell-value');
      if (value instanceof Node) content.append(value);
      else content.textContent = value ?? '—';
      td.append(content);
      row.append(td);
    }
    body.append(row);
  }
  t.append(head, body);
  wrap.append(t);
  return wrap;
}
export async function loadInto(host, loader) {
  host.replaceChildren(notice('در حال دریافت…'));
  try {
    await loader();
  } catch (error) {
    host.replaceChildren(
      notice(error.message, 'error'),
      button('تلاش دوباره', () => loadInto(host, loader)),
    );
  }
}
