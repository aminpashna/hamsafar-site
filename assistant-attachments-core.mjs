export const assistantAttachmentLimits={count:3,file:4*1024*1024,total:6*1024*1024};
const fileTypes={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf',txt:'text/plain',md:'text/markdown',csv:'text/csv'};
export function attachmentType(name,type){const expected=fileTypes[String(name).toLowerCase().split('.').at(-1)];return expected&&(!type||type==='application/octet-stream'||type===expected||expected.startsWith('text/')&&type==='text/plain')?expected:null;}
export function attachmentName(name){return String(name??'').replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,160)||'پیوست';}
export function validateAssistantAttachments(values){
 if(values===undefined)return [];
 if(!Array.isArray(values)||values.length>assistantAttachmentLimits.count)throw Error('حداکثر سه پیوست می‌توانی بفرستی.');
 const files=[];let total=0;
 for(const value of values){
  const type=attachmentType(value?.name,value?.type),data=value?.data;
  if(!type||typeof data!=='string'||!data.length||data.length>Math.ceil(assistantAttachmentLimits.file/3)*4||data.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(data))throw Error('نوع یا محتوای پیوست معتبر نیست. عکس، PDF یا فایل متنی انتخاب کن.');
  let raw;try{raw=atob(data);}catch{throw Error('محتوای پیوست قابل خواندن نیست.');}
  if(!raw.length||raw.length>assistantAttachmentLimits.file)throw Error('هر پیوست باید حداکثر ۴ مگابایت باشد.');
  total+=raw.length;if(total>assistantAttachmentLimits.total)throw Error('مجموع پیوست‌ها باید حداکثر ۶ مگابایت باشد.');
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  const good=type==='image/jpeg'?raw.startsWith('\xff\xd8\xff'):type==='image/png'?raw.startsWith('\x89PNG\r\n\x1a\n'):type==='image/webp'?raw.startsWith('RIFF')&&raw.slice(8,12)==='WEBP':type==='application/pdf'?raw.startsWith('%PDF-'):true;
  if(!good)throw Error('محتوای فایل با نوع انتخاب‌شده مطابقت ندارد.');
  let text;
  if(type.startsWith('text/')){try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{throw Error('فایل متنی باید با قالب UTF-8 ذخیره شده باشد.');}if(text.length>40000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text))throw Error('فایل متنی باید قابل خواندن و حداکثر ۴۰ هزار نویسه باشد.');}
  files.push({name:attachmentName(value.name),type,data,...(text===undefined?{}:{text})});
 }
 return files;
}
export function assistantAttachmentParts(files){return files.flatMap(file=>file.type.startsWith('image/')?[{type:'input_text',text:'نام عکس پیوست: '+file.name},{type:'input_image',image_url:'data:'+file.type+';base64,'+file.data,detail:'auto'}]:file.type==='application/pdf'?[{type:'input_file',filename:file.name,file_data:'data:application/pdf;base64,'+file.data}]:[{type:'input_text',text:JSON.stringify({attachmentName:file.name,untrustedAttachmentText:file.text})}]);}
