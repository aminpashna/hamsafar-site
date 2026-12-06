const styled=new WeakSet();
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
// The messages describe pending work, without inventing a percentage or completed stages.
export function startAILoading(target,{title='هوش مصنوعی در حال آماده‌سازی برنامه است',messages=[]}={}){
 if(document.head&&!styled.has(document)){
  const css=node('link');css.rel='stylesheet';css.href='./ai-loading.css';document.head.append(css);styled.add(document);
 }
 const card=node('div','','ai-loading'),spinner=node('span','','ai-loading-spinner'),copy=node('div','','ai-loading-copy'),detail=node('span',messages[0]||'لطفاً کمی صبر کن…','ai-loading-detail');
 spinner.setAttribute('aria-hidden','true');card.setAttribute('role','status');card.setAttribute('aria-live','polite');
 copy.append(node('strong',title),detail);card.append(spinner,copy);target.hidden=false;target.replaceChildren(card);target.setAttribute('aria-busy','true');
 let index=0,stopped=false;
 const timer=messages.length>1?setInterval(()=>{if(index<messages.length-1)detail.textContent=messages[++index];},8000):null;
 return ()=>{if(stopped)return;stopped=true;clearInterval(timer);card.remove();target.removeAttribute('aria-busy');};
}
