export const landscapeWorkspaceQuery='(min-width:640px) and (max-height:740px) and (min-aspect-ratio:3/2)';
export function installDisplayLayout(){
 if(document.querySelector('link[data-display-layout]'))return;
 const css=document.createElement('link');css.rel='stylesheet';css.href='./display-layout.css';css.dataset.displayLayout='';document.head.append(css);
 const viewport=document.querySelector('meta[name=viewport]');if(viewport&&!viewport.content.includes('viewport-fit'))viewport.content+=',viewport-fit=cover';
 const query=matchMedia(landscapeWorkspaceQuery),observed=new WeakSet();let frame;
 const height=selector=>{const el=document.querySelector(selector);return el&&!el.hidden?Math.ceil(el.getBoundingClientRect().height):0;};
 const measure=()=>{
  frame=null;
  document.body.style.setProperty('--radio-panel-height',height('.radio-mini')+'px');
  document.body.style.setProperty('--route-step-height',height('.map-live-step')+'px');
  for(const el of document.querySelectorAll('.radio-mini,.map-live-step'))if(!observed.has(el)){observed.add(el);observer?.observe(el);}
 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
 const update=()=>{
  if(document.body.classList.contains('workspace-landscape')!==query.matches){document.body.classList.toggle('workspace-landscape',query.matches);document.dispatchEvent(new Event('hamsafar-layout-change'));}
  schedule();
 };
 query.addEventListener('change',update);window.addEventListener('resize',update);window.visualViewport?.addEventListener('resize',schedule);
 new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});
 css.addEventListener('load',()=>{update();document.dispatchEvent(new Event('hamsafar-layout-change'));});update();
}
