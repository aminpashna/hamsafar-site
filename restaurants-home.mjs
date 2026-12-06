import {restaurantAPI,restaurantCard} from './restaurant-ui.mjs';
const list=document.getElementById('home-restaurant-list'),status=document.getElementById('home-restaurant-status');
try{const {restaurants}=await restaurantAPI('?limit=3');list.append(...restaurants.map(restaurantCard));status.textContent=restaurants.length?'':'رستوران‌های میزبانان پس از انتشار اینجا نمایش داده می‌شوند.';}catch{status.textContent='دریافت رستوران‌ها موقتاً ممکن نشد؛ از مشاهده همه رستوران‌ها دوباره تلاش کن.';}
