const entry=document.getElementById('admin-entry');
if(entry)fetch('/api/admin/access').then(response=>response.json()).then(({admin})=>{
 entry.hidden=!admin;
}).catch(()=>{});

const notice=document.getElementById('site-notice');
if(notice)fetch('/api/site-notice').then(response=>response.json()).then(({announcement})=>{
 if(announcement){notice.textContent=announcement;notice.hidden=false;}
}).catch(()=>{});
