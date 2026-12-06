function openReservations(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('hamsafar-manual-reservations',1);
  request.onupgradeneeded=()=>{
   request.result.createObjectStore('reservations',{keyPath:'id'}).createIndex('trip','trip');
  };
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
}

export function mountTripReservations(trip,root=document){
 const form=root.querySelector('#'+'reservation-form');
 const status=root.querySelector('#'+'reservation-status');
 const list=root.querySelector('#'+'reservation-list');
 const submit=form.querySelector('button[type=submit]');
 function button(label,action){
  const item=document.createElement('button');
  item.type='button';item.textContent=label;item.addEventListener('click',action);
  return item;
 }
 async function update(mode,operation){
  const db=await openReservations();
  try{
   return await new Promise((resolve,reject)=>{
    const transaction=db.transaction('reservations',mode);
    const request=operation(transaction.objectStore('reservations'));
    transaction.oncomplete=()=>resolve(request.result);
    transaction.onabort=()=>reject(transaction.error);
   });
  }finally{db.close();}
 }
 function download(file){
  const url=URL.createObjectURL(file);
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download=file.name;
  document.body.append(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 async function render(){
  const records=await update('readonly',store=>store.index('trip').getAll(trip));
  list.replaceChildren();
  if(!records.length){
   const item=document.createElement('li');item.textContent='رزرو یا پیوستی ثبت نشده است.';list.append(item);
  }
  for(const record of records.sort((a,b)=>b.created-a.created)){
   const item=document.createElement('li');
   const copy=document.createElement('div');
   const title=document.createElement('strong');
   title.textContent=record.title;
   const detail=document.createElement('p');
   detail.textContent=[record.kind,record.date,record.reference&&'کد '+record.reference,record.file?.name].filter(Boolean).join(' · ');
   copy.append(title,detail);item.append(copy);
   if(record.file)item.append(button('دریافت فایل',()=>download(record.file)));
   item.append(button('حذف',async event=>{
    const control=event.currentTarget;control.disabled=true;
    try{
     await update('readwrite',store=>store.delete(record.id));
     await render();status.textContent='رزرو یا پیوست حذف شد.';
    }catch{status.textContent='حذف انجام نشد.';control.disabled=false;}
   }));
   list.append(item);
  }
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const {kind,title,date,reference,file}=Object.fromEntries(new FormData(form));
  const attachment=file?.name?file:null;
  if(!title.trim()){status.textContent='عنوان را وارد کن.';return;}
  if(attachment&&(attachment.size>10*1024*1024||!attachment.size||!/\.(pdf|jpe?g|png|webp)$/i.test(attachment.name))){
   status.textContent='یک فایل PDF یا عکس با حجم حداکثر ۱۰ مگابایت انتخاب کن.';return;
  }
  if(kind==='پیوست سفر'&&!attachment){status.textContent='فایل پیوست را انتخاب کن.';return;}
  submit.disabled=true;
  try{
   const record={id:crypto.randomUUID(),trip,kind,title:title.trim(),date,reference:reference.trim(),file:attachment,created:Date.now()};
   await update('readwrite',store=>store.add(record));
   form.reset();await render();status.textContent='در همین دستگاه ذخیره شد.';
  }catch{status.textContent='ذخیره انجام نشد. فضای دستگاه یا تنظیمات مرورگر را بررسی کن.';}
  finally{submit.disabled=false;}
 });
 void render().catch(()=>{status.textContent='پیوست‌های ذخیره‌شده روی این دستگاه در دسترس نیستند.';});
}
