import {
  element as el,
  api,
  field,
  formWithStatus,
  card,
  notice,
  button,
  table,
  badge,
  scopeLabels,
} from '../../shared/account-ui.mjs';
export async function renderWorkspaces(host) {
  host.append(
    el('h2', 'محیط کاری من'),
    el(
      'p',
      'هر محیط، داده‌ها و اختیارات همان مجموعه را دارد. معرفی همکار جدید از بخش درخواست همکاری انجام می‌شود.',
    ),
  );
  const { items } = await api('/workspaces');
  if (!items.length) {
    host.append(
      notice(
        'هنوز نقش فعال برای اداره مجموعه‌ای نداری. درخواست همکاری را ثبت کن یا از تیم همسفر پیگیری کن.',
      ),
    );
    return;
  }
  const selection = field('مجموعه فعال', {
      options: items.map((r) => [r.type + ':' + r.id, scopeLabels[r.type] + ' — ' + r.name]),
    }),
    body = el('div');
  host.append(selection.wrap, body);
  async function load() {
    const resource = items.find((r) => r.type + ':' + r.id === selection.input.value);
    body.replaceChildren();
    body.append(notice('محیط فعال: ' + resource.name + '؛ ' + resource.roleNames.join('، ')));
    if (resource.permissions.includes('reservations.read')) {
      const { items: bookings } = await api(
        '/workspace/reservations?' + new URLSearchParams({ type: resource.type, id: resource.id }),
      );
      body.append(
        table(
          ['مهمان', 'تاریخ', 'وضعیت', 'عملیات'],
          bookings.map((b) => {
            const controls = el('div', '', 'actions');
            if (resource.permissions.includes('reservations.manage'))
              for (const [action, label] of b.state === 'pending'
                ? [
                    ['accept', 'تأیید رزرو'],
                    ['decline', 'رد رزرو'],
                  ]
                : resource.type === 'restaurant' && b.state === 'confirmed'
                  ? [['seat', 'ثبت پذیرش']]
                  : resource.type === 'restaurant' && b.state === 'seated'
                    ? [['complete', 'پایان پذیرایی']]
                    : []) {
                controls.append(
                  button(label, async () => {
                    try {
                      await api('/workspace/action', {
                        type: resource.type,
                        scopeId: resource.id,
                        action: 'reservation',
                        payload: { id: b.id, action },
                      });
                      await load();
                    } catch (e) {
                      body.prepend(notice(e.message, 'error'));
                    }
                  }),
                );
              }
            if (resource.type === 'restaurant' && resource.permissions.includes('payments.record'))
              controls.append(button('ثبت دریافت', () => payment(resource, b.id)));
            return [
              b.guest_name,
              (b.date || b.arrival) + (b.departure ? ' تا ' + b.departure : ''),
              badge(b.state),
              controls,
            ];
          }),
        ),
      );
      if (!bookings.length) body.append(notice('رزروی برای این مجموعه ثبت نشده است.'));
    }
    if (resource.type === 'restaurant' && resource.permissions.includes('inventory.manage')) {
      const menu = await api('/workspace/menu?id=' + resource.id),
        section = card('موجودی روزانه غذا');
      if (!menu.items.length) section.append(notice('ابتدا مالک مجموعه باید منو را تکمیل کند.'));
      else {
        const form = formWithStatus('ذخیره موجودی', async (values) => {
          await api('/workspace/action', {
            type: resource.type,
            scopeId: resource.id,
            action: 'inventory',
            payload: {
              itemId: values.get('itemId'),
              date: values.get('date'),
              service: values.get('service'),
              quantity: Number(values.get('quantity')),
            },
          });
          form.status.textContent = 'موجودی ذخیره شد.';
        });
        form.controls.append(
          field('غذا', { name: 'itemId', options: menu.items.map((m) => [m.id, m.name]) }).wrap,
          field('تاریخ میلادی', { name: 'date', type: 'date', required: true }).wrap,
          field('وعده', {
            name: 'service',
            options: [
              ['breakfast', 'صبحانه'],
              ['lunch', 'ناهار'],
              ['dinner', 'شام'],
            ],
          }).wrap,
          field('تعداد موجود', { name: 'quantity', type: 'number', required: true }).wrap,
        );
        section.append(form.form);
      }
      body.append(section);
    }
    if (resource.type === 'accommodation' && resource.permissions.includes('inventory.manage')) {
      const form = formWithStatus('ذخیره تقویم ظرفیت', async (values) => {
        await api('/workspace/action', {
          type: resource.type,
          scopeId: resource.id,
          action: 'calendar',
          payload: {
            start: values.get('start'),
            end: values.get('end'),
            state: values.get('state'),
            price: values.get('price') ? Number(values.get('price')) : null,
          },
        });
        form.status.textContent = 'تقویم ظرفیت به‌روز شد.';
      });
      form.controls.append(
        field('از تاریخ میلادی', { name: 'start', type: 'date', required: true }).wrap,
        field('تا تاریخ میلادی — روز آخر شامل نمی‌شود', {
          name: 'end',
          type: 'date',
          required: true,
        }).wrap,
        field('وضعیت ظرفیت', {
          name: 'state',
          options: [
            ['open', 'باز'],
            ['blocked', 'بسته'],
          ],
        }).wrap,
        field('قیمت هر شب به تومان — اختیاری', { name: 'price', type: 'number' }).wrap,
      );
      body.append(card('مدیریت تقویم'));
      body.lastChild.append(form.form);
    }
  }
  function payment(resource, id) {
    const section = card(
      'ثبت دریافت برای رزرو',
      'فقط مبلغ واقعاً دریافت‌شده خارج از سامانه را ثبت کن. این اقدام پرداخت آنلاین انجام نمی‌دهد.',
    );
    const form = formWithStatus('ثبت دریافت خارج از سامانه', async (values) => {
      await api('/workspace/action', {
        type: resource.type,
        scopeId: resource.id,
        action: 'payment',
        payload: {
          id,
          amount: Number(values.get('amount')),
          kind: values.get('kind'),
          reference: values.get('reference'),
          note: values.get('note'),
        },
      });
      section.replaceChildren(notice('دریافت ثبت شد. برای اصلاح، رویداد مالی جدا ثبت شود.'));
    });
    form.controls.append(
      field('نوع دریافت', {
        name: 'kind',
        options: [
          ['deposit', 'بیعانه'],
          ['settlement', 'تسویه صورتحساب'],
          ['refund', 'بازپرداخت'],
        ],
      }).wrap,
      field('مبلغ به تومان', { name: 'amount', type: 'number', required: true }).wrap,
      field('شماره رسید یا مرجع یکتا', { name: 'reference', required: true, maxLength: 120 }).wrap,
      field('توضیح', { name: 'note', type: 'textarea', maxLength: 500 }).wrap,
    );
    section.append(form.form);
    body.append(section);
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  selection.input.onchange = () =>
    void load().catch((e) => body.replaceChildren(notice(e.message, 'error')));
  await load();
}
