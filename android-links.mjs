const android = window.HamsafarAndroid;

if (typeof android?.openLink === 'function') {
 const webOrigin='https://hamsafar.mohsen31439.chatgpt.site';
 const onlinePages=new Set(['/account.html','/group-trip.html','/my-companions.html','/my-guests.html','/trip-chat.html','/guides.html','/guide-account.html']);
 document.addEventListener('click', event => {
  if (event.defaultPrevented) return;
  const anchor = event.target.closest?.('a[href]');
  if (!anchor || anchor.hasAttribute('download')) return;
  const url = new URL(anchor.href);
  if(url.origin===location.origin&&url.pathname==='/group-trip.html'&&url.searchParams.has('local'))return;
  if(url.origin===location.origin&&onlinePages.has(url.pathname)){
   event.preventDefault();
   android.openLink(new URL(url.pathname+url.search+url.hash,webOrigin).href);
   return;
  }
  if (url.protocol !== 'tel:' && url.protocol !== 'sms:' && (url.protocol !== 'https:' || url.origin === location.origin)) return;
  event.preventDefault();
  android.openLink(url.href);
 });
}
