import {assistantAttachmentLimits,attachmentType,attachmentName} from './assistant-attachments-core.mjs';
export class AssistantAttachments{
 constructor({input,button,list,status,onChange=()=>{}}){Object.assign(this,{input,button,list,status,onChange});this.files=[];this.locked=false;button.onclick=()=>input.click();input.onchange=()=>this.add([...input.files]);}
 add(values){
  const files=[...this.files];
  for(const file of values){
   if(files.length>=assistantAttachmentLimits.count){this.status.textContent='حداکثر سه پیوست می‌توانی انتخاب کنی.';break;}
   const type=attachmentType(file.name,file.type);
   if(!type){this.status.textContent='این نوع فایل پشتیبانی نمی‌شود؛ عکس JPG، PNG، WEBP، فایل PDF، TXT، MD یا CSV انتخاب کن.';continue;}
   if(file.size>assistantAttachmentLimits.file||file.size===0){this.status.textContent='هر پیوست باید خالی نباشد و حداکثر ۴ مگابایت باشد.';continue;}
   if(files.reduce((sum,item)=>sum+item.file.size,0)+file.size>assistantAttachmentLimits.total){this.status.textContent='مجموع پیوست‌ها باید حداکثر ۶ مگابایت باشد.';continue;}
   files.push({id:crypto.randomUUID(),file,type,name:attachmentName(file.name),preview:type.startsWith('image/')?URL.createObjectURL(file):null});
  }
  this.files=files;this.input.value='';this.render();
 }
 render(){
  this.list.replaceChildren();
  for(const item of this.files){const row=document.createElement('li'),label=document.createElement('span'),remove=document.createElement('button');
   if(item.preview){const preview=document.createElement('img');preview.src=item.preview;preview.alt='پیش‌نمایش '+item.name;row.append(preview);}
   label.textContent=item.name+' · '+new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1}).format(item.file.size/1024)+' کیلوبایت';
   remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','حذف پیوست '+item.name);remove.disabled=this.locked;remove.onclick=()=>{if(item.preview)URL.revokeObjectURL(item.preview);this.files=this.files.filter(f=>f!==item);this.render();};row.append(label,remove);this.list.append(row);
  }
  this.list.hidden=!this.files.length;this.button.setAttribute('aria-label',this.files.length?'افزودن پیوست؛ '+new Intl.NumberFormat('fa-IR').format(this.files.length)+' فایل انتخاب شده':'پیوست عکس یا فایل');
  this.onChange(this.files.length);
 }
 lock(value){this.locked=value;this.button.disabled=value;this.input.disabled=value;this.render();}
 clear(){for(const file of this.files)if(file.preview)URL.revokeObjectURL(file.preview);this.files=[];this.input.value='';this.render();}
 metadata(){return this.files.map(({name,type})=>({name,type}));}
 async wire(){const snapshot=[...this.files],result=[];for(const item of snapshot){const bytes=new Uint8Array(await item.file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));result.push({name:item.name,type:item.type,data:btoa(binary)});}return result;}
}
