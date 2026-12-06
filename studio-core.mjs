import {studioExperience} from './studio-experiences.mjs';
import {normalizeExperience,validateExperience} from './experience-copy.mjs';
const key='hamsafar-experience-studio-v1';
export function studioDraft(templateId){const template=studioExperience(templateId);if(!template)throw Error('الگوی تجربه پیدا نشد.');return {id:crypto.randomUUID(),templateId,item:structuredClone(template),updated:Date.now(),demo:true};}
export function readStudioDrafts(storage=globalThis.localStorage){try{const rows=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(rows)?rows.filter(r=>r?.demo===true&&studioExperience(r.templateId)&&r.item?.title&&r.id).slice(0,50):[];}catch{return [];}}
export function saveStudioDraft(draft,storage=globalThis.localStorage){
 if(!studioExperience(draft.templateId))throw Error('الگو معتبر نیست.');const item=validateExperience(normalizeExperience(draft.item));
 if(!item.title.trim()||item.title.length>100||item.summary.length>600||!Array.isArray(item.chapters)||!item.chapters.length||item.chapters.some(c=>!c.text.trim()||c.text.length>2000)||!Array.isArray(item.episodes)||!item.episodes.length||item.episodes.some(e=>!e.title.trim()||!e.text.trim()||e.text.length>2000))throw Error('عنوان، خلاصه و متن روایت و اپیزودها را کامل کن.');
 const next={...draft,item,updated:Date.now(),demo:true},rows=readStudioDrafts(storage).filter(r=>r.id!==draft.id);storage.setItem(key,JSON.stringify([next,...rows].slice(0,50)));return next;
}
export function advanceStory(item,progress,answer){
 const chapter=item.chapters?.[progress.index];if(!chapter||progress.completed)throw Error('این تجربه پایان یافته است.');
 if(chapter.question&&Number(answer)!==chapter.answer)throw Error('این پاسخ با سرنخ متن هماهنگ نیست؛ دوباره متن را بخوان.');
 return progress.index===item.chapters.length-1?{index:progress.index,completed:true}:{index:progress.index+1,completed:false};
}
