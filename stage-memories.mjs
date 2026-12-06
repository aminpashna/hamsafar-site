const get = id=>document.getElementById(id);
const form = get('stage-memory-form');
const picker = get('stage-memory-step');
const list = get('stage-memory-list');
const note = get('stage-memory-note');
const files = get('stage-memory-files');
const status = get('stage-memory-status');
const date = new Intl.DateTimeFormat('fa-IR',{month:'long',day:'numeric',timeZone:'UTC'});
const maxBytes = 60*1024*1024;
let keys = [];
let database;
let refreshVersion = 0;
let saving = false;
let previews = [];

function connect() {
 if (!database) database = new Promise((resolve,reject)=>{
  const request = indexedDB.open('hamsafar-stage-memories',1);
  request.onupgradeneeded = ()=>{
   const store = request.result.createObjectStore('memories',{keyPath:'id'});
   store.createIndex('stage','stage');
  };
  request.onsuccess = ()=>resolve(request.result);
  request.onerror = ()=>reject(request.error);
 }).catch(error=>{ database = undefined; throw error; });
 return database;
}

async function access(mode,operation) {
 const db = await connect();
 return new Promise((resolve,reject)=>{
  const transaction = db.transaction('memories',mode);
  const request = operation(transaction.objectStore('memories'));
  transaction.oncomplete = ()=>resolve(request.result);
  transaction.onabort = ()=>reject(transaction.error);
 });
}

function make(tag,text='') {
 const element = document.createElement(tag);
 element.textContent = text;
 return element;
}

function releasePreviews() {
 for (const url of previews) URL.revokeObjectURL(url);
 previews = [];
}

function render(record) {
 const card = make('article');
 const text = make('p',record.note);
 const media = make('div');
 media.className = 'stage-media';
 for (const file of record.files) {
  const url = URL.createObjectURL(file);
  previews.push(url);
  const video = file.type.startsWith('video/');
  const preview = make(video ? 'video' : 'img');
  preview.src = url;
  if (video) {
   preview.controls = true;
   preview.preload = 'metadata';
   preview.playsInline = true;
  } else {
   preview.alt = file.name || 'عکس خاطره';
   preview.loading = 'lazy';
  }
  media.append(preview);
 }
 if (record.note) card.append(text);
 if (record.files.length) card.append(media);
 const remove = make('button','حذف خاطره');
 remove.type = 'button';
 remove.addEventListener('click',async ()=>{
  if (!window.confirm('این خاطره از همین دستگاه حذف شود؟')) return;
  remove.disabled = true;
  try {
   await access('readwrite',store=>store.delete(record.id));
   await refresh();
  } catch { status.textContent = 'حذف خاطره انجام نشد.'; }
  finally { remove.disabled = false; }
 });
 card.append(remove);
 return card;
}

async function refresh() {
 const version = ++refreshVersion;
 const key = keys[Number(picker.value)];
 releasePreviews();
 list.replaceChildren();
 if (!key) return;
 try {
  const records = await access('readonly',store=>store.index('stage').getAll(key));
  if (version !== refreshVersion) return;
  records.sort((a,b)=>b.created-a.created);
  list.replaceChildren(...records.map(render));
 } catch {
  if (version === refreshVersion) status.textContent = 'خواندن خاطره‌های ذخیره‌شده ممکن نشد.';
 }
}

export function setMemorySteps(steps) {
 const route = JSON.stringify(steps.filter(({entry})=>entry.leg).map(({day,entry})=>[day.date,...entry.leg]));
 keys = steps.map(({day,entry},index)=>JSON.stringify([route,day.date,day.city,entry.kind,entry.title,index]));
 picker.replaceChildren(...steps.map(({day,entry},index)=>{
  const option = make('option',date.format(new Date(day.date+'T00:00:00Z'))+' · '+entry.title);
  option.value = String(index);
  return option;
 }));
 form.reset();
 status.textContent = '';
 refresh();
}

export function selectMemoryStep(index) {
 if (Number(picker.value) === index || !keys[index]) return;
 if (saving || note.value.trim() || files.files.length) {
  status.textContent = 'پیش‌نویس هنوز برای مرحلهٔ قبلی است. اول آن را ثبت کن یا مرحله را از فهرست عوض کن.';
  return;
 }
 picker.value = String(index);
 refresh();
}

picker.addEventListener('change',()=>{
 status.textContent = '';
 refresh();
});

form.addEventListener('submit',async event=>{
 event.preventDefault();
 if (saving) return;
 const stage = keys[Number(picker.value)];
 if (!stage) return;
 const caption = note.value.trim();
 const media = [...files.files];
 if (!caption && !media.length) {
  status.textContent = 'یک یادداشت، عکس یا فیلم اضافه کن.';
  return;
 }
 if (media.length>5 || media.reduce((sum,file)=>sum+file.size,0)>maxBytes ||
     media.some(file=>!/^(image|video)\//.test(file.type))) {
  status.textContent = 'تا ۵ عکس یا فیلم با حجم مجموع ۶۰ مگابایت انتخاب کن.';
  return;
 }
 saving = true;
 const submit = form.querySelector('button');
 submit.disabled = true;
 try {
  const record = {id:crypto.randomUUID(),stage,note:caption,files:media,created:Date.now()};
  await access('readwrite',store=>store.add(record));
  if (keys[Number(picker.value)] === stage) {
   note.value = '';
   files.value = '';
  }
  status.textContent = 'خاطره برای مرحلهٔ انتخاب‌شده ذخیره شد.';
  await refresh();
 } catch { status.textContent = 'ذخیره انجام نشد. فضای دستگاه را بررسی کن و دوباره امتحان کن.'; }
 finally { saving = false; submit.disabled = false; }
});
