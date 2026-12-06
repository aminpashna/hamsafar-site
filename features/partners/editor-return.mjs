// A fixed same-origin return path keeps the established editors part of the partner workflow.
export function installPartnerReturn(){
 if(new URLSearchParams(location.search).get('from')!=='partners')return;
 const main=document.querySelector('main');if(!main)return;
 const nav=document.createElement('nav');nav.setAttribute('aria-label','بازگشت به محیط شرکا');
 const link=document.createElement('a');link.textContent='بازگشت به همسفر شرکا';link.href='./business-partners.html#services';
 link.style.cssText='display:inline-flex;align-items:center;min-height:44px;margin-bottom:16px;padding:8px 14px;border:1px solid #bad2c9;border-radius:10px;color:#176b60;background:#fff;text-decoration:none;font-size:1rem';
 nav.append(link);main.prepend(nav);
}
