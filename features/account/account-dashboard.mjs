import {
  element as el,
  api,
  card,
  notice,
  number,
  link,
  field,
  formWithStatus,
  button,
  loadInto,
  table,
  badge,
  date,
  scopeLabels,
} from '../../shared/account-ui.mjs';
import { renderCooperation } from './cooperation.mjs';
import { renderWorkspaces } from './workspaces.mjs';
import { ownerConsole } from '../../workspace-navigation.mjs';
import { renderSupport } from '../management/support-page.mjs';

const member = document.getElementById('account-member');
// Keep an invitation across the external sign-in redirect without placing it in a server query string.
try {
  if (location.hash.startsWith('#invitation='))
    sessionStorage.setItem('hamsafar.pendingInvitation', location.hash);
  else if (!location.hash && sessionStorage.getItem('hamsafar.pendingInvitation'))
    history.replaceState(
      null,
      '',
      location.pathname + sessionStorage.getItem('hamsafar.pendingInvitation'),
    );
} catch {}

const root = el('div', '', 'access-root'),
  heading = el('div', '', 'account-welcome'),
  tabs = el('nav', '', 'account-section-tabs'),
  panel = el('section', '', 'access-panel');
tabs.setAttribute('aria-label', 'بخش‌های حساب من');
root.append(heading, tabs, panel);
member.prepend(root);
const profile = document.getElementById('account-profile').closest('section'),
  plans = document.getElementById('account-plans');
profile.id = 'account-profile-section';
const oldShared = [...member.children].find(
  (n) => n.tagName === 'SECTION' && n !== profile && n !== plans,
);
let self,
  generation = 0;
