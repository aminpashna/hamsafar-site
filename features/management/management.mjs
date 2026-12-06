import {
  element as el,
  api,
  notice,
  card,
  number,
  link,
  loadInto,
} from '../../shared/account-ui.mjs';
import { renderUsers } from './users-page.mjs';
import { renderInvitations } from './invitations-page.mjs';
import { renderRoles } from './roles-page.mjs';
import { renderApplications } from './applications-page.mjs';
import { renderSupport } from './support-page.mjs';
import { renderPublications } from './publications-page.mjs';
import { renderAudit } from './audit-page.mjs';
import { installManagementNavigation } from './mobile-navigation.mjs';

const panel = document.getElementById('management-panel'),
  navigation = document.getElementById('management-navigation'),
  status = document.getElementById('management-status');
let context,
  generation = 0;
const mobileNavigation = installManagementNavigation();
const pages = [
  ['overview', 'نمای کلی', 'admin.enter'],
  ['users', 'کاربران و دسترسی‌ها', 'users.read'],
  ['invitations', 'افزودن و دعوت کاربر', 'users.invite'],
  ['roles', 'نقش‌ها و مجوزها', 'admin.enter'],
  ['applications', 'درخواست‌های همکاری', 'applications.read'],
  ['accommodations', 'مدیریت اقامتگاه‌ها', 'admin.enter', true],
  ['publications', 'بررسی انتشار مجموعه‌ها', 'business.publish'],
  ['support', 'پشتیبانی', 'support.read'],
  ['audit', 'سوابق اقدامات', 'audit.read'],
];
const canOpen = ([, , permission, ownerOnly]) =>
  context.permissions.includes(permission) && (!ownerOnly || context.isOwner === true);
async function overview(host) {
  host.append(
    el('h2', 'نمای کلی مدیریت'),
    el('p', 'کارهای منتظر رسیدگی و شاخص‌های واقعی استفاده از همسفر.', 'muted'),
  );
  const metrics = el('div', '', 'metric-grid');
  for (const [key, label, target] of [
    ['users', 'حساب ثبت‌شده', 'users'],
    ['active7', 'کاربر فعال در ۷ روز', 'users'],
    ['active30', 'کاربر فعال در ۳۰ روز', 'users'],
    ['pendingApplications', 'درخواست در صف بررسی', 'applications'],
    ['openTickets', 'پرونده پشتیبانی باز', 'support'],
  ])
    if (context.metrics[key] !== undefined) {
      const tile = link('', '#' + target, 'metric-card');
      tile.append(el('strong', number(context.metrics[key])), el('span', label));
      metrics.append(tile);
    }
  host.append(
    metrics,
    notice(
      'کاربر فعال یعنی فردی که برنامه ذخیره کرده، اجرای سفر را ثبت کرده یا رزرو انجام داده است. بازدید صفحه ورود و حساب مدیر اصلی در این شاخص شمرده نمی‌شود. داده این شاخص از زمان فعال‌شدن این نسخه جمع‌آوری می‌شود.',
    ),
  );
  const actions = card('مسیرهای کاری');
  for (const page of pages.slice(1))
    if (canOpen(page)) actions.append(link(page[1], '#' + page[0], 'quick-link'));
  if (context.isOwner) {
    actions.append(link('ثبت اقامتگاه جدید', './register-accommodation.html?from=management', 'quick-link'));
    actions.append(link('مدیریت قبلی سفر، محتوا، رادیو و اشتراک‌ها', './admin.html', 'quick-link'));
  }
  host.append(actions);
}
const renderers = {
  overview,
  accommodations: async (host) => {
    const { mountAccommodationAdmin } = await import('../../accommodation-admin.mjs');
    await mountAccommodationAdmin(host, { from: 'management-accommodations' });
  },
  users: renderUsers,
  invitations: renderInvitations,
  roles: renderRoles,
  applications: renderApplications,
  support: renderSupport,
  publications: renderPublications,
  audit: renderAudit,
};
async function show() {
  const id = ++generation,
    key = location.hash.slice(1) || 'overview',
    page = pages.find((p) => p[0] === key && canOpen(p));
  for (const anchor of navigation.querySelectorAll('a')) {
    if (anchor.hash === '#' + key) anchor.setAttribute('aria-current', 'page');
    else anchor.removeAttribute('aria-current');
  }
  const content = el('div');
  panel.replaceChildren(content);
  mobileNavigation.activate(page?.[1] || 'پنل مدیریت');
  if (!page) {
    content.append(notice('این بخش در محدوده دسترسی شما نیست.', 'error'));
    return;
  }
  await loadInto(content, async () => {
    const staging = el('div');
    await renderers[key](staging, context);
    if (id === generation) content.replaceChildren(staging);
  });
}
async function start() {
  try {
    const summary = await api('/admin/summary'),
      catalog = await api('/admin/catalog');
    let resources = { restaurants: [], accommodations: [] };
    if (summary.permissions.some((p) => ['roles.assign', 'business.publish'].includes(p)))
      resources = await api('/admin/resources');
    context = {
      ...summary,
      catalog,
      resources,
      reload: async () => {
        await start();
      },
      resourceName: (type, id) =>
        type === 'platform'
          ? 'کل سامانه'
          : resources[type === 'restaurant' ? 'restaurants' : 'accommodations'].find(
              (r) => r.id === id,
            )?.name || 'مجموعه تعیین‌شده',
    };
    document.getElementById('management-content').hidden = false;
    status.textContent = '';
    navigation.replaceChildren();
    for (const page of pages)
      if (canOpen(page)) navigation.append(link(page[1], '#' + page[0]));
    await show();
  } catch (error) {
    status.replaceChildren(notice(error.message, 'error'));
    if (error.status === 401) {
      const signin = link(
        'ورود به همسفر',
        '/signin-with-chatgpt?return_to=' + encodeURIComponent('/management.html'),
      );
      signin.target = '_top';
      status.append(signin);
    }
    document.getElementById('management-content').hidden = true;
  }
}
window.addEventListener('hashchange', () => context && void show());
const releaseInitialManagement = window.HamsafarPageLoading?.hold('management');
void start().finally(() => releaseInitialManagement?.());
