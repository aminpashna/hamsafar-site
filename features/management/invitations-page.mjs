import { element as el, api, field, formWithStatus, notice, button, badge, date } from '../../shared/account-ui.mjs';

import { baseTravelerRow, roleChoice, roleResources, roleScopeGroups } from './role-presentation.mjs';
const formatCount = new Intl.NumberFormat('fa-IR');
export async function renderInvitations(host, context) {
  host.append(el('h2', 'افزودن و دعوت کاربر'), el('p',
    'فرد با همان حساب وارد می‌شود. دعوت ایمیل ارسال نمی‌کند؛ پیوند ساخته‌شده را خودت به او بده.', 'muted'));
  const selections = [], summary = notice('نقش مسافر خودکار فعال است؛ هنوز نقش دیگری برای این دعوت انتخاب نشده.');
  function updateSummary() {
    const checked = selections.filter((r) => r.check.checked);
    summary.textContent = checked.length ? formatCount.format(checked.length) + ' نقش اضافه پس از پذیرش دعوت فعال می‌شود؛ مسافر نقش پیش‌فرض است.' :
      'نقش مسافر خودکار فعال است؛ هنوز نقش دیگری برای این دعوت انتخاب نشده.';
  }
  const form = formWithStatus('ساخت پیوند دعوت', async (values, status) => {
    const roles = selections.filter((r) => r.check.checked).map(({ role, scope }) => {
      if (scope && !scope.input.value) throw Error('برای «' + role.name + '» مجموعه را انتخاب کن.');
      return { roleKey: role.key, scopeType: role.scopeType, scopeId: scope?.input.value || '*' };
    });
    const result = await api('/admin/invitations', {
      email: values.get('email'), name: values.get('name'), reason: values.get('reason'), roles,
    });
    const area = field('پیوند دعوت — اعتبار هفت روز', { value: result.url, type: 'textarea' });
    area.input.readOnly = true; area.input.dir = 'ltr';
    status.replaceChildren(el('span', 'دعوت ساخته شد. '), area.wrap,
      button('کپی پیوند', async () => {
        try {
          await navigator.clipboard.writeText(result.url);
          status.prepend(el('span', 'پیوند کپی شد. '));
        } catch { area.input.focus(); area.input.select(); }
      }));
    await list();
  });
  form.controls.append(
    field('نام فرد', { name: 'name', maxLength: 80 }).wrap,
    field('ایمیل حسابی که با آن وارد می‌شود', { name: 'email', type: 'email', required: true, maxLength: 254 }).wrap,
  );
  const group=el('fieldset','','role-choice-list');
  group.append(el('legend','نقش‌ها پس از پذیرش دعوت'),baseTravelerRow());
  if(context.isOwner){
    group.append(el('p','نقش‌های اضافه اختیاری‌اند. برای نقش رستوران یا اقامتگاه، مجموعهٔ مربوط به همان نقش را انتخاب کن.','muted'));
    for(const {scope:type,label:name,roles} of roleScopeGroups(context.catalog.roles)){
      const definitions=roles.filter(r=>r.key!=='traveler');
      if(!definitions.length)continue;
      const resources=roleResources(context,type);
      const section=el('details','','list-card invite-role-group'), grid=el('div','','invite-role-grid');
      section.open=true;
      section.append(el('summary',name+' · '+formatCount.format(definitions.length)+' نقش اضافه'));
      if(!resources.length) section.append(el('p','این نقش‌ها موجودند. تا مجموعه‌ای تأیید نشود نمی‌شود آن‌ها را در دعوت فعال کرد.','muted'));
      for(const role of definitions){
        const row=el('div');
        const {label,input:check}=roleChoice(role,{disabled:!resources.length});
        row.append(label);
        const scope=type==='platform'||!resources.length?null:field('محدودهٔ «'+role.name+'»',{
          options:[['','مجموعه را انتخاب کن'],...resources],
        });
        if(scope){scope.wrap.hidden=true;scope.input.disabled=true;row.append(scope.wrap);}
        check.onchange=()=>{
          if(scope){scope.wrap.hidden=!check.checked;scope.input.required=check.checked;scope.input.disabled=!check.checked;}
          updateSummary();
        };
        selections.push({check,role,scope});grid.append(row);
      }
      section.append(grid);group.append(section);
    }
    form.controls.append(group,summary);
  }else form.controls.append(group,notice('تعیین نقش‌های اضافه در دعوت فقط در اختیار مدیر کل است.'));
  form.controls.append(field('دلیل دعوت', { name: 'reason', required: true, maxLength: 500 }).wrap);
  host.append(form.form);
  const items = el('div'); host.append(items);
  async function list() {
    const data = await api('/admin/invitations');
    items.replaceChildren(el('h3', 'دعوت‌های اخیر'));
    for (const invitation of data.items) {
      const row = el('article', '', 'list-card');
      row.append(el('h3', invitation.display_name || invitation.email), el('p', invitation.email),
        badge(invitation.status), el('p', 'پایان اعتبار: ' + date(invitation.expires_at)));
      const grants = invitation.roles || [];
      if (grants.length) {
        const roles = el('ul');
        for (const entry of grants) {
          const label = context.catalog.roles.find((r) => r.key === entry.roleKey)?.name || entry.roleKey;
          roles.append(el('li', label + ' · ' + (entry.scopeType === 'platform' ? 'کل سامانه' :
            context.resourceName(entry.scopeType, entry.scopeId))));
        }
        row.append(roles);
      } else row.append(el('p', 'بدون نقش اضافه', 'muted'));
      if (invitation.status === 'pending') {
        const revoke = formWithStatus('لغو دعوت', async (values) => {
          await api('/admin/invitations/revoke', { id: invitation.id, reason: values.get('reason') });
          await list();
        });
        revoke.controls.append(field('دلیل لغو', { name: 'reason', required: true }).wrap);
        row.append(revoke.form);
      }
      items.append(row);
    }
  }
  await list();
}
