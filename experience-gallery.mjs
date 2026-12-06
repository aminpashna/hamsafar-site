import {studioExperiences} from './studio-experiences.mjs';
const number=new Intl.NumberFormat('fa-IR');
export const samples=[
 ...studioExperiences,
 {id:'sample-kashan',summary:'دو روز میان خانه‌های تاریخی، بازار و باغ فین؛ برنامه‌ای برای قدم‌زدن و کشف کاشان.',title:'خونه‌های تاریخی و باغ فین',type:'local',place:'کاشان',photo:'kashan',days:[['خانهٔ طباطبایی‌ها','بازار کاشان'],['باغ فین','حمام فین']]},
 {id:'sample-taleqan',title:'از تهران تا دره‌های طالقان',type:'route',origin:'تهران',place:'طالقان',photo:'taleqan',days:[['شهرک طالقان','دریاچهٔ سد طالقان'],['روستای دیزان']]},
 {id:'sample-tehran',title:'یک روز در قلب تهران قدیم',type:'local',place:'تهران',photo:'tehran',days:[['کاخ گلستان','بازار بزرگ تهران','پارک شهر']]},
 {id:'sample-baraghan',title:'جادهٔ برغان و روستای کردان',type:'route',origin:'تهران',place:'برغان',photo:'baraghan',days:[['روستای کردان','پل تاریخی برغان','مسجد جامع برغان']]}
].map(item=>({...item,source:'sample'}));

export const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
export function detailUrl(item){
 const url=new URL('./experiences.html',location.href);
 url.searchParams.set('trip',item.id);
 url.hash='trip-experiences';
 return url;
}
export function cover(item,surface='gallery'){
 const photo=item.photo&&(surface==='gallery'?item.photo:surface+'-'+item.photo);
 if(!photo){
  const tile=node('div','','experience-cover experience-text-cover');
  tile.classList.add(item.type==='route'?'experience-route-cover':'experience-local-cover');
  tile.append(node('span',item.place||'همسفر'));
  return tile;
 }
 const picture=node('img','','experience-cover');
 picture.src=item.coverFile||'./photos/'+(photo)+'.webp';
 picture.alt='';
 picture.loading='lazy';
 return picture;
}
export function sourceLabel(item){
 if(item.studioDemo)return 'نمونهٔ سفر اختصاصی همسفر';
 if(item.source==='sample')return 'نمونهٔ برنامهٔ سفر';
 if(item.source==='personal')return 'تجربهٔ فردی';
 return item.advisorApproved&&item.localApproved?'هوش مصنوعی با تأیید مشاور و همراه محلی':'هوش مصنوعی در انتظار تأیید';
}
const destinationPhotos={'تهران':'group-tehran','کاشان':'group-kashan','اصفهان':'group-isfahan','شیراز':'group-shiraz','گیلان':'group-rasht','رشت':'group-rasht','مازندران':'group-chalus','چالوس':'group-chalus','استانبول':'group-istanbul','یزد':'group-yazd','کیش':'group-kish','مشهد':'group-mashhad','تبریز':'group-tabriz','بندر عباس':'group-bandar-abbas','بندرعباس':'group-bandar-abbas','برغان':'baraghan','طالقان':'taleqan'};
export function destinationCover(item){
 const place=item.place?.trim().replaceAll('ي','ی').replaceAll('ك','ک').replace(/\u200c/g,' ');
 return cover({...item,photo:item.photo??destinationPhotos[place]});
}
export function authorBadge(item){
 const badge=node('div','','experience-author');
 const name=item.source==='sample'?'تیم همسفر':item.author?.name||'همسفر';
 const avatar=item.author?.avatar;
 if(typeof avatar==='string'&&avatar.length<=130000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)){
  const img=node('img','','experience-avatar');img.src=avatar;img.alt='';img.width=40;img.height=40;img.loading='lazy';badge.append(img);
 }else badge.append(node('span',name.trim().slice(0,1),'experience-avatar experience-avatar-fallback'));
 const label=node('span',name);label.append(node('small',item.source==='sample'?'نمونهٔ برنامه':item.source==='personal'?'ثبت‌کنندهٔ تجربه':'تهیه‌کنندهٔ برنامه'));badge.append(label);return badge;
}
export function itineraryPreview(item,surface='gallery'){
 const article=node('article','','experience-preview');
 const link=node('a');
 link.href=detailUrl(item);
 const photo=node('div','','experience-preview-photo');photo.append(item.photo?cover(item,surface):destinationCover(item),authorBadge(item));link.append(photo);
 const info=node('div','','experience-preview-info');
 info.append(node('h3',item.title),node('p',item.place+' · '+number.format(item.days.length)+' روز'),
  node('p',sourceLabel(item)+' · '+number.format(item.days.flat().length)+' توقف','experience-meta'),node('span','دیدن برنامه','experience-card-action'));
 link.append(info);article.append(link);
 return article;
}

const home=document.getElementById('home-experience-gallery');
if(home){
 const render=items=>home.replaceChildren(...items.slice(0,8).map(item=>itineraryPreview(item,'home')));
 render(samples);
 if(!window.HamsafarAndroid)fetch('/api/experiences').then(response=>response.ok?response.json():null)
  .then(data=>{if(data)render([...data.items,...samples]);}).catch(()=>{});
}
