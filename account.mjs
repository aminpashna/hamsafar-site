const get=id=>document.getElementById('account-'+id);
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const form=get('profile');
const status=get('status');
let avatar='';
function showAvatar(){get('avatar').hidden=!avatar;if(avatar)get('avatar').src=avatar;else get('avatar').removeAttribute('src');}
get('avatar-remove').addEventListener('click',()=>{avatar='';get('avatar-file').value='';showAvatar();});
get('avatar-file').addEventListener('change',async()=>{
 const file=get('avatar-file').files[0];if(!file)return;
 try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('عکس JPG، PNG یا WebP تا ۸ مگابایت انتخاب کن.');
 const bitmap=await createImageBitmap(file);const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
 const context=canvas.getContext('2d');const edge=Math.min(bitmap.width,bitmap.height);context.drawImage(bitmap,(bitmap.width-edge)/2,(bitmap.height-edge)/2,edge,edge,0,0,192,192);bitmap.close();
 avatar=canvas.toDataURL('image/jpeg',.8);showAvatar();get('save-status').textContent='برای ثبت عکس، ذخیرهٔ پروفایل را بزن.';
 }catch(error){get('save-status').textContent=error.message;}
});
const persianDate=new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeZone:'UTC'});
const date=value=>persianDate.format(new Date(value+'T00:00:00Z'));

function tripCard(plan){
 const card=node('details','');
 card.append(node('summary',plan.title+' · '+date(plan.start)));
 for(const day of plan.days){
  const list=node('ul','');
  list.append(...day.stops.map(stop=>node('li',stop)));
  card.append(node('h3',date(day.date)+' · '+day.city),list);
 }
 return card;
}

async function load(){
 try{
  const response=await fetch('/api/account',{cache:'no-store'});
  if(response.status===401){
   get('member').hidden=true;
   get('trip-list').replaceChildren();
   form.reset();
   get('email').textContent='';
   get('guest').hidden=false;
   status.textContent='';
   return;
  }
  const data=await response.json();
  if(!response.ok)throw Error(data.error);
  avatar=data.profile?.avatar??'';showAvatar();
  get('guest').hidden=true;
  get('email').textContent=data.email;
  for(const name of ['name','city','interests'])form.elements[name].value=data.profile?.[name]??'';
  get('trip-list').replaceChildren(...(data.plans.length?data.plans.map(tripCard):[
   node('p','برای افزودن برنامه، در صفحهٔ برنامه‌ریز «ذخیره در حساب من» را بزن.')
  ]));
  get('member').hidden=false;
  status.textContent='';
 }catch(error){
  get('member').hidden=true;
  status.textContent=error.message||'دریافت حساب ممکن نشد.';
  const retry=node('button','تلاش دوباره');
  retry.type='button';
  retry.addEventListener('click',()=>{
   status.textContent='در حال بررسی حساب…';
   void load();
  });
  status.append(' ',retry);
 }
}
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const button=event.submitter;
 const feedback=get('save-status');
 button.disabled=true;
 try{
  const response=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({...Object.fromEntries(new FormData(form)),avatar})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error);
  feedback.textContent='پروفایل ذخیره شد.';
 }catch(error){feedback.textContent=error.message;}
 finally{button.disabled=false;}
});
const releaseInitialProfile=window.HamsafarPageLoading?.hold('account-profile');
void load().finally(()=>releaseInitialProfile?.());
window.addEventListener('pageshow',event=>{if(event.persisted)void load();});
