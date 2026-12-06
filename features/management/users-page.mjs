import {
  element as el,
  api,
  field,
  formWithStatus,
  card,
  notice,
  button,
  badge,
  table,
  date,
  scopeLabels,
  loadInto,
} from '../../shared/account-ui.mjs';

import { baseTravelerRow, roleChoice, roleResources, roleScopeOptions } from './role-presentation.mjs';

export async function renderUsers(host, context) {
  host.append(el('h2', 'کاربران همسفر'), el('p',
    'پرونده، اطلاعات و نقش‌های هر کاربر؛ ویرایش فقط توسط مدیر کل همسفر.', 'muted'));
  const directory = el('div'), detail = el('div', '', 'user-detail'),
    search = field('جست‌وجوی نام یا ایمیل', { type: 'search' }), results = el('div');
  const roleFilter = field('فیلتر نقش', {
    value: '',
    options: [
      ['', 'همه نقش‌ها'],
      ['platform_owner', 'مدیر کل همسفر'],
      ...context.catalog.roles.map((role) => [role.key, role.name]),
    ],
  });
  detail.hidden = true;
  const searchForm = el('form', '', 'search-form'), submit = el('button', 'جست‌وجو');
  submit.type = 'submit';
  searchForm.append(search.wrap, roleFilter.wrap, submit, button('پاک‌کردن فیلترها', async () => {
    search.input.value = ''; roleFilter.input.value = ''; offset = 0;
    await load();
  }));
  directory.append(searchForm,
    el('p', 'هر کاربر می‌تواند چند نقش فعال داشته باشد؛ مسافر نقش پایه همه حساب‌هاست. مدیر کل همه نقش‌ها را به‌صورت خودکار دارد.', 'muted'), results);
  host.append(directory, detail);
  let offset = 0, selectedId = null, viewGeneration = 0, listGeneration = 0;
  async function load() {
    const generation = ++listGeneration;
    const data = await api('/admin/users?' + new URLSearchParams({
      q: search.input.value, role: roleFilter.input.value, offset,
    }));
    if (generation !== listGeneration) return;
    results.replaceChildren();
    if (!data.items.length) results.append(notice('کاربری مطابق این جست‌وجو پیدا نشد.'));
    else results.append(table(['کاربر', 'ایمیل', 'نقش‌ها', 'وضعیت', 'آخرین ورود', 'پرونده'],
      data.items.map((u) => {
        const open = context.isOwner ? button('مشاهده', () => showUser(u.user_id)) : 'ویژه مدیر کل';
        if (context.isOwner) open.dataset.userId = u.user_id;
        const roles = el('div', '', 'user-role-badges');
        if (u.roles.some((r) => r.key === 'platform_owner')) {
          roles.append(el('span', 'مدیر کل همسفر', 'badge'), el('span', 'همه نقش‌ها · خودکار', 'badge'));
        } else for (const role of u.roles) roles.append(el('span', role.name + (role.key === 'traveler' ? ' · پیش‌فرض' : ''), 'badge'));
        return [u.display_name || 'کاربر همسفر', u.email || 'پس از ورود تکمیل می‌شود', roles,
          badge(u.status), u.last_seen_at ? date(u.last_seen_at) : 'هنوز وارد نشده', open];
      })));
    const paging = el('div', '', 'actions');
    if (offset) paging.append(button('صفحه قبل', async () => { offset = Math.max(0, offset - 30); await load(); }));
    if (data.hasMore) paging.append(button('صفحه بعد', async () => { offset = data.nextOffset; await load(); }));
    results.append(paging);
  }
  searchForm.onsubmit = (event) => {
    event.preventDefault(); offset = 0;
    void load().catch((e) => results.replaceChildren(notice(e.message, 'error')));
  };
  roleFilter.input.onchange = () => {
    offset = 0;
    void load().catch((e) => results.replaceChildren(notice(e.message, 'error')));
  };
  if (context.isOwner && context.permissions.includes('users.invite')) directory.prepend(
    button('همگام‌سازی کاربران قبلی', async () => {
      const result = await api('/admin/users/import', {});
      await load();
      results.prepend(notice(result.count + ' پروفایل منتقل شد.' +
        (result.hasMore ? ' برای ادامه دوباره همگام‌سازی را بزن.' : '')));
    }));
  function backToUsers() {
    viewGeneration++;
    detail.hidden = true; detail.replaceChildren(); directory.hidden = false;
    const trigger = [...results.querySelectorAll('button[data-user-id]')]
      .find((b) => b.dataset.userId === selectedId);
    (trigger || search.input).focus();
  }
  function roleEditor(grant, existing, onSaved) {
    const definitions = context.catalog.roles;
    const type = field('نوع محدوده نقش‌ها', { name: 'scopeType', value: grant.scope_type,
      options: roleScopeOptions(definitions) });
    const scope = field('مجموعه و محدوده', { name: 'scope', options: [] });
    const initial = grant.expires_at
      ? new Date(grant.expires_at - new Date(grant.expires_at).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
    const expires = field('پایان اعتبار اختیاری', { name: 'expires', type: 'datetime-local', value: initial });
    const choices = el('fieldset', '', 'role-choice-list role-choice-edit');
    const note = el('p', '', 'muted');
    note.setAttribute('aria-live', 'polite');
    const editor = formWithStatus('ذخیره نقش‌های انتخاب‌شده', async (values) => {
      const roleKeys = [...choices.querySelectorAll('input:checked:not(:disabled)')].map((input) => input.value);
      if (!roleKeys.length || !scope.input.value) throw Error('حداقل یک نقش و محدوده‌اش را انتخاب کن.');
      const result = await api('/admin/roles/update', {
        id: grant.id, version: grant.version, roleKeys, scopeType: type.input.value, scopeId: scope.input.value,
        expiresAt: expires.input.value === initial ? (grant.expires_at || null)
          : expires.input.value ? new Date(expires.input.value).valueOf() : null,
        reason: values.get('reason'),
      });
      const additions = result.added ? ' ' + new Intl.NumberFormat('fa-IR').format(result.added) + ' نقش دیگر اضافه شد.' : '';
      await onSaved('ویرایش نقش‌ها ذخیره شد.' + additions);
    });
    function updateSummary() {
      const checked = [...choices.querySelectorAll('input:checked:not(:disabled)')];
      const hasCurrent = checked.some((input) => input.value === grant.role_key) &&
        type.input.value === grant.scope_type && scope.input.value === grant.scope_id;
      editor.submit.disabled = !scope.input.value || checked.length === 0;
      note.textContent = !scope.input.value ? 'برای انتخاب این نقش‌ها، یک مجموعهٔ تأییدشده را تعیین کن.'
        : !checked.length ? 'حداقل یک نقش را انتخاب کن.'
        : hasCurrent ? 'نقش فعلی حفظ می‌شود. نقش‌های دیگری که تیک می‌زنی به آن اضافه می‌شوند.'
        : 'این واگذاری با انتخاب جدید جایگزین می‌شود. بقیهٔ واگذاری‌های کاربر دست‌نخورده می‌مانند.';
    }
    function renderChoices() {
      choices.replaceChildren(el('legend', 'نقش‌ها (انتخاب چند مورد)'), baseTravelerRow());
      for (const role of definitions.filter((r) => r.scopeType === type.input.value && r.key !== 'traveler')) {
        const isCurrent = role.key === grant.role_key && type.input.value === grant.scope_type &&
          scope.input.value === grant.scope_id;
        const already = existing.some((r) => r.id !== grant.id && r.role_key === role.key &&
          r.scope_type === type.input.value && r.scope_id === scope.input.value);
        choices.append(roleChoice(role,{
          checked:isCurrent,disabled:!scope.input.value||already,
          note:already?'این واگذاری قبلاً ثبت شده و در اینجا دوباره تغییر نمی‌کند.':'',
        }).label);
      }
      updateSummary();
    }
    function updateScopes() {
      const isPlatform = type.input.value === 'platform';
      const options = roleResources(context,type.input.value);
      scope.input.replaceChildren(...options.map(([id, name]) => {
        const option = el('option', name); option.value = id; return option;
      }));
      if (type.input.value === grant.scope_type && options.some(([id]) => id === grant.scope_id))
        scope.input.value = grant.scope_id;
      else if (!isPlatform) scope.input.prepend(Object.assign(el('option', 'مجموعه را انتخاب کن'), { value: '', selected: true }));
      scope.input.disabled = !options.length;
      scope.wrap.hidden = isPlatform;
      renderChoices();
    }
    type.input.onchange = updateScopes;
    scope.input.onchange = renderChoices;
    choices.onchange = updateSummary;
    editor.controls.append(type.wrap, scope.wrap, choices, note, expires.wrap,
      field('دلیل تغییر نقش‌ها', { name: 'reason', required: true, minLength: 3, maxLength: 500 }).wrap);
    updateScopes();
    return editor.form;
  }
  function multipleRoleEditor(id, onSaved) {
    const scopeType = field('نوع محدوده نقش‌ها',{value:'platform',options:roleScopeOptions(context.catalog.roles)});
    const scope = field('مجموعه',{options:[]}), choices = el('fieldset','','role-choice-list role-choice-edit');
    const expires = field('پایان اعتبار اختیاری',{type:'datetime-local'}), note=el('p','','muted');
    const picks=()=>[...choices.querySelectorAll('input:checked:not(:disabled)')];
    const form = formWithStatus('افزودن نقش‌های انتخاب‌شده',async (values)=>{
      const roles=picks().map(input=>({roleKey:input.value,scopeType:scopeType.input.value,scopeId:scope.input.value}));
      if(!roles.length||!scope.input.value)throw Error('حداقل یک نقش اضافه و محدودهٔ آن را انتخاب کن.');
      const result=await api('/admin/roles/assign-many',{userId:id,roles,
        expiresAt:expires.input.value?new Date(expires.input.value).valueOf():null,reason:values.get('reason')});
      await onSaved(result.count+' نقش ثبت شد؛ نقش‌های قبلی حفظ شدند.');
    });
    function updateSummary(){form.submit.disabled=!picks().length||!scope.input.value;}
    function showChoices(){
      choices.replaceChildren(el('legend','نقش‌ها؛ می‌توانی چند مورد را انتخاب کنی'),baseTravelerRow());
      for(const role of context.catalog.roles.filter(r=>r.scopeType===scopeType.input.value&&r.key!=='traveler'))
        choices.append(roleChoice(role,{disabled:!scope.input.value}).label);
      note.textContent=scope.input.value?'نقش‌های دیگر کاربر با این انتخاب حذف نمی‌شوند.':
        'برای انتخاب این نقش‌ها، یک مجموعهٔ تأییدشده را تعیین کن.';
      updateSummary();
    }
    function updateScopes(){
      const type=scopeType.input.value, options=roleResources(context,type);
      scope.input.replaceChildren(...(type==='platform'?options:[['','مجموعه را انتخاب کن'],...options]).map(([id,name])=>{
        const option=el('option',name);option.value=id;return option;
      }));
      scope.wrap.hidden=type==='platform';scope.input.disabled=!options.length;
      showChoices();
    }
    scopeType.input.onchange=updateScopes;scope.input.onchange=showChoices;choices.onchange=updateSummary;
    form.controls.append(scopeType.wrap,scope.wrap,choices,note,expires.wrap,
      field('دلیل افزودن نقش‌ها',{name:'reason',required:true,maxLength:500}).wrap);
    updateScopes();return form.form;
  }
  async function showUser(id, message = '') {
    if (!context.isOwner) return;
    const generation = ++viewGeneration;
    selectedId = id; directory.hidden = true; detail.hidden = false;
    const content = el('div');
    detail.replaceChildren(button('بازگشت به فهرست کاربران', backToUsers), content);
    detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
    await loadInto(content, async () => {
      const data = await api('/admin/user?id=' + encodeURIComponent(id));
      if (generation !== viewGeneration) return;
      const section = card(data.user.display_name || 'پرونده کاربر', data.user.email);
      const heading = section.querySelector('h2'); heading.tabIndex = -1;
      if (message) section.append(notice(message));
      section.append(badge(data.user.status), el('p', 'عضویت: ' + date(data.user.created_at)),
        el('p', 'آخرین ورود: ' + (data.user.last_seen_at ? date(data.user.last_seen_at) : 'هنوز وارد نشده')));
      if (data.isOwner) section.append(notice('مدیر کل همه نقش‌های فعلی و آینده را به‌صورت خودکار دارد. این دسترسی‌ها به واگذاری دستی نیاز ندارند و قابل لغو نیستند.'));
      const refresh = async (message) => { await load(); await showUser(id, message); };
      const profile = formWithStatus('ذخیره اطلاعات کاربر', async (values) => {
        await api('/admin/users/update', { userId: id, version: data.user.access_version,
          name: values.get('name'), phone: values.get('phone'), city: values.get('city'),
          interests: values.get('interests'), reason: values.get('reason') });
        await refresh('اطلاعات کاربر ذخیره شد.');
      });
      profile.controls.classList.add('two-columns');
      const email = field('ایمیل ورود با ChatGPT', { value: data.user.email, type: 'email' });
      email.input.readOnly = true; email.input.dir = 'ltr';
      const phone = field('شماره تماس', { name: 'phone', type: 'tel', value: data.user.phone, maxLength: 20 });
      phone.input.dir = 'ltr';
      profile.controls.append(
        field('نام و نام خانوادگی', { name: 'name', value: data.user.display_name, required: true, maxLength: 80 }).wrap,
        email.wrap, phone.wrap,
        field('شهر محل سکونت', { name: 'city', value: data.user.city, maxLength: 80 }).wrap,
        field('علایق سفر', { name: 'interests', type: 'textarea', value: data.user.interests, maxLength: 1000 }).wrap,
        field('دلیل ویرایش اطلاعات', { name: 'reason', required: true, maxLength: 500 }).wrap);
      section.append(el('h3', 'اطلاعات کاربری'),
        el('p', 'ایمیل ورود از حساب ChatGPT خوانده می‌شود و در این فرم قابل تغییر نیست.', 'muted'), profile.form,
        el('h3', 'نقش‌ها و دسترسی‌های کاربر'));
      const effective = el('div', '', 'user-role-badges');
      for (const role of [...new Map((data.effectiveRoles || []).map((r) => [r.key, r])).values()])
        effective.append(el('span', role.name + (role.key === 'traveler' ? ' · پیش‌فرض' : role.inherited ? ' · خودکار' : ''), 'badge'));
      section.append(effective);
      if (!data.isOwner && !data.assignments.length) section.append(notice('نقش مسافر فعال است؛ می‌توانی چند نقش دیگر به این حساب اضافه کنی.'));
      if (data.assignments.length) section.append(el('h3', 'واگذاری‌های ثبت‌شده'));
      if (data.isOwner && data.assignments.length) section.append(notice('لغو واگذاری دستی، دسترسی خودکار مدیر کل را تغییر نمی‌دهد.'));
      for (const grant of data.assignments) {
        const block = el('article', '', 'list-card');
        block.append(el('h3', grant.roleName),
          el('p', scopeLabels[grant.scope_type] + '؛ ' + context.resourceName(grant.scope_type, grant.scope_id)),
          badge(grant.status), el('p', 'پایان اعتبار: ' + date(grant.expires_at)));
        if (grant.status === 'active') {
          const editArea = el('div');
          if (!data.isOwner) block.append(button('ویرایش نقش', () => {
            editArea.replaceChildren(roleEditor(grant, data.assignments, refresh),
              button('بستن ویرایش نقش', () => editArea.replaceChildren()));
            editArea.querySelector('select')?.focus();
          }), editArea);
          const revoke = formWithStatus('لغو این نقش', async (values) => {
            await api('/admin/roles/revoke', { id: grant.id, version: grant.version, reason: values.get('reason') });
            await refresh('نقش لغو شد.');
          });
          revoke.controls.append(field('دلیل لغو نقش', { name: 'reason', required: true, maxLength: 500 }).wrap);
          block.append(revoke.form);
        }
        section.append(block);
      }
      if (!data.isOwner && context.catalog.roles.length) section.append(el('h3', 'افزودن چند نقش'), multipleRoleEditor(id, refresh));
      if (!data.isOwner) {
        const statusForm = formWithStatus(data.user.status === 'active' ? 'تعلیق حساب' : 'فعال‌کردن حساب', async (values) => {
          await api('/admin/users/status', { userId: id, status: data.user.status === 'active' ? 'suspended' : 'active',
            version: data.user.access_version, reason: values.get('reason') });
          await refresh('وضعیت حساب به‌روز شد.');
        });
        statusForm.controls.append(field('دلیل تغییر وضعیت', { name: 'reason', required: true, maxLength: 500 }).wrap);
        section.append(el('h3', 'وضعیت حساب'), statusForm.form);
      }
      content.replaceChildren(section);
      heading.focus({ preventScroll: true });
    });
  }
  await load();
}
