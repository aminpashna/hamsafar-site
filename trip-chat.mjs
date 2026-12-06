const get=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const trip=params.get('trip');
let peer=params.get('with')??'';
const channel=get('chat-channel'), list=get('chat-messages'), status=get('chat-status');
const form=get('chat-compose');
const input=form.elements.message;
const format=new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',dateStyle:'short',timeStyle:'short'});
let snapshot='', lastRead=0, revision=0, reading=false, sending=false;
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});

async function api(thread,body){
 const path='/api/groups/'+encodeURIComponent(trip)+'/chat'+(thread?'?'+new URLSearchParams({with:thread}):'');
 const response=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const data=await response.json().catch(()=>null);
 if(!response.ok||!data) throw Error(data?.error??'گفت‌وگو در دسترس نیست. دوباره تلاش کن.');
 return data;
}
async function refresh(){
 if(reading) return;
 reading=true;
 const version=revision;
 try{
  const {title,members,messages}=await api(peer);
  if(version!==revision) return;
  get('trip-chat').hidden=false;
  get('chat-title').textContent=title;
  const options=[new Option('همهٔ همراهان',''),...members.map(member=>new Option(member.name,String(member.id)))];
  const keys=options.map(option=>[option.value,option.text]);
  if(JSON.stringify(keys)!==channel.dataset.options){
   channel.replaceChildren(...options);
   channel.dataset.options=JSON.stringify(keys);
  }
  channel.value=peer;
  get('chat-scope').textContent=peer?'پیام خصوصی با '+channel.selectedOptions[0]?.text:'پیام گروهی برای اعضای همین سفر';
  const latest=JSON.stringify(messages);
  if(snapshot!==latest){
   const follow=!snapshot||list.scrollHeight-list.scrollTop-list.clientHeight<75;
   list.replaceChildren(...messages.map(message=>{
    const row=node('li');if(message.mine)row.className='mine';
    const time=node('time',format.format(message.created));time.dateTime=new Date(message.created).toISOString();
    row.append(node('strong',message.mine?'تو':message.name),node('p',message.message),time);
    return row;
   }));
   if(!messages.length)list.append(node('li','هنوز پیامی در این گفت‌وگو نیست.'));
   if(follow)list.scrollTop=list.scrollHeight;
   snapshot=latest;
  }
  if(!sending)status.textContent='';
  const newest=messages.at(-1)?.id??0;
  if(!document.hidden&&newest>lastRead){
   await api(peer,{readThrough:newest});
   if(version===revision)lastRead=newest;
  }
 }catch(error){
  if(version===revision)status.textContent=error.message;
 }finally{
  reading=false;
  if(version!==revision)void refresh();
 }
}
channel.addEventListener('change',()=>{
 peer=channel.value;
 if(peer)params.set('with',peer);else params.delete('with');
 history.replaceState(null,'','?'+params);
 revision++;
 snapshot='';
 lastRead=0;
 list.replaceChildren();
 input.value='';
 void refresh();
});
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const message=input.value.trim();
 if(!message||sending)return;
 sending=true;
 input.disabled=channel.disabled=form.querySelector('button').disabled=true;
 try{
  await api(peer,{message});
  input.value='';
  revision++;
 }catch(error){status.textContent=error.message;}
 finally{
  sending=false;
  input.disabled=channel.disabled=form.querySelector('button').disabled=false;
  if(!input.value)void refresh();
 }
});
if(/^[a-f0-9]{32}$/.test(trip??'')){
 get('chat-back').href='./group-trip.html?'+new URLSearchParams({trip});
 void refresh();
 setInterval(()=>{if(!document.hidden&&!sending)void refresh();},4000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
}else status.textContent='برای باز کردن گفت‌وگو، ابتدا یک سفر را انتخاب کن.';