const pages = [
  ['dashboard', 'نمای کلی'],
  ['profile', 'پروفایل من'],
  ['roles', 'نقش‌های من'],
  ['plans', 'سفرهای من'],
  ['reservations', 'رزرو و پرداخت'],
  ['cooperation', 'همکاری‌های من'],
  ['workspaces', 'محیط کاری من'],
  ['support', 'پشتیبانی'],
  ['preferences', 'تنظیمات و امنیت'],
];
const mobileSection = field('بخش حساب من', { options: pages });
mobileSection.wrap.classList.add('account-mobile-navigation');
mobileSection.input.setAttribute('aria-label', 'انتخاب بخش حساب من');
mobileSection.input.addEventListener('change', () => {
  location.hash = mobileSection.input.value;
});
root.insertBefore(mobileSection.wrap, tabs);
async function overview(host) {
  const metrics = el('div', '', 'metric-grid');
  for (const [key, label, target] of [
    ['plans', 'برنامه سفر', 'plans'],
    ['restaurantReservations', 'رزرو رستوران', 'reservations'],
    ['accommodationReservations', 'رزرو اقامت', 'reservations'],
    ['applications', 'همکاری در حال پیگیری', 'cooperation'],
  ]) {
    const item = link('', '#' + target, 'metric-card');
    item.append(el('strong', number(self.counts[key])), el('span', label));
    metrics.append(item);
  }
  host.append(metrics);
  const portals = el('div', '', 'portal-grid');
  for (const [title, description, href] of [
    ['شرکای تجاری', 'مدیریت خدمات و مجموعه‌های شما', './business-partners.html'],
    ['رسانه‌های تعاملی', 'روایت، رادیو و محتوای سفر', './interactive-media.html'],
    ['همکاران و همیاران', 'درخواست و پیگیری همکاری', './collaborators.html'],
  ]) {
    const item = link('', href, 'portal-card');
    item.append(el('strong', title), el('small', description));
    portals.append(item);
  }
  if (self.admin) {
    const item = link('', './management.html', 'portal-card admin-portal');
    item.append(el('strong', 'پنل مدیریت همسفر'), el('small', 'کاربران، نقش‌ها و تأییدها'));
    portals.append(item);
  }
  if (self.user?.isOwner === true && self.user.status === 'active') {
    const item = link('', ownerConsole.href, 'portal-card admin-portal');
    item.append(el('strong', ownerConsole.label), el('small', 'مدیریت اقامتگاه‌ها و عملیات همسفر'));
    portals.append(item);
  }
  host.append(card('بخش‌های همسفر'));
  host.lastChild.append(portals);
  if (self.ownedRestaurants.length || self.ownedAccommodations.length) {
    const owned = card('مجموعه‌های ثبت‌شده من');
    for (const resource of self.ownedRestaurants)
      owned.append(
        link(
          resource.name + ' — تکمیل اطلاعات و منوی رستوران',
          './register-restaurant.html',
          'quick-link',
        ),
      );
    for (const resource of self.ownedAccommodations)
      owned.append(
        link(
          resource.name + ' — تکمیل اطلاعات اقامتگاه',
          './register-accommodation.html',
          'quick-link',
        ),
      );
    host.append(owned);
  }
  const next = card('سفر بعدی تو');
  next.append(
    link('ساخت برنامه سفر', './', 'quick-link'),
    link('سفرهایی که به آن دعوت شده‌ام', './my-companions.html', 'quick-link'),
    link('همراهان من', './my-guests.html', 'quick-link'),
  );
  host.append(next);
}
async function accountRoles(host) {
  const section = card('نقش‌های من', self.user.isOwner
    ? 'شما مدیر کل همسفر هستید؛ همه نقش‌های فعلی و نقش‌هایی که در آینده تعریف می‌شوند، خودکار برای شما فعال هستند.'
    : 'یک حساب می‌تواند چند نقش هم‌زمان داشته باشد. نقش مسافر همراه با نقش‌های کاری شما در دسترس است. تغییر نقش‌ها توسط مدیر کل انجام می‌شود.');
  const list = el('div', '', 'effective-role-grid');
  for (const role of self.effectiveRoles || []) {
    const item = el('article', '', 'list-card');
    const resource = self.workspaces.find((w) => w.type === role.scopeType && w.id === role.scopeId);
    item.append(el('h3', role.name), el('p', role.inherited ? 'فعال خودکار برای مدیر کل'
      : role.implicit ? 'نقش پایه حساب' : 'فعال'),
      el('small', role.scopeType === 'platform' ? 'کل سامانه'
        : role.inherited ? 'همه مجموعه‌ها در محدوده ' + scopeLabels[role.scopeType]
        : resource?.name || scopeLabels[role.scopeType] + ' تعیین‌شده'));
    if (role.expiresAt) item.append(el('p', 'اعتبار تا: ' + date(role.expiresAt)));
    list.append(item);
  }
  section.append(list);
  if (self.user.isOwner) section.append(link('مدیریت نقش کاربران', './management.html#users', 'quick-link'));
  host.append(section);
}
async function reservations(host) {
  const section = card(
    'رزروها و پرداخت‌های من',
    'وضعیت رزرو و مبالغ ثبت‌شده را در بخش مربوط ببین. ثبت بیعانه توسط رستوران، پرداخت آنلاین نیست.',
  );
  for (const [name, href] of [
    ['رزروهای رستوران و دریافت‌های ثبت‌شده', './restaurant-reservations.html'],
    ['رزروهای خدمات و راهنما', './guide-account.html#market-reservations'],
    ['پرداخت‌های خدمات و راهنما', './guide-account.html#market-payments'],
    ['اشتراک همسفر', './membership.html'],
  ])
    section.append(link(name, href, 'quick-link'));
  host.append(section);
  const response = await fetch('/api/accommodations/bookings', { cache: 'no-store' }),
    data = await response.json();
  if (!response.ok) throw Error(data.error);
  const stays = card('رزروهای اقامتگاه من');
  if (!data.bookings.length) stays.append(notice('هنوز رزرو اقامتگاه نداری.'));
  else
    stays.append(
      table(
        ['اقامتگاه', 'تاریخ', 'وضعیت', 'عملیات'],
        data.bookings.map((b) => {
          const action = el('span');
          if (['pending', 'accepted'].includes(b.state))
            action.append(
              button('لغو درخواست رزرو', async () => {
                const r = await fetch('/api/accommodations/booking-action', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ id: b.id, action: 'cancel' }),
                });
                const value = await r.json();
                if (!r.ok) throw Error(value.error);
                await show();
              }),
            );
          return [b.title, b.arrival + ' تا ' + b.departure, badge(b.state), action];
        }),
      ),
    );
  host.append(stays);
}
async function preferences(host) {
  const section = card(
    'راه ارتباطی و ترجیحات',
    'ورود فعلی با حساب گوگل انجام می‌شود. شماره تماس این فرم اعلامی است و تأیید پیامکی نشده است. ترجیحات زیر برای ارتباط با تیم ذخیره می‌شوند؛ تنظیم اعلان‌های فعلی سفر در صفحه اعلان‌ها انجام می‌شود.',
  );
  const form = formWithStatus('ذخیره تنظیمات حساب', async (_, status) => {
    await api('/preferences', {
      phone: phone.input.value,
      ...Object.fromEntries(checks.map(([name, input]) => [name, input.checked])),
    });
    status.textContent = 'تنظیمات ذخیره شد؛ شماره تماس همچنان تأییدنشده است.';
  });
  const phone = field('شماره تماس اعلام‌شده', {
      name: 'phone',
      type: 'tel',
      value: self.user.phone,
      maxLength: 20,
    }),
    checks = [];
  form.controls.append(phone.wrap);
  for (const [name, label] of [
    ['trip_notifications', 'ترجیح دریافت اطلاع‌رسانی سفر در آینده'],
    ['cooperation_notifications', 'ترجیح دریافت اطلاع‌رسانی همکاری در آینده'],
    ['marketing_consent', 'تمایل به دریافت اطلاع‌رسانی تبلیغاتی در آینده'],
  ]) {
    const wrap = el('label'),
      input = el('input');
    input.type = 'checkbox';
    input.checked = !!self.preferences[name];
    wrap.append(input, document.createTextNode(label));
    checks.push([name, input]);
    form.controls.append(wrap);
  }
  section.append(form.form, link('تنظیم اعلان‌های فعلی سفر', './notifications.html', 'quick-link'));
  host.append(section);
  const security = card(
    'امنیت ورود',
    'هویت ورود توسط گوگل مدیریت می‌شود. تغییر رمز، بازیابی و مدیریت دستگاه‌های آن حساب در تنظیمات همان سرویس انجام می‌شود.',
  );
  const signout = link(
    'خروج از حساب همسفر',
    '/signout-with-google?return_to=%2Faccount.html',
    'quick-link',
  );
  signout.target = '_top';
  security.append(
    signout,
    link('درخواست بستن حساب یا بررسی اطلاعات شخصی', '#support', 'quick-link'),
  );
  host.append(security);
}
async function show() {
  if (!self) return;
  const current = ++generation;
  let key = location.hash.slice(1) || 'dashboard';
  if (key.startsWith('invitation=')) key = 'dashboard';
  if (!pages.some((p) => p[0] === key)) key = 'dashboard';
  mobileSection.input.value = key;
  for (const a of tabs.querySelectorAll('a')) {
    if (a.hash === '#' + key) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  profile.hidden = key !== 'profile';
  plans.hidden = key !== 'plans';
  if (oldShared) oldShared.hidden = key !== 'plans';
  panel.hidden = ['profile', 'plans'].includes(key);
  if (panel.hidden) return;
  await loadInto(panel, async () => {
    const staging = el('div');
    if (key === 'dashboard') await overview(staging);
    if (key === 'roles') await accountRoles(staging);
    if (key === 'reservations') await reservations(staging);
    if (key === 'cooperation') await renderCooperation(staging);
    if (key === 'workspaces') await renderWorkspaces(staging);
    if (key === 'support') await renderSupport(staging, {}, false);
    if (key === 'preferences') await preferences(staging);
    if (current === generation) panel.replaceChildren(staging);
  });
}
async function start() {
  try {
    self = await api('/me');
    heading.replaceChildren(
      el('h2', self.user.name ? 'سلام ' + self.user.name : 'به حساب همسفر خوش آمدی'),
      el('p', 'سفرها، همکاری‌ها و مسئولیت‌هایت را از اینجا پیگیری کن.', 'muted'),
    );
    const roleSummary = el('div', '', 'user-role-badges');
    const uniqueRoles = [...new Map((self.effectiveRoles || []).map((r) => [r.key, r])).values()];
    for (const role of uniqueRoles.slice(0, self.user.isOwner ? 1 : 4)) roleSummary.append(el('span', role.name, 'badge'));
    roleSummary.append(link(self.user.isOwner ? 'همه نقش‌ها به‌صورت خودکار فعال است' : 'مشاهده همه نقش‌های من', '#roles'));
    heading.append(roleSummary);
    tabs.replaceChildren(...pages.map(([key, title]) => link(title, '#' + key)));
    const token = location.hash.startsWith('#invitation=') ? location.hash.slice(12) : null;
    if (token) {
      const invite = card('پذیرش دعوت همسفر', 'ایمیل حساب فعلی باید همان ایمیل دعوت‌شده باشد.');
      invite.append(
        button('پذیرش دعوت', async () => {
          try {
            await api('/invitations/accept', { token });
            try {
              sessionStorage.removeItem('hamsafar.pendingInvitation');
            } catch {}
            history.replaceState(null, '', location.pathname + '#dashboard');
            invite.replaceChildren(notice('دعوت پذیرفته شد.'));
            await start();
          } catch (e) {
            invite.append(notice(e.message, 'error'));
          }
        }),
      );
      heading.append(invite);
    }
    await show();
  } catch (error) {
    if (error.status !== 401) heading.replaceChildren(notice(error.message, 'error'));
  }
}
window.addEventListener('hashchange', () => void show());
const releaseInitialAccount = window.HamsafarPageLoading?.hold('account-dashboard');
void start().finally(() => releaseInitialAccount?.());
