const get=id=>document.getElementById('companions-'+id);
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const number=new Intl.NumberFormat('fa-IR');
const refresh=get('refresh');
const status=get('status');

function tripCard(trip) {
 const card=document.createElement('article');
 card.className='companion-card invited-trip-card';
 const duration=trip.days?number.format(trip.days)+' روز':'';
 const url='./group-trip.html?trip='+encodeURIComponent(trip.id);
 const heading=node('div','');heading.className='saved-plan-heading';
 const title=node('h2','');const titleLink=node('a',trip.title);titleLink.href=url;title.append(titleLink);
 const badge=node('span',trip.closed?'پایان‌یافته':'در جریان');
 badge.className='saved-plan-badge'+(trip.closed?' is-past':' is-current');
 heading.append(title,badge);
 const details=node('p',[trip.destination,duration].filter(Boolean).join(' · '));details.className='saved-plan-meta';
 const link=node('a','دیدن برنامهٔ سفر');
 link.className='saved-plan-open';link.href=url;
 link.setAttribute('aria-label','دیدن برنامهٔ '+trip.title);
 const chat=node('a','گفت‌وگوی سفر');chat.className='invited-trip-chat';
 chat.href='./trip-chat.html?'+new URLSearchParams({trip:trip.id});
 chat.setAttribute('aria-label','گفت‌وگوی '+trip.title);
 const actions=node('div','');actions.className='saved-plan-actions';
 actions.append(link,chat);card.append(heading,details,actions);
 return card;
}

async function load() {
 refresh.disabled=true;
 status.textContent='در حال دریافت سفرها…';
 status.dataset.error='false';
 try {
  const response=await fetch('/api/groups/invited');
  const data=await response.json().catch(()=>null);
  if(!response.ok||!Array.isArray(data)) throw Error(data?.error??'دریافت سفرها ممکن نشد. اتصال را بررسی کن و دوباره تلاش کن.');
  get('list').replaceChildren(...data.map(tripCard));
  get('content').hidden=!data.length;
  get('empty').hidden=!!data.length;
  status.textContent='';
 } catch(error) {
  status.textContent=error.message;
  status.dataset.error='true';
 } finally {
  refresh.disabled=false;
 }
}

refresh.addEventListener('click',load);
if(location.hostname==='appassets.androidplatform.net') {
 get('online').hidden=false;
 refresh.hidden=true;
 status.textContent='';
} else {
 void load();
 window.addEventListener('pageshow',event=>{
  if(event.persisted&&!refresh.disabled) void load();
 });
}
