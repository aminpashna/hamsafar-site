import {dn,db,fa} from './demo-ui.mjs';
import {advanceStory} from './studio-core.mjs';
let speaking=false;
function stopSpeech(){if(!speaking)return;window.speechSynthesis?.cancel();speaking=false;document.dispatchEvent(new CustomEvent('hamsafar-narration-audio',{detail:{active:false}}));}
function read(text,status){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){status.textContent='خوانش صوتی در این مرورگر در دسترس نیست؛ متن روایت را می‌توانی بخوانی.';return;}
 stopSpeech();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='fa-IR';utterance.rate=.9;const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('fa'));if(voice)utterance.voice=voice;
 speaking=true;document.dispatchEvent(new CustomEvent('hamsafar-narration-audio',{detail:{active:true}}));utterance.onend=()=>{speaking=false;document.dispatchEvent(new CustomEvent('hamsafar-narration-audio',{detail:{active:false}}));status.textContent='خوانش پایان یافت.';};utterance.onerror=()=>{speaking=false;document.dispatchEvent(new CustomEvent('hamsafar-narration-audio',{detail:{active:false}}));status.textContent='خوانش فارسی روی این دستگاه آماده نیست؛ متن روایت در دسترس است.';};speechSynthesis.speak(utterance);status.textContent='در حال خواندن متن با صدای مرورگر…';
}
window.addEventListener('pagehide',stopSpeech);
export function mountStudioPlayer(item,target){
 if(!item.studioDemo||!item.chapters?.length)return;
 const section=dn('section','','studio-story-panel'),status=dn('p','','demo-status'),body=dn('div'),episodes=dn('div','','studio-episodes');section.id='studio-story-'+item.id;status.setAttribute('role','status');
 let hash=0;for(const c of JSON.stringify(item.chapters))hash=(hash*31+c.charCodeAt(0))|0;
 const key='hamsafar-story-progress:'+item.id+':'+hash;let progress={index:0,completed:false};try{const saved=JSON.parse(localStorage.getItem(key));if(Number.isInteger(saved?.index)&&saved.index>=0&&saved.index<item.chapters.length)progress=saved;}catch{}
 function save(){try{localStorage.setItem(key,JSON.stringify(progress));return true;}catch{status.textContent='نگهداری پیشرفت روی این دستگاه ممکن نشد.';return false;}}
 function render(){
  stopSpeech();body.replaceChildren();let answer;
  if(progress.completed){body.append(dn('h3','تجربهٔ داستانی را کامل کردی'),dn('p','یک عکس، جمله یا خاطره از این تجربه برای خودت نگه دار.'));return;}
  const chapter=item.chapters[progress.index];body.append(dn('small','مرحلهٔ '+fa.format(progress.index+1)+' از '+fa.format(item.chapters.length)),dn('h3',chapter.title),dn('p',chapter.text));
  const next=db(progress.index===item.chapters.length-1?'پایان تجربه':'مرحلهٔ بعد',()=>{try{progress=advanceStory(item,progress,answer);if(save())status.textContent='پیشرفت این تجربه روی همین دستگاه ذخیره شد.';render();}catch(e){status.textContent=e.message;}},'demo-primary');next.disabled=!!chapter.question;
  if(chapter.question){const choices=dn('fieldset','','studio-question');choices.append(dn('legend',chapter.question));chapter.options.forEach((text,index)=>choices.append(db(text,()=>{answer=index;const correct=index===chapter.answer;next.disabled=!correct;status.textContent=correct?'درست است؛ می‌توانی به مرحلهٔ بعد بروی.':'این پاسخ با سرنخ متن هماهنگ نیست؛ دوباره امتحان کن.';for(const b of choices.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.textContent===text));})));body.append(choices);}
  const actions=dn('div','','demo-actions');actions.append(db('خواندن روایت',()=>read(chapter.text,status)),next);body.append(actions);
 }
 section.append(dn('small','استودیو تجربه همسفر · نسخهٔ نمایشی','demo-eyebrow'),dn('h2','وارد داستان سفر شو'),dn('p','مرحله‌ها را به انتخاب خودت جلو ببر. روایت‌ها نمونه‌اند و اجرای آن‌ها به معنی رزرو خدمات یا تأیید حضور در مکان نیست.','demo-muted'),body);
 for(const episode of item.episodes??[]){const d=dn('details'),summary=dn('summary',episode.title);d.append(summary,dn('p',episode.text),db('خواندن متن اپیزود',()=>read(episode.text,status)));episodes.append(d);}
 const reset=db('شروع دوبارهٔ تجربه',()=>{progress={index:0,completed:false};if(save())status.textContent='تجربه از ابتدا آماده شد.';render();});section.append(dn('h3','رادیو و محتوای همراه این تجربه'),dn('p','پیش‌نمایش متن اپیزودها؛ خوانش صوتی با امکانات مرورگر انجام می‌شود.','demo-muted'),episodes,dn('div'));const controls=dn('div','','demo-actions');controls.append(db('توقف خوانش',stopSpeech),reset);section.append(controls,status);target.append(section);render();
}
