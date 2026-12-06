export function installTripTabs(root=document){
 const tabs=[...root.querySelectorAll('[data-trip-section]')];
 if(!tabs.length)return ()=>{};
 const panels=tabs.map(tab=>root.getElementById(tab.dataset.tripSection));
 tabs[0].parentElement.setAttribute('role','tablist');
 function select(id,scroll=false){
  const index=tabs.findIndex(tab=>tab.dataset.tripSection===id);
  if(index<0||!panels[index])return;
  tabs.forEach((tab,i)=>{tab.classList.toggle('is-active',i===index);tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;panels[i]?.classList.toggle('trip-tab-inactive',i!==index);});
  root.dispatchEvent?.(new CustomEvent('hamsafar-trip-tab-changed',{detail:id}));
  if(scroll){tabs[index].scrollIntoView({block:'nearest',inline:'nearest'});panels[index].scrollIntoView({block:'start',behavior:'smooth'});}
 }
 tabs.forEach((tab,i)=>{
  tab.id='trip-tab-'+tab.dataset.tripSection;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',tab.dataset.tripSection);
  panels[i]?.setAttribute('role','tabpanel');panels[i]?.setAttribute('aria-labelledby',tab.id);if(panels[i])panels[i].tabIndex=0;
  tab.addEventListener('click',()=>select(tab.dataset.tripSection,true));
  tab.addEventListener('keydown',event=>{
   let target;if(event.key==='Home')target=0;else if(event.key==='End')target=tabs.length-1;else if(event.key==='ArrowLeft')target=(i+1)%tabs.length;else if(event.key==='ArrowRight')target=(i-1+tabs.length)%tabs.length;else return;
   event.preventDefault();select(tabs[target].dataset.tripSection);tabs[target].focus();
  });
 });
 const group=root.getElementById('group-preview'),empty=root.getElementById('companions-empty');
 if(group&&empty){const sync=()=>{empty.hidden=!group.hidden;};sync();new MutationObserver(sync).observe(group,{attributes:true,attributeFilter:['hidden']});}
 select('itinerary-panel');
 return select;
}
