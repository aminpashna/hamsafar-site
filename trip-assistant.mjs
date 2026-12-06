import {assistantContext,assistantHistory,assistantWireHistory,assistantStorageKey} from './trip-assistant-core.mjs';
import {stopDictation} from './travel-voice.mjs';
import {VoiceConversation} from './assistant-voice-core.mjs';
import {listenConversation,speakConversation,checkConversationAudio,isNativeVoiceListening,textOnlyVoiceNotice} from './assistant-voice-device.mjs';
import {AssistantAttachments} from './assistant-attachments.mjs';
import {openGooglePlaces} from './google-places.mjs';
const get=id=>document.getElementById('trip-assistant'+(id?'-'+id:''));
const node=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
let trip=null,scope=null,history=[],generation=0,pending=null,sessionUser=null,identityTask=null,identityEpoch=0;
const defaults=['جای دیدنی بیشتری پیشنهاد بده','برای غذا و استراحت چه پیشنهادی داری؟','چطور این برنامه را سبک‌تر کنم؟'];
let voiceStarting=false,voiceStartVersion=0,voicePlayback=true,voiceTextAnswered=false,attachments=null,submitting=false;
const memoryHistories=new Map();
let resetOnIdentity=false;
const voiceMessages={listening:'در حال شنیدن… سؤالت را بگو. برای پایان بگو «پایان مکالمه».',thinking:'سؤال ارسال شد؛ در حال آماده‌کردن پاسخ…',speaking:'در حال خواندن پاسخ… پس از پایان، نوبت صحبت توست.'};
const microphoneIcon='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/></svg>';
const stopIcon='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
function voiceStatus(text){get('voice-status').textContent=text;get('voice-status').hidden=!text;}
function updateVoiceControl(){
 const active=conversation.active||voiceStarting,waiting=submitting||!!pending,button=get('mic'),label=voiceStarting?'توقف آماده‌سازی مکالمه':active?'توقف مکالمهٔ صوتی':voicePlayback?'شروع مکالمهٔ صوتی':'پرسیدن سؤال با میکروفن';
 button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',label);button.title=label;button.innerHTML=active?stopIcon:microphoneIcon;
 button.disabled=waiting&&!active;button.classList.toggle('is-listening',conversation.active&&conversation.phase==='listening');
 get('send').disabled=waiting||active;get('day').disabled=active;attachments?.lock(waiting||active);
}
const conversation=new VoiceConversation({listen:listenConversation,speak:speakConversation,
 ask:async(text,signal)=>{get('question').value=text;const answer=await send(null,{voice:true,signal});if(!answer&&!signal.aborted)throw Error(get('status').textContent||'پاسخ آماده نشد.');return answer;},
 onState:state=>{
  if(state==='answered')voiceTextAnswered=true;
  if(state!=='idle')voiceStatus(!voicePlayback?[textOnlyVoiceNotice,state==='answered'?'پاسخ متنی آماده است. برای سؤال بعدی میکروفن را بزن.':state==='listening'?'در حال شنیدن سؤال…':voiceMessages[state]].filter(Boolean).join(' '):voiceMessages[state]);updateVoiceControl();
 },
 onActive:active=>{updateVoiceControl();document.dispatchEvent(new CustomEvent('hamsafar-assistant-audio',{detail:{active}}));if(!active)voiceStatus(!voicePlayback&&voiceTextAnswered?textOnlyVoiceNotice+' پاسخ متنی آماده است. برای سؤال بعدی میکروفن را بزن.':'مکالمهٔ صوتی متوقف شد. برای ادامه، میکروفن را بزن.');},
 onError:message=>{if(conversation.phase==='speaking'){voicePlayback=false;voiceTextAnswered=true;get('status').textContent='پاسخ را به‌صورت متن ببین. '+message;}else get('status').textContent=message;}
});
function stopConversation(message){voiceStartVersion++;voiceStarting=false;conversation.stop();updateVoiceControl();if(message)voiceStatus(message);}
function collapseAssistant(value,persist=true){
 if(value){stopConversation('با جمع‌کردن بخش، مکالمهٔ صوتی متوقف شد.');stopDictation();}
 get('body').hidden=value;get().classList.toggle('is-collapsed',value);get('toggle').setAttribute('aria-expanded',String(!value));get('toggle').textContent=value?'پرسیدن از همسفر ⌄':'جمع کردن ⌃';
 if(persist)try{localStorage.setItem('hamsafar-trip-assistant-collapsed-v1',String(value));}catch{}
}
const key=()=>assistantStorageKey(sessionUser,scope);
function loadHistory(){const id=key();if(id&&memoryHistories.has(id)){history=assistantHistory(memoryHistories.get(id));return;}try{history=id?assistantHistory(JSON.parse(localStorage.getItem(id))):[];}catch{history=[];}}
async function refreshIdentity(){
 if(identityTask)return identityTask;
 const epoch=identityEpoch;
 identityTask=(async()=>{try{
  const response=await fetch('/api/travel-assistant/session',{signal:AbortSignal.timeout(9000)});if(!response.ok&&response.status!==401)return;
  if(epoch!==identityEpoch)return;
  const data=response.ok?await response.json():null,next=typeof data?.user==='string'?data.user:null;
  const changed=sessionUser!==next;
  if(changed){if(sessionUser!==null){stopConversation('حساب تغییر کرد؛ برای ادامه دوباره شروع کن.');attachments?.clear();generation++;pending?.abort();pending=null;busy(false);}sessionUser=next;}
  if(resetOnIdentity&&next){history=[];persist();resetOnIdentity=false;}
  if(changed||!pending){loadHistory();render();}
 }catch{}finally{if(epoch===identityEpoch)identityTask=null;}})();return identityTask;
}
function persist(){const id=key();if(!id)return;const entries=assistantHistory(history);memoryHistories.set(id,entries);try{localStorage.setItem(id,JSON.stringify(entries));}catch{get('status').textContent='گفتگو در این صفحه هست، اما ذخیرهٔ آن روی دستگاه ممکن نشد.';}}
function render({forceBottom=false}={}){
 const log=get('log');if(!log)return;const previousScroll=log.scrollTop,stick=forceBottom||log.scrollHeight-log.scrollTop-log.clientHeight<40;log.replaceChildren();
 for(const item of history){const row=node('li','','trip-assistant-message');row.dataset.role=item.role;const who=item.role==='user'?'تو':item.source==='openai'?'همسفر · پاسخ هوش مصنوعی':item.source==='plan'?'همسفر · اطلاعات برنامه':'همسفر';row.append(node('small',who),node('p',item.content));if(item.attachments?.length)row.append(node('small','پیوست این پیام: '+item.attachments.map(f=>f.name).join('، ')+' · برای بررسی دوباره، فایل را مجدداً پیوست کن.','trip-assistant-file-meta'));
  for(const place of item.places??[]){const verify=node('button','بررسی در گوگل: '+place.name);verify.type='button';verify.addEventListener('click',()=>{
   const selected=Number(get('day').value),dayIndex=get('day').value!=='all'&&trip?.days[selected]?.city===place.city?selected:trip?.days.findIndex(d=>d.city===place.city)??-1;
   openGooglePlaces({query:place.name+'، '+place.city,city:place.city,category:place.category,onChoose:dayIndex>=0&&!new URLSearchParams(location.search).has('viewPlan')?reference=>{const detail={reference,dayIndex};document.dispatchEvent(new CustomEvent('hamsafar-add-google-stop',{detail}));if(detail.error)throw Error(detail.error);}:null});
  });row.append(verify);}
  log.append(row);}
 log.scrollTop=stick?log.scrollHeight:previousScroll;
}
function suggestions(values=defaults){
 const host=get('suggestions');if(!host)return;host.replaceChildren();
 for(const text of values.slice(0,3)){const button=node('button',text);button.type='button';button.onclick=()=>{get('question').value=text;get('question').focus({preventScroll:true});};host.append(button);}
}
function busy(value){submitting=value;get().setAttribute('aria-busy',String(value));get('send').textContent=value?'در حال پاسخ…':'بپرس ↑';updateVoiceControl();}
export function setTripAssistantPlan(days,budget,{id,title='',travelers=null,party=''}={}){
 if(!get())return;stopConversation();attachments?.clear();generation++;pending?.abort();pending=null;busy(false);
 trip=assistantContext(days,budget,{title,travelers,party});scope=String(id??title+'|'+days.map(({day})=>day.date+':'+day.city).join('|')).slice(0,180);
 loadHistory();
 const picker=get('day');picker.replaceChildren(new Option('کل سفر','all'));for(const [index,{day}]of days.entries())picker.add(new Option('روز '+new Intl.NumberFormat('fa-IR').format(index+1)+' · '+day.city,index));
 get('context').textContent=title?'با توجه به «'+title+'» و روزهای برنامه‌ات.':'از همسفر بپرس؛ با توجه به همین برنامه.';
 get('status').textContent='';get('question').value='';render();suggestions();void refreshIdentity();
}
async function send(event,{voice=false,signal}={}){
 if(!voice&&conversation.active)stopConversation();
 event?.preventDefault();const question=get('question').value.trim()||(attachments?.files.length?'پیوست‌ها را با توجه به برنامهٔ سفر بررسی کن.':'');if(!trip||!question||pending)return;
 const requestedScope=scope,requestedGeneration=generation;if(identityTask)await identityTask;if(!trip||pending||scope!==requestedScope||generation!==requestedGeneration||signal?.aborted)return;
 const epoch=generation,previous=[...history],selected=get('day').value;
 const payload={question,trip,selectedDay:selected==='all'?null:Number(selected),history:assistantWireHistory(previous),historyOwner:sessionUser};
 const fileMeta=attachments?.metadata()??[];
 history=[...history,{role:'user',content:question,...(fileMeta.length?{attachments:fileMeta}:{})}];render({forceBottom:true});busy(true);get('status').textContent='همسفر در حال آماده‌کردن پاسخ است…';
 const controller=new AbortController();pending=controller;const timeout=setTimeout(()=>controller.abort(),fileMeta.length?60000:40000);
 const cancel=()=>controller.abort();signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)controller.abort();
 try{
  if(fileMeta.length)payload.attachments=await attachments.wire();if(epoch!==generation)return;if(controller.signal.aborted)throw new DOMException('لغو شد.','AbortError');
  const response=await fetch('/api/travel-assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
  const data=await response.json().catch(()=>null);if(epoch!==generation)return;if(signal?.aborted)throw new DOMException('مکالمه متوقف شد.','AbortError');
  if(!response.ok||typeof data?.answer!=='string'){
   const error=Error(data?.error??'پاسخ دریافت نشد؛ دوباره تلاش کن.');error.status=response.status;error.user=data?.user;throw error;
  }
  if(typeof data.user==='string')sessionUser=data.user;
  history=assistantHistory([...history,{role:'assistant',content:data.answer,source:data.source,places:data.places}]);get('question').value='';attachments?.clear();render();suggestions(data.suggestions?.length?data.suggestions:defaults);
  get('status').textContent=data.source==='plan'?data.notice||'این پاسخ از اطلاعات ذخیره‌شدهٔ برنامه است.':'گفتگو برای همین سفر روی این دستگاه نگه داشته می‌شود.';persist();
  return {text:(data.source==='plan'?'بر اساس اطلاعات ذخیره‌شدهٔ برنامهٔ سفر: ':'')+data.answer};
 }catch(error){
  if(epoch!==generation)return;
  if(error.status===401||error.status===409&&error.user){sessionUser=error.status===401?null:error.user;loadHistory();}else history=previous;
  render();get('status').textContent=signal?.aborted?'مکالمه متوقف شد؛ سؤالت در کادر مانده است.':error.name==='AbortError'?'زمان دریافت پاسخ طول کشید؛ سؤالت باقی است و می‌توانی دوباره بفرستی.':error.message;
  if(error.status===401){const link=node('a','ورود به همسفر','trip-assistant-login');link.href='/signin-with-chatgpt?return_to='+encodeURIComponent(location.pathname+location.search+location.hash);link.target='_top';get('status').append(' ',link);}
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',cancel);if(epoch===generation){pending=null;busy(false);}}
}
if(get()){
 attachments=new AssistantAttachments({input:get('files'),button:get('attach'),list:get('attachments'),status:get('status'),onChange:count=>{get('question').required=!count;}});
 try{collapseAssistant(localStorage.getItem('hamsafar-trip-assistant-collapsed-v1')!=='false',false);}catch{}
 get('toggle').addEventListener('click',()=>collapseAssistant(!get('body').hidden));
 get('mic').addEventListener('click',async()=>{
  if(conversation.active||voiceStarting){stopConversation();return;}if(!trip||pending)return;if(attachments.files.length){voiceStatus('پیوست‌های انتخاب‌شده را با سؤال فعلی بفرست یا حذف کن؛ سپس میکروفن را برای مکالمه بزن.');return;}
  voiceStarting=true;voiceTextAnswered=false;const version=++voiceStartVersion;updateVoiceControl();voiceStatus('در حال آماده‌سازی میکروفن…');
  try{const capability=await checkConversationAudio();if(version!==voiceStartVersion)return;voicePlayback=capability.playback;stopDictation();voiceStarting=false;void conversation.start({playback:voicePlayback});}
  catch(error){if(version===voiceStartVersion){voiceStarting=false;updateVoiceControl();voiceStatus(error.message);}}
 });
 get('form').addEventListener('submit',send);
 get('question').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();get('form').requestSubmit();}});
 get('clear').addEventListener('click',()=>{stopConversation();stopDictation();attachments?.clear();generation++;pending?.abort();pending=null;history=[];resetOnIdentity=!sessionUser;persist();get('question').value='';get('day').value='all';busy(false);render();suggestions();voiceStatus('');get('status').textContent='گفتگوی تازه آماده است؛ برنامهٔ همین سفر را می‌شناسم.';get('question').focus({preventScroll:true});});
 document.addEventListener('hamsafar-assistant-dictation',event=>{get('question').value=String(event.detail).slice(0,2000);get().scrollIntoView({block:'center',behavior:'smooth'});get('question').focus({preventScroll:true});get('status').textContent='متن گفتار آماده است؛ برای گرفتن پاسخ «بپرس» را بزن.';});
 document.addEventListener('hamsafar-plan-cleared',()=>{stopConversation();stopDictation();attachments?.clear();generation++;pending?.abort();pending=null;trip=null;scope=null;history=[];busy(false);render();});
 window.addEventListener('pagehide',()=>{stopConversation();stopDictation();attachments?.clear();generation++;identityEpoch++;identityTask=null;pending?.abort();});
 window.addEventListener('pageshow',event=>{if(!event.persisted)return;generation++;pending?.abort();pending=null;sessionUser=null;history=[];busy(false);render();void refreshIdentity();get('status').textContent='دربارهٔ همین برنامه بپرس؛ سؤالت را می‌توانی ویرایش و ارسال کنی.';});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshIdentity();else if(!isNativeVoiceListening())stopConversation();});
 document.addEventListener('hamsafar-trip-tab-changed',event=>{if(event.detail!=='itinerary-panel')stopConversation();});
 for(const event of ['hamsafar-guidance-audio','hamsafar-narration-audio'])document.addEventListener(event,event=>{if(event.detail?.active&&conversation.active)stopConversation('مکالمه برای پخش راهنمای سفر متوقف شد؛ برای ادامه دوباره شروع کن.');});
 suggestions();
}
