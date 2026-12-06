import {
  element as el,
  api,
  field,
  formWithStatus,
  card,
  button,
  scopeLabels,
} from '../../shared/account-ui.mjs';
import {roleScopeGroups,roleScopeOptions} from './role-presentation.mjs';
export async function renderRoles(host, context) {
  host.append(
    el('h2', 'نقش‌ها و دسترسی‌ها'),
    el(
      'p',
      'نقش، مجموعه‌ای از مجوزهای مشخص است. هنگام واگذاری، مجموعه و پایان اعتبار نیز تعیین می‌شود.',
      'muted',
    ),
  );
  const editor=el('div'), listing=el('div');
  const roles=context.catalog.roles, fa=new Intl.NumberFormat('fa-IR');
  const filter=field('نمایش نقش‌ها',{options:[['','همهٔ '+fa.format(roles.length)+' نقش'],...roleScopeOptions(roles)]});
  host.append(el('p','«مسافر» نقش پیش‌فرض حساب فعال است. نقش‌های رستوران و اقامتگاه فقط برای مجموعهٔ تعیین‌شده اعمال می‌شوند. «مدیر کل همسفر» جایگاه جداگانه است و همهٔ نقش‌ها را خودکار دارد.','muted'));
  if(context.catalog.canManageRoles)host.append(button('ساخت نقش تازه',()=>edit()));
  host.append(editor,filter.wrap,listing);
  function showCatalog(){
    listing.replaceChildren();
    for(const {scope,label,roles:items} of roleScopeGroups(roles)){
      if(!items.length||(filter.input.value&&filter.input.value!==scope))continue;
      const group=el('section','','management-role-catalog');
      group.append(el('h3',label+' · '+fa.format(items.length)+' نقش'));
      for(const role of items){
        const block=card(role.name,role.description);
        block.append(el('p','محدوده: '+scopeLabels[role.scopeType]),
          el('span',role.key==='traveler'?'پیش‌فرض هر حساب فعال':role.builtIn?'قالب سیستمی':'قالب سفارشی','badge'));
        if(role.permissions.length){
          const list=el('ul');
          for(const key of role.permissions)list.append(el('li',context.catalog.permissions.find(p=>p.key===key)?.label||key));
          block.append(list);
        }
        if(!role.builtIn&&context.catalog.canManageRoles)block.append(button('ویرایش نقش',()=>edit(role)));
        group.append(block);
      }
      listing.append(group);
    }
  }
  filter.input.onchange=showCatalog;
  showCatalog();
  function edit(existing) {
    editor.replaceChildren();
    const section = card(existing ? 'ویرایش ' + existing.name : 'تعریف نقش تازه');
    editor.append(section);
    const form = formWithStatus('ذخیره قالب نقش', async (values, status) => {
      const selected = [...checks.querySelectorAll('input:checked')].map((i) => i.value);
      await api('/admin/roles/save', {
        key: existing?.key || 'custom_role_' + crypto.randomUUID().replaceAll('-', '').slice(0, 12),
        name: values.get('name'),
        description: values.get('description'),
        scopeType: scope.input.value,
        permissions: selected,
        version: existing?.version,
        reason: values.get('reason'),
      });
      status.textContent = 'نقش ذخیره شد؛ برای واگذاری از پرونده کاربر استفاده کن.';
      await context.reload();
    });
    const scope = field('محدوده نقش', {
        options: Object.entries(scopeLabels),
        value: existing?.scopeType || 'platform',
      }),
      checks = el('div', '', 'permission-options');
    function update() {
      checks.replaceChildren();
      for (const permission of context.catalog.permissions.filter((p) =>
        scope.input.value === 'platform'
          ? p.scope === 'platform'
          : p.scope === 'business' || p.scope === scope.input.value,
      )) {
        const label = el('label'),
          input = el('input');
        input.type = 'checkbox';
        input.value = permission.key;
        input.checked = existing?.permissions.includes(permission.key) || false;
        label.append(input, document.createTextNode(permission.label));
        checks.append(label);
      }
    }
    scope.input.onchange = update;
    update();
    form.controls.append(
      field('نام قابل فهم نقش', {
        name: 'name',
        required: true,
        value: existing?.name || '',
        maxLength: 80,
      }).wrap,
      field('شرح مسئولیت', {
        name: 'description',
        type: 'textarea',
        value: existing?.description || '',
        maxLength: 300,
      }).wrap,
      scope.wrap,
      checks,
      field('دلیل ایجاد یا تغییر', { name: 'reason', required: true, maxLength: 500 }).wrap,
    );
    section.append(form.form);
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
