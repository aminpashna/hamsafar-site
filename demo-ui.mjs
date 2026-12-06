export const dn=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
export const fa=new Intl.NumberFormat('fa-IR');
export const money=value=>fa.format(value)+' تومان';
export const da=(text,href)=>Object.assign(dn('a',text),{href});
export function db(text,handler,className=''){const b=dn('button',text,className);b.type='button';b.addEventListener('click',handler);return b;}
