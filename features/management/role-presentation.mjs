import { element as el } from '../../shared/account-ui.mjs';

export const roleScopes = [
  ['platform','کل سامانه'], ['restaurant','رستوران'], ['accommodation','اقامتگاه'],
];
const fa = new Intl.NumberFormat('fa-IR');
export function roleScopeGroups(roles) {
  return roleScopes.map(([scope,label])=>({scope,label,roles:roles.filter(r=>r.scopeType===scope)}));
}
export function roleScopeOptions(roles) {
  return roleScopeGroups(roles).map(({scope,label,roles})=>[scope,label+' ('+fa.format(roles.length)+' نقش)']);
}
// This is an effective role, not a second manual grant. Keep it visible but out of submissions.
export function baseTravelerRow() {
  const row=el('label','','role-choice role-choice-base'), input=el('input'), copy=el('span');
  input.type='checkbox';input.checked=true;input.disabled=true;
  copy.append(el('strong','مسافر · نقش پیش‌فرض'),el('small','برای هر حساب فعال خودکار است؛ نیازی به واگذاری ندارد و با افزودن نقش‌های دیگر حذف نمی‌شود.'));
  row.append(input,copy);return row;
}
export function roleChoice(role,{checked=false,disabled=false,note=''}={}) {
  const label=el('label','','role-choice'), input=el('input'), copy=el('span');
  input.type='checkbox';input.value=role.key;input.checked=checked;input.disabled=disabled;
  copy.append(el('strong',role.name+(checked?' · نقش فعلی':'')));
  if(note||role.description)copy.append(el('small',note||role.description));
  label.append(input,copy);return {label,input};
}
export function roleResources(context,type) {
  if(type==='platform')return [['*','کل سامانه']];
  return (context.resources[type==='restaurant'?'restaurants':'accommodations']||[])
    .filter(r=>['published','paused'].includes(r.status)&&['approved','legacy'].includes(r.review_state))
    .map(r=>[r.id,r.name+(r.city?' — '+r.city:'')]);
}
