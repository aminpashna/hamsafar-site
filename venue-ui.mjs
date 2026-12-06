import {venueById,venuesInCity,venueURL} from './venue-catalog.mjs';
const nf=new Intl.NumberFormat('fa-IR');
export const vn=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
export const venueMoney=amount=>nf.format(amount)+' تومان';
export function venueCard(venue,context={},options={}){
 const article=vn('article','','hamsafar-venue-card');
 const link=vn('a','','venue-card-cover');link.href=venueURL(venue.id,context);const img=vn('img');img.src=venue.photos[0];img.alt='تصویر نمایشی '+venue.name;img.loading='lazy';link.append(img,vn('span',venue.kind==='stay'?'بوم‌گردی':'رستوران','venue-card-kind'));
 const content=vn('div','','venue-card-content'),title=vn('a',venue.name,'venue-card-title');title.href=link.href;
 content.append(vn('small',venue.city+' · نمونهٔ ثبت‌شده در همسفر'),title,vn('p',venue.kind==='stay'?nf.format(venue.rooms)+' اتاق · ظرفیت '+nf.format(venue.capacity)+' مهمان':'رزرو میز · غذای ایرانی و محلی'),vn('strong',venueMoney(venue.price)),vn('small',venue.unit+' · قیمت نمایشی'));
 const actions=vn('div','','venue-card-actions');const detail=vn('a','عکس و جزئیات');detail.href=link.href;actions.append(detail);
 if(options.onChoose){const choose=vn('button','انتخاب این مکان');choose.type='button';choose.addEventListener('click',()=>options.onChoose(venue.id));actions.append(choose);}
 if(options.onMap){const map=vn('button','روی نقشه');map.type='button';map.addEventListener('click',()=>options.onMap(venue));actions.append(map);}
 content.append(actions);article.append(link,content);return article;
}
export function openVenueAlternatives({city,kind,guests=1,selectedId,onChoose,context={}}){
 const dialog=vn('dialog','','hamsafar-venue-dialog');dialog.setAttribute('aria-label','رزرو در همسفر');
 const header=vn('header'),close=vn('button','×','venue-dialog-close');close.type='button';close.setAttribute('aria-label','بستن فهرست رزرو');close.addEventListener('click',()=>dialog.close());header.append(vn('h2',kind==='stay'?'اقامتگاه‌های دیگر در '+city:'رستوران‌های دیگر در '+city),close);
 const list=vn('div','','hamsafar-venue-grid'),venues=venuesInCity(city,kind,guests).filter(v=>v.id!==selectedId);
 for(const venue of venues)list.append(venueCard(venue,context,{onChoose:onChoose?id=>{onChoose(id);dialog.close();}:null}));
 if(!venues.length)list.append(vn('p','برای این شهر و تعداد مهمان، گزینهٔ دیگری در فهرست نمونه نداریم.'));
 dialog.append(header,vn('p','گزینه‌های داخلی همسفر · رزرو و اطلاعات این بخش نمایشی است.','venue-demo-note'),list);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();close.focus();
}
