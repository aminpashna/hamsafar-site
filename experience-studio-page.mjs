import {studioExperiences,studioExperience} from './studio-experiences.mjs';
import {studioDraft,readStudioDrafts,saveStudioDraft} from './studio-core.mjs';
import {saveExperienceCopy,readExperienceCopy} from './experience-copy.mjs';
import {dn,da,db,fa} from './demo-ui.mjs';
const get=id=>document.getElementById(id),form=get('studio-form'),status=get('studio-status'),params=new URLSearchParams(location.search);let draft;
function detailURL(item){return './experiences.html?'+new URLSearchParams({trip:item.id})+'#trip-experiences';}
function fill(value){
 draft=structuredClone(value);const copy=readExperienceCopy(draft.id,draft.templateId);if(copy)draft.item=copy.item;
 form.elements.template.value=draft.templateId;form.elements.title.value=draft.item.title;form.elements.summary.value=draft.item.summary;
 get('studio-chapter-fields').replaceChildren(...draft.item.chapters.map((chapter,index)=>{
  const field=dn('fieldset','','demo-panel');field.append(dn('legend','مرحلهٔ '+fa.format(index+1)+' · '+chapter.title));const label=dn('label','متن روایت'),text=dn('textarea');text.dataset.chapter=index;text.maxLength=2000;text.rows=4;text.required=true;text.value=chapter.text;label.append(text);field.append(label);return field;
 }));
 get('studio-episode-fields').replaceChildren(...draft.item.episodes.map((episode,index)=>{const field=dn('div','','demo-fields'),label=dn('label','عنوان اپیزود'),name=dn('input');name.dataset.episodeTitle=index;name.maxLength=100;name.required=true;name.value=episode.title;label.append(name);const textLabel=dn('label','متن اپیزود'),text=dn('textarea');text.dataset.episodeText=index;text.maxLength=2000;text.rows=3;text.required=true;text.value=episode.text;textLabel.append(text);field.append(label,textLabel);return field;}));
}
function save(){
 if(!form.reportValidity())throw Error('فیلدهای تجربه را کامل کن.');
 const next=structuredClone(draft);next.item.title=form.elements.title.value.trim();next.item.summary=form.elements.summary.value.trim();
 form.querySelectorAll('[data-chapter]').forEach(e=>{next.item.chapters[Number(e.dataset.chapter)].text=e.value.trim();});form.querySelectorAll('[data-episode-title]').forEach(e=>{next.item.episodes[Number(e.dataset.episodeTitle)].title=e.value.trim();});form.querySelectorAll('[data-episode-text]').forEach(e=>{next.item.episodes[Number(e.dataset.episodeText)].text=e.value.trim();});
 draft=saveStudioDraft(next);saveExperienceCopy(draft.id,draft.templateId,draft.item);status.textContent='پیش‌نویس روی همین دستگاه ذخیره شد؛ عمومی منتشر نشده است.';renderDrafts();return draft;
}
function preview(value,edit=false){saveExperienceCopy(value.id,value.templateId,value.item);location.href='./experiences.html?'+new URLSearchParams({trip:value.templateId,copy:value.id,...(edit?{view:'edit'}:{})})+'#trip-experiences';}
function renderDrafts(){const rows=readStudioDrafts(),box=get('studio-drafts');box.replaceChildren();if(!rows.length)box.append(dn('p','هنوز پیش‌نویسی ذخیره نکرده‌ای.'));for(const row of rows){const card=dn('article','','demo-record'),actions=dn('div','','demo-actions');card.append(dn('h3',row.item.title),dn('p',row.item.place+' · '+fa.format(row.item.days.length)+' روز · پیش‌نویس محلی'));actions.append(db('ادامهٔ ویرایش',()=>{fill(row);get('studio-editor').scrollIntoView({block:'start'});status.textContent='پیش‌نویس برای ویرایش باز شد.';}),db('پیش‌نمایش',()=>{try{preview(row);}catch{status.textContent='بازکردن پیش‌نویس ممکن نشد.';}}));card.append(actions);box.append(card);}}
for(const item of studioExperiences){form.elements.template.add(new Option(item.title,item.id));const card=dn('article','','studio-template'),img=dn('img'),info=dn('div'),actions=dn('div','','demo-actions');img.src=item.coverFile;img.alt='تصویرسازی '+item.title;img.loading='lazy';info.append(dn('small',item.theme+' · '+fa.format(item.days.length)+' روز'),dn('h3',item.title),dn('p',item.summary));actions.append(da('دیدن تجربه',detailURL(item)),db('طراحی با این الگو',()=>{fill(studioDraft(item.id));get('studio-editor').scrollIntoView({block:'start'});status.textContent='نسخهٔ تازه‌ای از این الگو آمادهٔ ویرایش است.';}));info.append(actions);card.append(img,info);get('studio-templates').append(card);}
form.elements.template.addEventListener('change',()=>fill(studioDraft(form.elements.template.value)));form.addEventListener('submit',e=>{e.preventDefault();try{save();}catch(error){status.textContent=error.message;}});
get('studio-preview').addEventListener('click',()=>{try{preview(save());}catch(e){status.textContent=e.message;}});get('studio-edit-plan').addEventListener('click',()=>{try{preview(save(),true);}catch(e){status.textContent=e.message;}});
const savedDrafts=readStudioDrafts(),existing=params.has('edit')?savedDrafts.find(d=>d.id===params.get('edit')):params.has('template')?null:savedDrafts[0];fill(existing??studioDraft(studioExperience(params.get('template'))?.id??studioExperiences[0].id));renderDrafts();
