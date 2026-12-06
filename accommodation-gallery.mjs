const fa=new Intl.NumberFormat('fa-IR');
export function galleryIndex(i,delta,length){return length>0?((i+delta)%length+length)%length:0;}
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
function button(label,className,onClick){
 const el=node('button',label,className);el.type='button';el.addEventListener('click',onClick);return el;
}
function photoImage(photo,alt,first=false){
 const image=node('img');image.alt=alt;image.decoding='async';image.loading=first?'eager':'lazy';image.src=photo.file||photo.url;
 return image;
}
function photoCredit(element,photo){
 element.replaceChildren();
 if(!photo.author||!photo.license||!photo.licenseLink||!photo.source)return;
 const link=(text,href)=>{const a=node('a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;};
 element.append(photo.author+' · ',link(photo.license,photo.licenseLink),' · ',link('عکس اصلی',photo.source));
}
export function mountStayGallery(container,photos,{title,countNode}={}){
 const images=(photos||[]).filter(photo=>photo?.file||photo?.url);
 container.classList.add('stay-photo-experience');
 container.replaceChildren();
 if(countNode)countNode.textContent=images.length?fa.format(images.length)+' عکس':'';
 if(!images.length){container.append(node('p','هنوز عکسی برای این اقامتگاه ثبت نشده.','no-photo'));return;}
 const dialog=document.getElementById('stay-lightbox'),close=dialog.querySelector('[data-stay-close]'),current=dialog.querySelector('[data-stay-image]'),caption=dialog.querySelector('[data-stay-caption]'),credit=dialog.querySelector('[data-stay-credit]'),counter=dialog.querySelector('[data-stay-counter]'),nav=dialog.querySelector('[data-stay-navigation]'),stage=dialog.querySelector('[data-stay-stage]'),thumbs=dialog.querySelector('[data-stay-thumbs]'),prev=dialog.querySelector('[data-stay-prev]'),next=dialog.querySelector('[data-stay-next]');
 const multiple=images.length>1;
 let index=0,trigger=null,touch=null,stripBuilt=false;
 nav.hidden=thumbs.hidden=!multiple;
 const alt=p=>p.caption||title||'عکس اقامتگاه';
 function select(n){
  index=galleryIndex(n,0,images.length);
  const p=images[index];current.alt=alt(p);current.src=p.file||p.url;
  caption.textContent=alt(p);photoCredit(credit,p);
  counter.textContent=fa.format(index+1)+' از '+fa.format(images.length);
  for(const [i,tile] of [...thumbs.children].entries())tile.setAttribute('aria-current',i===index?'true':'false');
  const active=thumbs.children[index];
  if(active&&dialog.open)active.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function open(i,from){
  trigger=from;
  if(multiple&&!stripBuilt){
   stripBuilt=true;
   for(const [n,p] of images.entries()){
    const mini=button('','stay-gallery-thumb',()=>select(n));
    mini.setAttribute('aria-label','نمایش عکس '+fa.format(n+1)+': '+alt(p));
    mini.append(photoImage(p,''));thumbs.append(mini);
   }
  }
  select(i);if(!dialog.open)dialog.showModal();
  close.focus({preventScroll:true});
 }
 close.onclick=()=>dialog.close();
 prev.onclick=()=>select(index-1);next.onclick=()=>select(index+1);
 dialog.addEventListener('close',()=>{current.removeAttribute('src');trigger?.focus({preventScroll:true});});
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
 dialog.addEventListener('keydown',e=>{
  if(!multiple||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();select(e.key==='Home'?0:e.key==='End'?images.length-1:index+(e.key==='ArrowLeft'?1:-1));
 });
 stage.addEventListener('touchstart',e=>{touch=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});
 stage.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
 stage.addEventListener('touchend',e=>{
  if(!touch||!multiple||e.touches.length){touch=null;return;}
  const t=e.changedTouches[0],dx=t.clientX-touch[0],dy=t.clientY-touch[1];touch=null;
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3)select(index+(dx<0?1:-1));
 },{passive:true});

 const mosaic=node('div','','stay-photo-mosaic');
 const preview=images.slice(0,5);
 mosaic.dataset.tiles=String(preview.length);
 for(const [i,p] of preview.entries()){
  const tile=button('','stay-mosaic-tile',()=>open(i,tile));
  tile.setAttribute('aria-label','باز کردن عکس '+fa.format(i+1)+': '+alt(p));
  tile.append(photoImage(p,alt(p),i===0));
  if(i===preview.length-1&&images.length>preview.length){
   const count=node('span','+'+fa.format(images.length-preview.length),'stay-mosaic-more');
   count.setAttribute('aria-hidden','true');tile.append(count);
  }
  mosaic.append(tile);
 }
 const bar=node('div','','stay-mosaic-bar');
 if(images[0].caption&&!images[0].author)bar.append(node('span',images[0].caption,'stay-mosaic-caption'));
 const all=button(multiple?'دیدن همهٔ عکس‌ها':'دیدن عکس در اندازهٔ کامل','stay-mosaic-open',()=>open(0,all));
 bar.append(all);container.append(mosaic,bar);
}
