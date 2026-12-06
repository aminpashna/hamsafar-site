export const isVoiceGoodbye=text=>/^(?:پایان مکالمه|توقف مکالمه|خداحافظ همسفر)[.!؟،\s]*$/.test(String(text).trim().replace(/ي/g,'ی').replace(/ك/g,'ک'));
export function speechChunks(text,max=2500){
 const chunks=[];let rest=String(text).trim();
 while(rest){let end=Math.min(max,rest.length);if(end<rest.length){const last=Math.max(rest.lastIndexOf('。',end),rest.lastIndexOf('؟',end),rest.lastIndexOf('.',end),rest.lastIndexOf('\n',end),rest.lastIndexOf(' ',end));if(last>max/2)end=last+1;}chunks.push(rest.slice(0,end).trim());rest=rest.slice(end).trim();}
 return chunks;
}
export class VoiceConversation{
 constructor({listen,speak,ask,onState=()=>{},onTranscript=()=>{},onError=()=>{},onActive=()=>{}}){Object.assign(this,{listen,speak,ask,onState,onTranscript,onError,onActive});this.active=false;this.phase='idle';this.sequence=0;}
 state(value){this.phase=value;this.onState(value);}
 stop(){if(!this.active)return;this.active=false;this.sequence++;this.controller?.abort();this.state('idle');this.onActive(false);}
 async start({playback=true}={}){
  if(this.active)return;this.active=true;const sequence=++this.sequence;const controller=new AbortController();this.controller=controller;this.onActive(true);
  const current=()=>this.active&&this.sequence===sequence&&!controller.signal.aborted;
  try{
   while(current()){
    this.state('listening');const text=(await this.listen(controller.signal)).trim();if(!current())break;
    if(!text)throw Error('گفتاری دریافت نشد. برای ادامه، مکالمهٔ صوتی را دوباره شروع کن.');
    if(isVoiceGoodbye(text)){this.stop();break;}
    this.onTranscript(text);this.state('thinking');const answer=await this.ask(text,controller.signal);if(!current())break;
    if(!answer)throw Error('پاسخ آماده نشد؛ مکالمه متوقف شد.');
    // Without speech output, end this turn so the traveler can read before explicitly asking again.
    if(!playback){this.state('answered');break;}
    this.state('speaking');await this.speak(answer,controller.signal);
   }
  }catch(error){if(current()&&error.name!=='AbortError')this.onError(error.message||'مکالمهٔ صوتی روی این دستگاه ممکن نشد.');}
  finally{if(this.sequence===sequence)this.stop();}
 }
}
