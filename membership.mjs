const get=id=>document.getElementById(id);
const fa=new Intl.NumberFormat('fa-IR');
const date=new Intl.DateTimeFormat('fa-IR',{dateStyle:'long'});
const labels=['رفت‌وآمد','اقامت','خوراک','گردش'];
let state=null,checking=0,budgetPlan=null,budgetRevision=0,renderedBudget='';
export const membershipUsable=value=>!!value?.active&&typeof value.user==='string'&&Number.isFinite(value.expires)&&value.expires>Date.now();
export function membershipMessage(value){
 if(!value)return 'بررسی اشتراک ممکن نشد. به اینترنت وصل شو و «بررسی دوبارهٔ اشتراک» را بزن. تا تأیید اشتراک، استفاده از این امکانات بسته است.';
 if(membershipUsable(value))return 'اشتراک پولی شما تا '+date.format(value.expires)+' فعال است.';
 return ({guest:'برای استفاده، وارد حساب دارای اشتراک پولی فعال شو. ورود به حساب به‌تنهایی اشتراک پولی محسوب نمی‌شود.',expired:'اشتراک پولی شما منقضی شده است. برای استفاده، اشتراک را تمدید کن.',revoked:'اشتراک این حساب غیرفعال شده است. وضعیت آن را با پشتیبانی بررسی کن.',scheduled:'زمان شروع اشتراک شما هنوز نرسیده است.'})[value.state]??'این حساب اشتراک پولی فعال ندارد. استفاده از بودجه و خدمات سفر به اشتراک پولی فعال نیاز دارد.';
}
function paint(){
 const active=membershipUsable(state);
 for(const notice of document.querySelectorAll('[data-membership-notice]')){
  notice.classList.toggle('is-member',active);
  notice.querySelector('[data-membership-status]').textContent=membershipMessage(state);
 }
 for(const body of document.querySelectorAll('[data-paid-content]')){
  // Disclosure summaries remain usable: everyone may inspect the offer.
  body.inert=false;body.classList.toggle('subscriber-locked',!active);
  for(const control of body.querySelectorAll('form,button,a,input,select,textarea')){
   control.inert=!active;
   if(active)control.removeAttribute('aria-disabled');else control.setAttribute('aria-disabled','true');
  }
 }
 if(!active){
  get('styles')?.replaceChildren();renderedBudget='';
  for(const id of ['trip-booking-draft','guide-draft'])if(get(id))get(id).hidden=true;
  for(const id of ['trip-booking-text','guide-message'])if(get(id))get(id).value='';
 }
 document.dispatchEvent(new CustomEvent('hamsafar-membership',{detail:state}));
}
export async function refreshMembership(){
 const id=++checking;
 try{
  const response=await fetch('/api/membership',{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw Error();
  const next=await response.json();if(id!==checking)return state;
  state=next;paint();renderBudget();return state;
 }catch{
  if(id===checking){state=null;paint();}
  return null;
 }
}
export async function verifyPaid(){
 const next=await refreshMembership();
 if(!membershipUsable(next))throw Error(membershipMessage(next));
 return next;
}
export async function subscriberTool(body){
 const next=await verifyPaid();
 const response=await fetch('/api/subscriber-tools',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,owner:next.user})});
 const data=await response.json();
 if(!response.ok){if([401,403,409].includes(response.status))await refreshMembership();throw Error(data.error||'دریافت این بخش ممکن نشد.');}
 if(data.user!==state?.user||!membershipUsable(state))throw Error('وضعیت حساب تغییر کرد؛ دوباره تلاش کن.');
 return data;
}
// Budget values come from the entitlement-checked endpoint, never from a cached grant.
async function renderBudget(){
 if(!get('styles')||!budgetPlan?.budget||!membershipUsable(state))return;
 const plan=budgetPlan,owner=state.user,key=JSON.stringify([plan,owner,state.expires]);
 if(key===renderedBudget)return;renderedBudget=key;
 const revision=++budgetRevision;
 try{
  const response=await fetch('/api/subscriber-tools',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'budget',...plan,owner})});
  const data=await response.json();
  if(revision!==budgetRevision||budgetPlan!==plan||owner!==state?.user)return;
  if(!response.ok){renderedBudget='';if([401,403,409].includes(response.status)){state=null;paint();}throw Error(data.error||'دریافت بودجه ممکن نشد.');}
  if(!membershipUsable(state)||data.user!==owner)return;
  get('styles').replaceChildren(...data.styles.map(style=>{
   const card=document.createElement('article'),title=document.createElement('strong'),note=document.createElement('p'),list=document.createElement('dl');
   title.textContent=style.name;note.textContent=style.note;
   style.amounts.forEach((amount,i)=>{const term=document.createElement('dt'),value=document.createElement('dd');term.textContent=labels[i];value.textContent=fa.format(amount)+' میلیون تومان';list.append(term,value);});
   card.append(title,note,list);return card;
  }));get('budget-empty').hidden=true;
 }catch(error){if(revision===budgetRevision){renderedBudget='';get('budget-empty').hidden=false;get('budget-empty').textContent=error.message;}}
}
export function setSubscriberBudget(plan){
 budgetPlan=plan;budgetRevision++;renderedBudget='';get('styles')?.replaceChildren();
 if(get('budget-empty')){get('budget-empty').hidden=false;get('budget-empty').textContent=plan.budget?'تقسیم هزینه‌ها پس از تأیید اشتراک پولی فعال نمایش داده می‌شود.':'برای محاسبهٔ سهم هزینه‌ها، بودجهٔ کل را در ویرایش برنامه وارد کن.';}
 renderBudget();
}
if(typeof document!=='undefined'){
 document.querySelectorAll('[data-membership-refresh]').forEach(button=>button.addEventListener('click',async()=>{button.disabled=true;await refreshMembership();button.disabled=false;}));
 if(document.querySelector('[data-membership-notice]')){
  refreshMembership();
  window.addEventListener('focus',refreshMembership);
  window.addEventListener('pageshow',refreshMembership);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshMembership();});
  setInterval(()=>{if(!document.hidden){paint();refreshMembership();}},60000);
 }
}
