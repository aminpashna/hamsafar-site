import {isNarrationPlaying} from './city-narration.mjs';
import {androidDevice} from './android-runtime.mjs';
import {cities} from './travel-guide.mjs';
let guidanceAudioToken=0,guidanceAudioTimer,dictationMode='assistant',dictationActive=false,dictationRecognition=null;
const status=text=>{const el=document.getElementById('trip-assistant-status')??document.getElementById('go-status');if(el)el.textContent=text;};
function guidanceAudio(active){document.dispatchEvent(new CustomEvent('hamsafar-guidance-audio',{detail:{active}}));}
function releaseGuidanceAudio(){++guidanceAudioToken;clearTimeout(guidanceAudioTimer);guidanceAudio(false);}
export function speak(text){
 if(isNarrationPlaying())return;
 if(typeof androidDevice()?.speak==='function'){
  releaseGuidanceAudio();guidanceAudio(true);guidanceAudioTimer=setTimeout(releaseGuidanceAudio,Math.min(90000,Math.max(5000,text.length*100)));androidDevice().speak(text);return;
 }
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){status('پخش صدای فارسی روی این دستگاه در دسترس نیست.');return;}
 const voice=speechSynthesis.getVoices().find(item=>/^fa(?:[-_]|$)/i.test(item.lang));if(!voice){status('صدای فارسی روی این دستگاه نصب نشده است.');return;}
 const token=++guidanceAudioToken;clearTimeout(guidanceAudioTimer);speechSynthesis.cancel();
 const message=new SpeechSynthesisUtterance(text);message.voice=voice;message.lang='fa-IR';
 message.onstart=()=>{if(token===guidanceAudioToken)guidanceAudio(true);};message.onend=()=>{if(token===guidanceAudioToken)releaseGuidanceAudio();};
 message.onerror=event=>{if(token===guidanceAudioToken)releaseGuidanceAudio();if(!['interrupted','canceled'].includes(event.error))status('پخش صدا ممکن نشد.');};speechSynthesis.speak(message);
}
export function playCity(name){if(cities[name])speak(cities[name].about);}
export function stopDictation(){dictationActive=false;try{dictationRecognition?.abort();}catch{}dictationRecognition=null;androidDevice()?.cancelDictation?.();}
export function startDictation(mode='assistant'){
 stopDictation();dictationActive=true;
 dictationMode=mode;
 releaseGuidanceAudio();androidDevice()?.stopSpeech?.();window.speechSynthesis?.cancel();
 if(typeof androidDevice()?.listen==='function'){androidDevice().listen();return;}
 const Recognition=window.SpeechRecognition??window.webkitSpeechRecognition;
 if(!Recognition){window.hamsafarVoiceResult('');return;}
 const recognition=new Recognition();dictationRecognition=recognition;recognition.lang='fa-IR';recognition.onresult=event=>window.hamsafarVoiceResult(event.results[0][0].transcript);recognition.onerror=()=>window.hamsafarVoiceResult('');recognition.onend=()=>{if(dictationActive)window.hamsafarVoiceResult('');};
 try{recognition.start();}catch{window.hamsafarVoiceResult('');}
}
export const listenForTravelCommand=()=>startDictation('command');
window.hamsafarVoiceResult=text=>{
 if(!dictationActive)return;dictationActive=false;dictationRecognition=null;
 if(!text){status('گفتار دریافت نشد؛ می‌توانی سؤال را تایپ کنی.');return;}
 if(dictationMode==='command'&&!document.dispatchEvent(new CustomEvent('hamsafar-trip-command',{detail:text,cancelable:true})))return;
 document.dispatchEvent(new CustomEvent('hamsafar-assistant-dictation',{detail:String(text).slice(0,2000)}));
};
window.hamsafarVoiceError=()=>{releaseGuidanceAudio();status('صدای فارسی روی این دستگاه در دسترس نیست.');};
