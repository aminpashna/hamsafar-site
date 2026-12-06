import {an,ab,dateLabel} from './accommodation-ui.mjs';

const historyURL='./accommodations.html#stay-my-bookings';
const receipts=new WeakMap();
let sequence=0;
const symbols={
 check:'m5 12 4 4L19 6',
 clipboard:'M9 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9z',
 copy:'M9 9h11v11H9zM15 5V4H4v11h1',
 close:'m6 6 12 12M18 6 6 18',
 clock:'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm2-3v6m10-6v6M3 11h18',
};
function symbol(name){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(k,v);
 path.setAttribute('d',symbols[name]);svg.append(path);return svg;
}
export function clearBookingReceipt(root){
 const old=receipts.get(root);
 if(old){old.remove();receipts.delete(root);}
}
export function showBookingReceipt(root,{id,state},{listingTitle,roomTitle,arrival,departure}={}){
 clearBookingReceipt(root);
 const n=++sequence,confirmed=state==='accepted';
 const title=confirmed?'رزرو تأیید شد':'درخواست رزرو ثبت شد';
 const description=confirmed?'می‌توانید جزئیات و نشانی اقامتگاه را در رزروهای من ببینید.':'درخواست شما ثبت شده، اما هنوز تأیید نشده است. میزبان تا ۲۴ ساعت فرصت پاسخ دارد.';
 const dialog=an('dialog','','stay-receipt-dialog');
 const heading=an('h2',title,'stay-receipt-title');heading.id='stay-receipt-title-'+n;heading.tabIndex=-1;
 const message=an('p',description,'stay-receipt-desc');message.id='stay-receipt-desc-'+n;
 dialog.setAttribute('aria-labelledby',heading.id);dialog.setAttribute('aria-describedby',message.id);
 const content=an('div','','stay-receipt-content');
 const dismiss=()=>{if(typeof dialog.close==='function')dialog.close();else{dialog.removeAttribute('open');reopen.focus();}};
 const close=ab('',dismiss,'stay-receipt-close');close.setAttribute('aria-label','بستن رسید رزرو');close.append(symbol('close'));
 const lead=an('div','','stay-receipt-lead'),art=an('div','','stay-receipt-mark');
 art.append(symbol(confirmed?'check':'clipboard'));
 const statePill=an('span',confirmed?'تأییدشده':'در انتظار پاسخ میزبان','stay-receipt-state');
 statePill.dataset.state=confirmed?'accepted':'pending';
 statePill.prepend(symbol(confirmed?'check':'clock'));
 lead.append(art,statePill,heading,message);
 content.append(close,lead);
 if(listingTitle||roomTitle||(arrival&&departure)){
  const recap=an('div','','stay-receipt-recap'),text=an('div');
  if(listingTitle||roomTitle)text.append(an('strong',[listingTitle,roomTitle].filter(Boolean).join(' · ')));
  if(arrival&&departure)text.append(an('p','ورود '+dateLabel(arrival)+' · خروج '+dateLabel(departure)));
  recap.append(symbol('calendar'),text);content.append(recap);
 }
 const tracking=an('div','','stay-receipt-tracking'),row=an('div','','stay-receipt-code-row'),code=an('input');
 code.type='text';code.value=String(id);code.readOnly=true;code.dir='ltr';code.id='stay-receipt-code-'+n;code.autocomplete='off';code.spellcheck=false;
 const label=an('label','کد پیگیری رزرو');label.htmlFor=code.id;
 const announcement=an('p','','stay-receipt-copy-status');announcement.setAttribute('role','status');
 const glyph=an('span','','stay-receipt-copy-icon'),copyLabel=an('span','کپی');
 glyph.append(symbol('copy'));
 const copy=ab('',async()=>{
  try{
   if(typeof navigator.clipboard?.writeText!=='function')throw Error('Clipboard unavailable');
   await navigator.clipboard.writeText(code.value);
   copyLabel.textContent='کپی شد';glyph.replaceChildren(symbol('check'));
   announcement.textContent='کد پیگیری کپی شد.';
  }catch{
   code.focus();code.select();announcement.textContent='کپی خودکار ممکن نشد. کد انتخاب شده است و می‌توانید آن را کپی کنید.';
  }
 },'stay-receipt-copy');
 copy.setAttribute('aria-label','کپی کد پیگیری رزرو');copy.append(glyph,copyLabel);
 row.append(code,copy);tracking.append(label,row,announcement);content.append(tracking);

 const actions=an('div','','stay-receipt-actions'),history=an('a','مشاهدهٔ رزروهای من','stay-receipt-primary');
 history.href=historyURL;
 actions.append(history,ab('بستن',dismiss,'stay-receipt-back'));content.append(actions);
 dialog.append(content);document.body.append(dialog);receipts.set(root,dialog);
 const open=()=>{
  if(dialog.open)return;
  try{dialog.showModal();}catch{dialog.setAttribute('open','');}
  heading.focus({preventScroll:true});
 };
 const preview=an('div','','stay-receipt-preview'),previewCopy=an('div'),previewIcon=an('span','','stay-receipt-preview-icon');
 previewIcon.append(symbol(confirmed?'check':'clipboard'));
 previewCopy.append(an('strong',title),an('p',confirmed?'رزرو از بخش «رزروهای من» در دسترس است.':'هنوز در انتظار تأیید میزبان است.'));
 const reopen=ab('دیدن کد پیگیری',open,'light stay-receipt-reopen'),inlineHistory=an('a','رزروهای من');
 inlineHistory.href=historyURL;
 const previewActions=an('div','','stay-receipt-preview-actions');previewActions.append(reopen,inlineHistory);
 preview.append(previewIcon,previewCopy,previewActions);
 root.classList.remove('stay-success');root.replaceChildren(preview);
 dialog.addEventListener('close',()=>{if(reopen.isConnected)reopen.focus({preventScroll:true});});
 root.scrollIntoView({block:'nearest'});
 open();
}
