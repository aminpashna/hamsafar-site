const get=id=>document.getElementById('guests-'+id);
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const status=get('status'), refresh=get('refresh');
let pending=0;

async function api(path,body){
 const response=await fetch('/api/groups/'+path,body?{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
 }:{});
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data) throw Error(data?.error??'اتصال برقرار نشد. دوباره تلاش کن.');
 return data;
}

function guestForm(trip,guest){
 const form=node('form');
 form.className='guest-role-form';
 const label=node('label',guest.name);
 const role=node('input');
 role.name='role';
 role.maxLength=60;
 role.value=guest.role;
 role.placeholder='مثلاً مسئول هماهنگی';
 role.setAttribute('aria-label','نقش '+guest.name+' در '+trip.title);
 label.append(role);
 const save=node('button','ذخیرهٔ نقش');
 const feedback=node('small');
 feedback.setAttribute('role','status');
 const chat=node('a','پیام خصوصی');
 chat.href='./trip-chat.html?'+new URLSearchParams({trip:trip.id,with:guest.id});
 form.append(label,save,chat,feedback);
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const value=role.value.trim();
  pending++;
  refresh.disabled=save.disabled=role.disabled=true;
  feedback.textContent='در حال ذخیره…';
  try{
   await api(trip.id,{action:'guest-role',member:guest.id,role:value});
   role.value=value;
   feedback.textContent=value?'نقش ذخیره شد.':'نقش برداشته شد.';
  }catch(error){feedback.textContent=error.message;}
  finally{
   pending--;
   save.disabled=role.disabled=false;
   refresh.disabled=!!pending;
  }
 });
 return form;
}

async function load(){
 refresh.disabled=true;
 status.textContent='در حال دریافت همراهان…';
 try{
  const trips=await api('my-guests');
  get('list').replaceChildren(...trips.map(trip=>{
   const card=node('article');card.className='companion-card';
   const heading=node('h2'), link=node('a',trip.title);
   link.href='./group-trip.html?trip='+encodeURIComponent(trip.id);
   heading.append(link);
   const chat=node('a','گفت‌وگوی گروهی');
   chat.href='./trip-chat.html?'+new URLSearchParams({trip:trip.id});
   card.append(heading,chat,...trip.guests.map(guest=>guestForm(trip,guest)));
   return card;
  }));
  get('empty').hidden=!!trips.length;
  status.textContent='';
 }catch(error){status.textContent=error.message;}
 finally{refresh.disabled=!!pending;}
}

refresh.addEventListener('click',load);
if(location.hostname==='appassets.androidplatform.net'){
 refresh.hidden=true;
 const online=node('a','باز کردن همراهان من در نسخهٔ آنلاین');
 online.href='https://raftani-iran.butteryverbena1.chatgpt.site/my-guests.html';
 status.append(online);
}else void load();
