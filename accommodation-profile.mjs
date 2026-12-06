import {mountStayGallery} from './accommodation-gallery.mjs';
import {profiles} from './accommodation-profile-media.mjs';
const byId=id=>document.getElementById(id);
function el(tag,text='',className=''){
 const e=document.createElement(tag);e.textContent=text;if(className)e.className=className;return e;
}
function link(text,url){
 const a=el('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function drawMap(row){
 const target=byId('profile-map');
 if(!window.L){byId('profile-location-note').append(' نقشهٔ داخل صفحه بارگذاری نشد؛ پیوند موقعیت در دسترس است.');return;}
 target.hidden=false;
 const point=[row.latitude,row.longitude];
 const map=L.map(target,{scrollWheelZoom:false}).setView(point,row.approximate?13:15);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'origin',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
 L.circleMarker(point,{radius:8,color:row.approximate?'#825425':'#146347',fillColor:row.approximate?'#d8a76a':'#33ad81',fillOpacity:.9}).bindTooltip(el('span',row.title)).addTo(map);
}
const creditSlots={
 'c1185c47-17bd-4ed8-bdce-000000000001':0,'c1185c47-17bd-4ed8-bdce-000000000002':1,
 'c1185c47-17bd-4ed8-bdce-000000000003':0,'c1185c47-17bd-4ed8-bdce-000000000004':0,
 'c1185c47-17bd-4ed8-bdce-000000000005':1,'c1185c47-17bd-4ed8-bdce-000000000006':0
};
function show(row,record){
 const {photos:storedPhotos,about,amenities,bookingURL,contact,contactEdited}=record;
 const base=profiles[row.id]||{};
 const extra=contactEdited?{...base,address:contact?.address||'',publicPhone:contact?.phone||'',factsSource:undefined}:base;
 document.body.classList.add('accommodation-profile-mode');
 byId('profile').hidden=false;byId('profile-status').hidden=true;
 const back=byId('stay-back-to-results');
 try{
  const saved=sessionStorage.getItem('hamsafar-accommodation-last-results');
  if(saved&&saved.startsWith('?'))back.href='./accommodations.html?'+new URLSearchParams(saved);
 }catch{}
 document.title=row.title+' | همسفر';byId('profile-title').textContent=row.title;
 const locality=extra.locality||row.locality;
 const place=[...new Set([locality,row.province].filter(Boolean))].join('، ');
 byId('profile-subtitle').textContent=[row.kind,place].filter(Boolean).join(' · ');
 const mapped=Number.isFinite(row.latitude)&&Number.isFinite(row.longitude);
 for(const [key,value] of [
  ['نوع در فهرست',row.kind],['استان',row.province||'ثبت نشده'],['شهر یا محدوده',locality||'ثبت نشده'],
  ['موقعیت',mapped?(row.approximate?'تقریبی':'ثبت‌شده در نقشه'):'مختصات ثبت نشده'],
  ...(extra.address?[['نشانی منتشرشده',extra.address]]:[]),
  ['راه تماس',extra.publicPhone||'شمارهٔ مستند برای نمایش نداریم']]){
  const block=el('div'),detail=el('dd',value);
  if(key==='راه تماس'&&extra.publicPhone){
   const phone=el('a',value);phone.href='tel:+98'+value.slice(1);phone.dir='ltr';detail.replaceChildren(phone);
  }
  block.append(el('dt',key),detail);byId('profile-facts').append(block);
 }
 const factsSource=extra.factsSource||record.source;
 if(/^https:\/\/(?:ittic\.com|www\.pars-hotels\.com|hoteldaran\.com|www\.openstreetmap\.org)\//.test(factsSource||'')||extra.factsSource){
  const facts=el('p','','profile-note');facts.append(link(extra.sourceLabel||'منبع اطلاعات اقامتگاه',factsSource));
  byId('profile-facts').after(facts);
 }
 const description=about||extra.description;
 if(description){
  const desc=byId('profile-description');desc.hidden=false;desc.textContent=description;
  if(!about&&extra.descriptionSource)desc.append(document.createTextNode(' '),link('منبع',extra.descriptionSource));
  if(Array.isArray(amenities)&&amenities.length)desc.after(el('p','امکانات: '+amenities.join('، ')));
 }
 const credits=extra.photos||[];
 mountStayGallery(byId('profile-gallery'),storedPhotos?.length?storedPhotos.map(p=>({...credits[creditSlots[p.id]],file:p.url,caption:p.caption||credits[creditSlots[p.id]]?.caption||row.title})):credits,{title:row.title,countNode:byId('profile-photo-count')});
 const note=byId('profile-location-note'),links=byId('profile-links'),quick=byId('profile-quick-actions');
 const jump=el('a',mapped?'نقشه و مسیریابی':'دیدن موقعیت','stay-subtle-link');jump.href='#profile-location-heading';quick.append(jump);
 if(extra.publicPhone){const phone=el('a','تماس با اقامتگاه','stay-subtle-link');phone.href='tel:+98'+extra.publicPhone.slice(1);quick.append(phone);}
 if(bookingURL){const reserve=el('a','بررسی موجودی و رزرو','stay-subtle-link stay-quick-primary');reserve.href=bookingURL;quick.prepend(reserve);}
 if(mapped){
  note.textContent=row.approximate?'این نقطه تقریبی است و لزوماً ورودی اقامتگاه نیست.':'این موقعیت از دادهٔ نقشه آمده و ورودی دقیق آن هنوز بررسی نشده.';
  const params=new URLSearchParams({api:'1',destination:row.latitude+','+row.longitude});
  links.append(link(row.approximate?'مسیریابی تا محدودهٔ تقریبی':'مسیریابی تا موقعیت','https://www.google.com/maps/dir/?'+params));
  if(/^(node|way|relation)\/\d+$/.test(row.osm_ref))links.append(link('منبع موقعیت در OpenStreetMap','https://www.openstreetmap.org/'+row.osm_ref));
  drawMap(row);
 }else{
  note.textContent='هنوز مختصات قابل نمایش نداریم؛ برای این اقامتگاه پین حدسی نمی‌گذاریم.';
  const params=new URLSearchParams({api:'1',query:[row.title,locality,row.province,'ایران'].filter(Boolean).join(' ')});
  links.append(link('جست‌وجوی نام روی نقشه (نه لوکیشن تأییدشده)','https://www.google.com/maps/search/?'+params));
 }
 if(extra.website)links.append(link('وب‌سایت اقامتگاه',extra.website));
 if(bookingURL){const available=el('a','بررسی موجودی و رزرو');available.href=bookingURL;links.append(available);}
}
export async function showCatalogProfile(id){
 byId('profile-status').hidden=false;
 byId('stay-title').hidden=true;
 if(!/^HS-[0-9]{5}$/.test(id)){byId('profile-status').textContent='شناسهٔ اقامتگاه نامعتبر است؛ از فهرست انتخاب کن.';return;}
 try{
  const res=await fetch('./api/accommodations/catalog/'+encodeURIComponent(id));
  if(res.status===404){byId('profile-status').textContent='این اقامتگاه در فهرست همسفر پیدا نشد.';return;}
  if(!res.ok)throw Error('response');
  const data=await res.json();if(!data.entry)throw Error('entry not found');
  show(data.entry,data);
 }catch{byId('profile-status').hidden=false;byId('profile-status').textContent='دریافت اطلاعات کامل نشد. صفحه را دوباره بارگذاری کن.';}
}
