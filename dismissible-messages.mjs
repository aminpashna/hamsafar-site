// A message can be dismissed without changing form state, playback or a live trip.
const records=new WeakMap();
const selector='[role="status"],[role="alert"],[id$="-status"],#status,.radio-auto-notice,#site-notice';
let scheduled=false;
function enhance(){
 scheduled=false;
 for(const target of document.querySelectorAll(selector)){
  if(target.closest('#hamsafar-page-loader,[role="log"],.trip-assistant-log,.ai-loading,.trip-gps-notice,[aria-busy="true"]')||target.matches('.google-navigation-eta,.google-turn-banner'))continue;
  let record=records.get(target);
  const text=[...target.childNodes].filter(n=>n.nodeType!==1||!n.hasAttribute('data-message-dismiss')).map(n=>n.textContent).join('').trim();
  if(!text){if(record?.button.parentElement)record.button.remove();if(record)record.text='';continue;}
  if(!record&&target.querySelector('button[aria-label^="بستن"]'))continue;
  if(!record){
   const button=document.createElement('button');button.type='button';button.textContent='×';button.dataset.messageDismiss='';button.setAttribute('aria-label','بستن پیام');
   record={button,text,dismissed:false};records.set(target,record);
   button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();record.dismissed=true;target.hidden=true;});
  }
  if(record.dismissed&&(record.text!==text||!target.contains(record.button))){record.dismissed=false;target.hidden=false;}
  record.text=text;
  if(!target.classList.contains('dismissible-message'))target.classList.add('dismissible-message');
  if(!target.contains(record.button))target.append(record.button);
 }
}
function schedule(){if(!scheduled){scheduled=true;queueMicrotask(enhance);}}
if(typeof document!=='undefined'){
 const css=document.createElement('link');css.rel='stylesheet';css.href='./dismissible-messages.css';document.head.append(css);
 new MutationObserver(changes=>{if(changes.some(change=>!change.target.parentElement?.closest('.google-map-canvas,.map-canvas')))schedule();}).observe(document.body,{subtree:true,childList:true,characterData:true});enhance();
}
