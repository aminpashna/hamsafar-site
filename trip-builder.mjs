import {mountManualWorkspace} from './manual-workspace-page.mjs';
import {builderDayActions,builderDayFields,builderStopActions} from './trip-builder-tools.mjs';
import {newBuilderStop,builderDatesAfter} from './trip-builder-core.mjs';
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
let editor;
function configure({root,form,draft}){
 if(draft.details.transport==='ship')draft.details.transport='ferry';
 const intro=node('div','','builder-intro');intro.append(node('p','سفر را روزبه‌روز و بخش‌به‌بخش خودت بساز؛ هر جا خواستی برای انتخاب مکان، تکمیل یک بخش یا رزرو از همسفر کمک بگیر.'),node('p','با «نمای برنامه، بودجه و خدمات» همان برنامه‌ریز سفر را باز می‌کنی: بزن بریم، نقشه، رادیو همراه، همسفرها و امکانات ویژهٔ مشترکین.'));
 const ideas=node('a','هنوز مقصد انتخاب نکرده‌ام');ideas.href='./trip-ideas.html';intro.append(ideas);root.querySelector('h1').after(intro);
 const fields=node('div','','fields builder-details');
 for(const [name,label,min,max,value] of [['travelers','تعداد مسافران',1,50,'2'],['budget','بودجهٔ کل گروه (میلیون تومان)',0,1000000,'']]){
  const wrap=node('label',label),input=node('input');input.name=name;input.type='number';input.min=min;input.max=max;input.value=draft.details[name]??value;input.step=name==='budget'?'any':'1';input.required=name==='travelers';wrap.append(input);fields.append(wrap);
 }
 const party=node('label','همراهان سفر'),partySelect=node('select');partySelect.name='party';for(const label of ['بزرگسال','خانواده با کودک','همراه سالمند'])partySelect.add(new Option(label,label));party.append(partySelect);fields.append(party);
 const mode=node('label','روش غالب سفر'),modeSelect=node('select');modeSelect.name='transport';for(const [value,title] of [['road','جاده‌ای'],['train','قطار'],['plane','هواپیما'],['bus','اتوبوس'],['ferry','کشتی']])modeSelect.add(new Option(title,value));mode.append(modeSelect);fields.append(mode);
 form.querySelector('button').before(fields);form.elements.title.placeholder='مثلاً سفر سه‌روزهٔ تهران تا کاشان';
 const toolbar=root.querySelector('#actions');
 function action(label,fn){const b=node('button',label);b.type='button';b.addEventListener('click',fn);return b;}
 toolbar.prepend(action('ذخیرهٔ سفر',()=>editor.openPlan('save')),action('افزودن روز',()=>{try{form.elements.end.value=builderDatesAfter(editor.getDraft());editor.commitDetails();}catch(e){root.querySelector('#status').textContent=e.message;}}));
 root.querySelector('#preview').textContent='نمای برنامه، بودجه و خدمات';
 const reservation=root.querySelector('#reservations');reservation.classList.add('builder-attachments');reservation.prepend(node('p','برای انتخاب و رزرو آزمایشی غذا و اقامت، دکمهٔ رزروِ همان روز یا بخش را بزن. کدها و فایل‌های رزروهای بیرونی را می‌توانی اینجا دستی پیوست کنی.'));
 const all=node('a','مشاهدهٔ رزروهای آزمایشی همسفر');all.href='./venues.html#venue-reservations';reservation.prepend(all);
 const explore=root.querySelector('#explore');explore.before(root.querySelector('#days'));
 for(const [section,title] of [[explore,'کاوش و پیشنهادهای تکمیلی'],[reservation,'رزروهای بیرونی و پیوست‌ها']]){
  const disclosure=node('details','','builder-auxiliary');disclosure.append(node('summary',title));section.before(disclosure);disclosure.append(section);
 }
 root.querySelector('#days-nav').addEventListener('click',event=>{const link=event.target.closest('a');if(link){const id=link.getAttribute('href')?.slice(1),disclosure=id&&root.querySelector('[id="'+id+'"]')?.closest('.builder-auxiliary');if(disclosure)disclosure.open=true;}});
}
editor=mountManualWorkspace({title:'ساخت سفر',createURL:'./suggestions.html?new=1',editor:{builder:true,notesMax:500,draftKey:'hamsafar-trip-builder-draft-v1',deferBudget:true,configure,dayFields:builderDayFields,dayActions:builderDayActions,stopActions:builderStopActions,makeStop:({draft,date,kind})=>newBuilderStop(draft,date,kind||'visit')}});
