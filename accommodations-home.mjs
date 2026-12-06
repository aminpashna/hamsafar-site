import {aapi,accommodationCard} from './accommodation-ui.mjs';
const list=document.getElementById('home-stay-list'),status=document.getElementById('home-stay-status');
try{const {listings}=await aapi('?limit=3');list.append(...listings.slice(0,3).map(accommodationCard));status.textContent=listings.length?'':'اقامتگاه‌های میزبانان پس از انتشار در این بخش نمایش داده می‌شوند.';}catch{status.textContent='دریافت اقامتگاه‌ها موقتاً ممکن نشد؛ از «مشاهده همه اقامتگاه‌ها» دوباره تلاش کن.';}
