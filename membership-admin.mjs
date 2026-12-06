export async function mountMembershipAdmin(host){
 const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 async function api(body,user=''){
  const response=await fetch('/api/admin/memberships'+(user?'?'+new URLSearchParams({user}):''),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
  const data=await response.json();if(!response.ok)throw Error(data.error||'ثبت اشتراک ممکن نشد.');return data;
 }
 host.append(node('h2','اشتراک‌های پولی'),node('p','فقط پس از تأیید پرداخت، اشتراک را ثبت یا تمدید کن. ورود به سایت یا مدیر بودن به‌تنهایی اشتراک فعال ایجاد نمی‌کند. شناسهٔ حساب در صفحهٔ «اشتراک همسفر» به خود کاربر نمایش داده می‌شود.'));
 const form=node('form'),user=node('input'),expires=node('input'),reference=node('input'),status=node('p'),save=node('button','ثبت / تمدید اشتراک پس از تأیید پرداخت');
 user.required=true;user.maxLength=200;user.dir='ltr';expires.type='datetime-local';expires.required=true;reference.required=true;reference.maxLength=200;save.type='submit';status.setAttribute('role','status');
 for(const [label,input]of [['شناسهٔ دقیق حساب',user],['پایان اعتبار (زمان محلی همین دستگاه)',expires],['مرجع یا شمارهٔ تأیید پرداخت',reference]]){const field=node('label',label);field.append(input);form.append(field);}
 form.append(save);host.append(form,status);
 const filter=node('form'),search=node('input'),find=node('button','جست‌وجوی حساب'),content=node('div');search.placeholder='شناسهٔ حساب (خالی: صد اشتراک آخر)';search.dir='ltr';find.type='submit';filter.append(search,find);host.append(filter,content);
 const format=new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short'});
 async function load(){
  const data=await api(null,search.value.trim());content.replaceChildren();
  if(!data.items.length)content.append(node('p','اشتراکی ثبت نشده است.'));
  for(const item of data.items){
   const card=node('section'),code=node('code',item.user),state=item.revoked?'غیرفعال':item.expires<=Date.now()?'منقضی':item.starts>Date.now()?'در انتظار شروع':'فعال';
   card.append(code,node('p',state+' · پایان اعتبار: '+format.format(item.expires)),node('p','مرجع پرداخت: '+item.reference));
   const edit=node('button','ویرایش / تمدید'),revoke=node('button','غیرفعال‌کردن اشتراک');edit.type=revoke.type='button';revoke.disabled=!!item.revoked;
   edit.onclick=()=>{user.value=item.user;reference.value=item.reference;const d=new Date(item.expires);expires.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);form.scrollIntoView({block:'start'});user.focus();};
   revoke.onclick=async()=>{revoke.disabled=true;try{await api({user:item.user,revoked:true});status.textContent='اشتراک غیرفعال شد.';await load();}catch(error){status.textContent=error.message;revoke.disabled=false;}};
   card.append(edit,revoke);content.append(card);
  }
 }
 filter.onsubmit=async event=>{event.preventDefault();try{await load();}catch(error){status.textContent=error.message;}};
 form.onsubmit=async event=>{event.preventDefault();save.disabled=true;try{await api({user:user.value.trim(),expires:new Date(expires.value).getTime(),reference:reference.value.trim(),revoked:false});status.textContent='اشتراک ثبت شد. کاربر می‌تواند بررسی دوبارهٔ اشتراک را بزند.';await load();}catch(error){status.textContent=error.message;}finally{save.disabled=false;}};
 await load();
}
