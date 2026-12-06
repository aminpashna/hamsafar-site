import {androidDevice} from './android-runtime.mjs';
import {speechChunks} from './assistant-voice-core.mjs';
const abortError=()=>new DOMException('مکالمه متوقف شد.','AbortError');
const token=()=>crypto.randomUUID();
let nativeListening=false;
export const isNativeVoiceListening=()=>nativeListening;
export const textOnlyVoiceNotice='پخش پاسخ صوتی فارسی در این دستگاه در دسترس نیست؛ سؤالت را با میکروفن بپرس و پاسخ را به‌صورت متن ببین.';
export function conversationAvailability(){
 const device=androidDevice();
 if(device?.listenConversation)return {available:true,native:true};
 if(device?.listen)return {available:false,reason:'برای دریافت سؤال با این دکمه، اپ را به نسخهٔ ۴.۱.۳ یا جدیدتر به‌روز کن؛ فعلاً می‌توانی سؤال را تایپ کنی.'};
 if(!(window.SpeechRecognition??window.webkitSpeechRecognition))return {available:false,reason:'این مرورگر دریافت گفتار را پشتیبانی نمی‌کند. از اپ جدید همسفر یا مرورگر دارای تشخیص گفتار استفاده کن.'};
 return {available:true,native:false};
}
export async function checkConversationAudio(){
 const capability=conversationAvailability();if(!capability.available)throw Error(capability.reason);
 const ready={playback:true,notice:''},textOnly={playback:false,notice:textOnlyVoiceNotice};
 const device=androidDevice();
 if(capability.native){let state;try{state=JSON.parse(device.conversationState());}catch{}return device.speakConversation&&state?.ttsReady?ready:textOnly;}
 const engine=window.speechSynthesis;
 if(!engine?.getVoices||!window.SpeechSynthesisUtterance)return textOnly;
 try{
  const persian=()=>engine.getVoices().some(v=>/^fa(?:[-_]|$)/i.test(v.lang));
  if(persian())return ready;
  await new Promise(resolve=>{const done=()=>{clearTimeout(timer);engine.removeEventListener?.('voiceschanged',done);resolve();};const timer=setTimeout(done,1500);engine.addEventListener?.('voiceschanged',done,{once:true});});
  return persian()?ready:textOnly;
 }catch{return textOnly;}
}
export function listenConversation(signal){
 if(signal.aborted)return Promise.reject(abortError());
 const device=androidDevice();
 if(device?.listenConversation)return new Promise((resolve,reject)=>{
  const id=token();nativeListening=true;let settled=false;
  const finish=(error,text)=>{if(settled)return;settled=true;clearTimeout(timer);nativeListening=false;document.removeEventListener('hamsafar-conversation-result',result);signal.removeEventListener('abort',cancel);error?reject(error):resolve(text);};
  const result=event=>{if(event.detail?.id===id)finish(null,String(event.detail.text??'').slice(0,2000));};
  const cancel=()=>{finish(abortError());device.cancelConversationListen(id);};
  const timer=setTimeout(()=>{device.cancelConversationListen(id);finish(Error('دریافت گفتار طول کشید؛ مکالمه را دوباره شروع کن.'));},90000);
  document.addEventListener('hamsafar-conversation-result',result);signal.addEventListener('abort',cancel,{once:true});
  try{device.listenConversation(id);}catch(error){finish(error);}
 });
 return new Promise((resolve,reject)=>{
  const Recognition=window.SpeechRecognition??window.webkitSpeechRecognition;if(!Recognition){reject(Error(conversationAvailability().reason));return;}
  const recognition=new Recognition();recognition.lang='fa-IR';recognition.interimResults=false;recognition.continuous=false;let settled=false;
  const finish=(error,text)=>{if(settled)return;settled=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);recognition.onresult=recognition.onerror=recognition.onend=null;try{recognition.abort();}catch{}error?reject(error):resolve(text);};
  const cancel=()=>finish(abortError());const timer=setTimeout(()=>finish(Error('گفتاری دریافت نشد؛ مکالمه را دوباره شروع کن.')),45000);
  recognition.onresult=event=>finish(null,String(event.results[0][0].transcript).slice(0,2000));
  recognition.onerror=event=>finish(Error(({ 'not-allowed':'اجازهٔ میکروفن داده نشده است. از تنظیمات مرورگر اجازهٔ میکروفن را فعال کن.','audio-capture':'میکروفن در دسترس نیست.','network':'سرویس دریافت گفتار به اینترنت نیاز دارد.','no-speech':'گفتاری دریافت نشد؛ برای ادامه دوباره شروع کن.','service-not-allowed':'سرویس تشخیص گفتار در این مرورگر در دسترس نیست.'})[event.error]??'دریافت گفتار ممکن نشد؛ دوباره شروع کن.'));
  recognition.onend=()=>finish(null,'');signal.addEventListener('abort',cancel,{once:true});
  try{recognition.start();}catch(error){finish(error);}
 });
}
function nativeSpeak(text,signal,device){return new Promise((resolve,reject)=>{
 const id=token();let settled=false;
 const finish=error=>{if(settled)return;settled=true;clearTimeout(timer);document.removeEventListener('hamsafar-conversation-speech',result);signal.removeEventListener('abort',cancel);error?reject(error):resolve();};
 const result=event=>{if(event.detail?.id!==id)return;if(event.detail.state==='done')finish();else if(['error','stopped'].includes(event.detail.state))finish(Error('پخش پاسخ متوقف شد؛ برای ادامه دوباره شروع کن.'));};
 const cancel=()=>{finish(abortError());device.stopSpeech();};const timer=setTimeout(()=>{device.stopSpeech();finish(Error('پخش پاسخ طول کشید؛ مکالمه متوقف شد.'));},180000);
 document.addEventListener('hamsafar-conversation-speech',result);signal.addEventListener('abort',cancel,{once:true});
 try{device.speakConversation(JSON.stringify({id,text}));}catch(error){finish(error);}
});}
export async function speakConversation(answer,signal){
 const text=typeof answer==='string'?answer:answer.text;
 for(const chunk of speechChunks(text)){
  if(signal.aborted)throw abortError();const device=androidDevice();
  if(device?.speakConversation){await nativeSpeak(chunk,signal,device);continue;}
  await new Promise((resolve,reject)=>{
   const engine=window.speechSynthesis,voice=engine?.getVoices().find(v=>/^fa(?:[-_]|$)/i.test(v.lang));if(!voice){reject(Error('صدای فارسی برای خواندن پاسخ در دسترس نیست.'));return;}
   const utterance=new SpeechSynthesisUtterance(chunk);utterance.voice=voice;utterance.lang='fa-IR';let settled=false;
   const finish=error=>{if(settled)return;settled=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);utterance.onend=utterance.onerror=null;error?reject(error):resolve();};
   const cancel=()=>{finish(abortError());engine.cancel();};const timer=setTimeout(()=>{finish(Error('پخش پاسخ طول کشید؛ مکالمه متوقف شد.'));engine.cancel();},180000);
   utterance.onend=()=>finish();utterance.onerror=()=>finish(Error('پخش پاسخ صوتی ممکن نشد.'));signal.addEventListener('abort',cancel,{once:true});engine.speak(utterance);
  });
 }
}
