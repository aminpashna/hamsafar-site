const grid=document.getElementById('partner-trips-grid');
const status=document.getElementById('partner-trips-status');
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
const photos=new Map([['شیراز','group-shiraz'],['یزد','group-yazd'],['کاشان','group-kashan'],['اصفهان','group-isfahan'],['مشهد','group-mashhad'],['استانبول','group-istanbul'],['رشت','group-rasht']]);

function card(route){
 const experienced=route.kind==='experience';
 const article=node('article');
 const image=node('img');
 image.src='./photos/'+(photos.get(route.destination)??'roadtrip')+'.webp';
 image.alt='';image.loading='lazy';
 const badge=node('span',experienced?'تجربه‌شده':'طراحی‌شده','partner-trip-badge');
 if(experienced)badge.classList.add('is-experienced');
 if(!route.experienced&&route.traveled)badge.title='به گفتهٔ همیار، این مسیر را خودش رفته است.';
 const body=node('div');
 const details=node('details');
 details.append(node('summary','دیدن برنامه'),node('p',route.plan),node('p','پشتیبانی · '+route.support));
 for(const [label,value] of [['نوع همراهی',route.mode],['ظرفیت',route.capacity],['قیمت پیشنهادی',route.price],['داخل قیمت',route.included],['پرداخت جداگانه',route.excluded]]){
  if(value)details.append(node('p',label+' · '+value));
 }
 if(route.days?.length){for(const day of route.days)details.append(node('p','روز '+day.day+' · '+day.city+' · '+({route:'مسیر و جابه‌جایی',city:'گردش شهری',experience:'تجربهٔ محلی',opportunity:'فعالیت گردشگری'}[day.kind]||'')+(day.title?' · '+day.title:'')));}
 if(route.package){details.append(node('p','پکیج · '+(route.package.basis==='person'?'قیمت برای هر نفر':'قیمت کل گروه')+' · حداقل '+route.package.minimum+' نفر'));if(route.package.conditions)details.append(node('p','شرایط شرکت · '+route.package.conditions));}
 if(!route.mine){
  const select=node('a','انتخاب و هماهنگی با همیار','road-cta');
  select.href='./guide-account.html#market-reservations';
  select.addEventListener('click',async event=>{
   event.preventDefault();
   select.setAttribute('aria-busy','true');
   try{
    const response=await fetch('/api/guides/select',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({route:route.id})});
    if(!response.ok)throw Error((await response.json()).error);
    location.href=select.href;
   }catch(error){status.textContent=error.message;}
   finally{select.removeAttribute('aria-busy');}
  });
  details.append(select);
 }
 body.append(badge,node('h2',route.title),node('p',route.origin+' تا '+route.destination+' · '+route.name),details);
 article.append(image,body);
 return article;
}

async function load(){
 try{
  const response=await fetch('/api/guides');
  if(response.status===401){
   const signin=node('a','وارد حساب همسفر شو','road-cta');
   signin.href='/signin-with-chatgpt?return_to='+encodeURIComponent('/partner-trips.html');
   signin.target='_top';
   status.replaceChildren('برای دیدن سفرهای همیاران، ',signin);
   return;
  }
  if(!response.ok)throw Error();
  const {routes}=await response.json();
  grid.replaceChildren(...routes.map(card));
  status.textContent=routes.length?'':'هنوز سفری از همیاران منتشر نشده است.';
 }catch{status.textContent='دریافت سفرهای همیاران ممکن نشد.';}
}
void load();
