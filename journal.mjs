const get = id => document.getElementById(id);
const form = get('journal-form');
const cards = get('journal-cards');
const status = get('journal-status');
const add = get('journal-add');
const save = get('journal-save');
let editing = null;
let photoUrls = [];

const database = new Promise((resolve,reject) => {
 const request = indexedDB.open('hamsafar-journal',1);
 request.onupgradeneeded = () => request.result.createObjectStore('trips',{keyPath:'id'});
 request.onsuccess = () => resolve(request.result);
 request.onerror = () => reject(request.error);
});

async function execute(mode,operation) {
 const db = await database;
 return new Promise((resolve,reject) => {
  const transaction = db.transaction('trips',mode);
  const request = operation(transaction.objectStore('trips'));
  transaction.oncomplete = () => resolve(request.result);
  transaction.onabort = () => reject(transaction.error);
  transaction.onerror = () => reject(transaction.error);
 });
}

function action(label,callback) {
 const button = document.createElement('button');
 button.type = 'button';
 button.textContent = label;
 button.addEventListener('click',callback);
 return button;
}

function setForm(trip) {
 editing = trip;
 form.reset();
 get('trip-title').value = trip?.title ?? '';
 get('trip-place').value = trip?.place ?? '';
 get('trip-date').value = trip?.date ?? '';
 get('trip-note').value = trip?.note ?? '';
 get('trip-remove-wrap').hidden = !trip?.photo;
 save.textContent = trip ? 'ذخیرهٔ تغییرات' : 'ذخیرهٔ تجربه';
 form.hidden = false;
 add.setAttribute('aria-expanded','true');
 get('trip-title').focus();
}

function closeForm(restoreFocus = true) {
 form.hidden = true;
 form.reset();
 editing = null;
 add.setAttribute('aria-expanded','false');
 if (restoreFocus) add.focus();
}

function appendTrip(trip) {
 const card = document.createElement('article');
 card.className = 'card';
 if (trip.photo) {
  const photo = document.createElement('img');
  photo.className = 'trip-photo';
  photo.alt = 'عکس سفر به ' + trip.place;
  photo.loading = 'lazy';
  photo.src = URL.createObjectURL(trip.photo);
  photoUrls.push(photo.src);
  card.append(photo);
 }
 const body = document.createElement('div');
 body.className = 'cardbody';
 const meta = document.createElement('p');
 meta.className = 'muted hint';
 meta.textContent = trip.place;
 if (trip.date) {
  const date = document.createElement('time');
  date.dateTime = trip.date;
  const display = new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeZone:'UTC'});
  date.textContent = ' · ' + display.format(new Date(trip.date + 'T00:00:00Z'));
  meta.append(date);
 }
 const title = document.createElement('h3');
 title.textContent = trip.title;
 const note = document.createElement('p');
 note.className = 'trip-note';
 note.textContent = trip.note;
 const controls = document.createElement('div');
 controls.className = 'chips';
 controls.append(action('ویرایش',() => setForm(trip)),action('حذف',async () => {
  if (!window.confirm('این تجربه از دفتر سفر پاک شود؟')) return;
  try {
   await execute('readwrite',store => store.delete(trip.id));
   if (editing?.id === trip.id) closeForm();
   await render();
   status.textContent = 'تجربه پاک شد.';
  } catch {
   status.textContent = 'حذف تجربه ممکن نشد.';
  }
 }));
 body.append(meta,title,note,controls);
 card.append(body);
 cards.append(card);
}

async function render() {
 const trips = await execute('readonly',store => store.getAll());
 trips.sort((a,b) => b.created-a.created);
 for (const url of photoUrls) URL.revokeObjectURL(url);
 photoUrls = [];
 cards.replaceChildren();
 for (const trip of trips) appendTrip(trip);
}

async function preparePhoto(file) {
 if (!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type) || file.size > 15*1024*1024) {
  throw new Error('عکس JPG، PNG، WebP یا AVIF تا ۱۵ مگابایت انتخاب کن.');
 }
 let bitmap;
 try {
  bitmap = await createImageBitmap(file);
 } catch {
  throw new Error('این عکس باز نشد. یک فایل دیگر انتخاب کن.');
 }
 try {
  const ratio = Math.min(1,1440/Math.max(bitmap.width,bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1,Math.round(bitmap.width*ratio));
  canvas.height = Math.max(1,Math.round(bitmap.height*ratio));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  return await new Promise((resolve,reject) => canvas.toBlob(
   blob => blob ? resolve(blob) : reject(new Error('آماده‌سازی عکس ممکن نشد.')), 'image/webp',0.84));
 } finally {
  bitmap.close();
 }
}

add.addEventListener('click',() => setForm(null));
get('journal-cancel').addEventListener('click',() => closeForm());
form.addEventListener('submit',async event => {
 event.preventDefault();
 const title = get('trip-title').value.trim();
 const place = get('trip-place').value.trim();
 const note = get('trip-note').value.trim();
 if (!title || !place || !note) {
  status.textContent = 'عنوان، مقصد و یادداشت سفر را وارد کن.';
  return;
 }
 const file = get('trip-photo').files[0];
 const previous = editing;
 const trip = {
  id:previous?.id ?? crypto.randomUUID(),created:previous?.created ?? Date.now(),
  title,place,note,date:get('trip-date').value,
  photo:get('trip-remove').checked ? null : previous?.photo ?? null
 };
 const buttons = [add,save,get('journal-cancel')];
 buttons.forEach(button => {button.disabled = true;});
 status.textContent = '';
 try {
  if (file) trip.photo = await preparePhoto(file);
  await execute('readwrite',store => store.put(trip));
  closeForm(false);
  await render();
  status.textContent = 'تجربهٔ سفر ذخیره شد.';
 } catch (error) {
  status.textContent = error instanceof DOMException ? 'ذخیرهٔ تجربه در این مرورگر ممکن نشد.' : error.message;
 } finally {
  buttons.forEach(button => {button.disabled = false;});
  if (form.hidden) add.focus();
 }
});

render().catch(() => {
 add.disabled = true;
 status.textContent = 'دفتر سفر در این مرورگر در دسترس نیست.';
});
