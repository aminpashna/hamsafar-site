import {an,ab,aapi,aerror,stateLabels} from './accommodation-ui.mjs';
import {accommodationTypes} from './accommodation-model.mjs';
const provinces=['آذربایجان شرقی','آذربایجان غربی','اردبیل','اصفهان','البرز','ایلام','بوشهر','تهران','چهارمحال و بختیاری','خراسان جنوبی','خراسان رضوی','خراسان شمالی','خوزستان','زنجان','سمنان','سیستان و بلوچستان','فارس','قزوین','قم','کردستان','کرمان','کرمانشاه','کهگیلویه و بویراحمد','گلستان','گیلان','لرستان','مازندران','مرکزی','هرمزگان','همدان','یزد'];
export async function mountAccommodationAdmin(host,{from='travel-admin'}={}){
 host.classList.add('stay-admin-dashboard');
 const hero=an('header','','stay-admin-hero'),intro=an('div');
 intro.append(an('span','عملیات همسفر','stay-kicker'),an('h2','مدیریت اقامتگاه‌ها'),an('p','اطلاعات، عکس‌ها و تقویم را از یک جا ویرایش کن یا اقامتگاه را به میزبان اختصاص بده.'));
 const publicList=an('a','مشاهدهٔ فهرست عمومی','stay-subtle-link');publicList.href='./accommodations.html';
 const register=an('a','ثبت اقامتگاه جدید','stay-subtle-link stay-quick-primary');
 const management=from==='management-accommodations';
 register.href='./register-accommodation.html?from='+(management?'management-accommodations':'travel-admin');
 const menu=an('div','','stay-admin-hero-actions');menu.append(register,publicList);
 hero.append(intro,menu);host.append(hero);
 const search=an('form','','stay-admin-search stay-admin-filters'),label=an('label','نام یا شهر','stay-admin-filter-query'),input=an('input'),submit=an('button','اعمال فیلترها');
 search.setAttribute('aria-label','جست‌وجو و فیلتر اقامتگاه‌ها');
 input.type='search';input.name='q';input.maxLength=100;input.placeholder='مثلاً هتل داد یا یزد';input.enterKeyHint='search';submit.type='submit';
 function selectFilter(name,title,choices){
  const field=an('label',title),select=an('select');select.name=name;select.setAttribute('aria-label',title);
  for(const [label,value] of choices)select.add(new Option(label,value));
  field.append(select);return field;
 }
 const reset=ab('پاک‌کردن فیلترها',()=>{search.reset();void load();input.focus();},'light');
 const actions=an('div','','stay-admin-filter-actions');actions.append(submit,reset);
 label.append(input);search.append(label,
  selectFilter('type','نوع اقامتگاه',[['همهٔ نوع‌ها',''],...accommodationTypes.map(n=>[n,n])]),
  selectFilter('province','استان',[['همهٔ استان‌ها',''],...provinces.map(n=>[n,n]),['استان ثبت نشده','_unknown']]),
  selectFilter('state','وضعیت',[['همهٔ وضعیت‌ها',''],['معرفی‌شده','listed'],['قابل رزرو','bookable'],['پیش‌نویس','draft'],['متوقف‌شده','paused']]),
  selectFilter('hosting','میزبان',[['همه',''],['دارای میزبان','assigned'],['بدون میزبان','unassigned']]),
  actions);
 const error=an('div','','stay-admin-error'),list=an('div','','stay-admin-grid'),status=an('p','','stay-admin-results'),more=ab('نمایش بیشتر',()=>void load(true),'light');
 status.setAttribute('role','status');list.setAttribute('aria-busy','true');more.hidden=true;
 host.append(search,error,status,list,more);
 let offset=0,seq=0,applied=new URLSearchParams();
 const number=new Intl.NumberFormat('fa-IR');
 async function load(append=false){
  const run=++seq,filters=append?applied:new URLSearchParams([...new FormData(search)].map(([k,v])=>[k,String(v).trim()]).filter(([,v])=>v));
  const p=new URLSearchParams(filters);p.set('offset',String(append?offset:0));p.set('includeTotal','1');
  more.disabled=true;list.setAttribute('aria-busy','true');status.textContent='در حال دریافت اقامتگاه‌ها…';error.replaceChildren();
  try{
   const data=await aapi('/admin?'+p);if(run!==seq)return;
   if(!append){applied=filters;list.replaceChildren();}
   if(!append&&!data.listings.length){
    const blank=an('div','','stay-empty');blank.append(an('strong','اقامتگاهی پیدا نشد'),an('p','فیلترها را کمتر کن یا نام و شهر را دوباره بررسی کن.'));list.append(blank);
   }
   for(const a of data.listings){
    const card=an('article','','stay-admin-card'),header=an('div','','stay-admin-card-header'),title=an('h3',a.title||'بدون عنوان');
    const label=a.status==='published'?'قابل رزرو':a.catalogRef&&a.status==='draft'?'معرفی‌شده':stateLabels[a.status]||a.status;
    const badge=an('span',label,'stay-badge');badge.dataset.tone=a.status==='published'?'active':a.status==='suspended'?'warning':'neutral';
    const cityLabel=[a.province,a.city].filter((v,i,items)=>v&&items.indexOf(v)===i).join('، ');
    header.append(title,badge);card.append(header,an('p',[a.type,cityLabel].filter(Boolean).join(' · ')||'شهر یا استان ثبت نشده','stay-admin-location'));
    const hostCaption=a.hasHost===false?'هنوز به میزبان اختصاص داده نشده':a.hostName?'میزبان: '+a.hostName:'اطلاعات میزبان ثبت نشده';
    card.append(an('p',hostCaption,'stay-admin-host'));
    const actions=an('div','','stay-admin-card-actions'),edit=an('a','ویرایش / اختصاص به میزبان','stay-admin-edit');
    edit.href='./register-accommodation.html?adminEdit='+encodeURIComponent(a.id)+(management?'&from=management-accommodations':'');actions.append(edit);
    if(a.hasHost||a.roomCount>0||a.status==='published'){
     const rooms=an('a','اتاق‌ها و اتصال رزرو','stay-subtle-link');rooms.href=edit.href+'&rooms=open';actions.append(rooms);
     if(a.roomCount>0)card.append(an('p',number.format(a.roomCount)+' نوع اتاق · '+(a.roomSale==='active'?'رزرو اتاق فعال':a.roomSale==='paused'?'فروش اتاق متوقف':'آماده‌سازی فروش'),'stay-admin-host'));
    }
    if(a.catalogRef){
     const link=an('a','پروفایل عمومی','stay-subtle-link');link.href='./accommodation.html?catalog='+encodeURIComponent(a.catalogRef);actions.append(link);
    }else if(a.status==='published'||a.status==='suspended'){
     actions.append(ab(a.status==='suspended'?'بازگرداندن انتشار':'توقف انتشار',async()=>{try{await aapi('/'+a.id+'/status',{status:a.status==='suspended'?'published':'suspended'});await load();}catch(e){aerror(error,e);}},'light'));
    }
    card.append(actions);list.append(card);
   }
   const shown=list.querySelectorAll('article').length;
   status.textContent=shown?(number.format(shown)+(Number.isInteger(data.total)?' از '+number.format(data.total):'')+' مورد در حال نمایش'):'بدون نتیجه';
   more.hidden=!data.hasMore;offset=data.nextOffset;
  }catch(e){if(run===seq){status.textContent='فهرست بارگذاری نشد.';aerror(error,e);}}
  finally{if(run===seq){more.disabled=false;list.setAttribute('aria-busy','false');}}
 }
 search.addEventListener('submit',event=>{event.preventDefault();void load();});
 await load();
}
