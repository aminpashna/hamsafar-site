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
} from '../../shared/account-ui.mjs';
export async function renderSupport(host, context = {}, staff = true) {
  const prefix = staff ? '/admin/support' : '/support';
  host.append(el('h2', staff ? 'رسیدگی به پشتیبانی' : 'پشتیبانی من'));
  const list = el('div'),
    detail = el('div');
  if (!staff) {
    const form = formWithStatus('ثبت درخواست پشتیبانی', async (values, status) => {
      await api(prefix, { subject: values.get('subject'), message: values.get('message') });
      status.textContent = 'درخواست ثبت شد.';
      form.form.reset();
      await load();
    });
    form.controls.append(
      field('موضوع', { name: 'subject', required: true, maxLength: 120 }).wrap,
      field('شرح درخواست', { name: 'message', required: true, type: 'textarea', maxLength: 3000 })
        .wrap,
    );
    host.append(form.form);
  }
  host.append(list, detail);
  async function load() {
    const data = await api(prefix);
    list.replaceChildren();
    if (!data.items.length) list.append(notice('پرونده‌ای برای نمایش نیست.'));
    for (const t of data.items) {
      const row = el('article', '', 'list-card');
      row.append(el('h3', t.subject), badge(t.status), el('p', date(t.updated_at)));
      if (staff && !t.assigned_to && context.permissions?.includes('support.reply'))
        row.append(
          button('پذیرش مسئولیت پرونده', async () => {
            try {
              await api(prefix, { id: t.id, action: 'claim' });
              await load();
              await open(t.id);
            } catch (e) {
              row.append(notice(e.message, 'error'));
            }
          }),
        );
      else row.append(button('مشاهده گفتگو', () => open(t.id)));
      list.append(row);
    }
  }
  async function open(id) {
    try {
      const data = await api(prefix + '?id=' + id),
        section = card(data.ticket.subject);
      detail.replaceChildren(section);
      for (const message of data.messages) {
        const block = el('article', '', 'message ' + message.author_kind);
        block.append(
          el('strong', message.author_kind === 'staff' ? 'تیم همسفر' : 'پیام شما'),
          el('p', message.message),
          el('small', date(message.created_at)),
        );
        section.append(block);
      }
      if (
        data.ticket.status !== 'closed' &&
        (!staff || context.permissions.includes('support.reply'))
      ) {
        const form = formWithStatus('ارسال پاسخ', async (values) => {
          await api(prefix, { id, version: data.ticket.version, message: values.get('message') });
          await load();
          await open(id);
        });
        form.controls.append(
          field('پاسخ', { name: 'message', type: 'textarea', required: true, maxLength: 3000 })
            .wrap,
        );
        section.append(
          form.form,
          button('بستن پرونده', async () => {
            await api(prefix, { id, action: 'close' });
            await load();
            await open(id);
          }),
        );
      }
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      detail.replaceChildren(notice(e.message, 'error'));
    }
  }
  await load();
}
