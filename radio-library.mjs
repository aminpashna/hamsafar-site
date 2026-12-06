import {validateRadioFile} from './radio-core.mjs';
let opening;
function database(){
 if(!opening)opening=new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(Error('ذخیرهٔ فایل در این مرورگر در دسترس نیست.'));return;}
  const request=indexedDB.open('hamsafar-radio-library',1);
  request.onupgradeneeded=()=>{for(const name of ['tracks','files','playlists','playback'])request.result.createObjectStore(name,{keyPath:'id'});};
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
  request.onerror=()=>{opening=null;reject(Error('بازکردن کتابخانهٔ این دستگاه ممکن نشد.'));};
  request.onblocked=()=>{opening=null;reject(Error('برای بازکردن کتابخانه، صفحه‌های قدیمی همسفر را ببند و دوباره تلاش کن.'));};
 });
 return opening;
}
async function transact(stores,write,action){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(stores,write?'readwrite':'readonly');let result;
  tx.oncomplete=()=>resolve(result);tx.onerror=tx.onabort=()=>reject(Error(tx.error?.name==='QuotaExceededError'?'فضای ذخیرهٔ این دستگاه کافی نیست؛ چند فایل را از فهرست رادیو حذف کن.':'ذخیره یا دریافت فایل ممکن نشد.'));
  try{action(tx,value=>{result=value;});}catch(error){tx.abort();reject(error);}
 });
}
const all=name=>transact([name],false,(tx,done)=>{tx.objectStore(name).getAll().onsuccess=e=>done(e.target.result);});
const get=(name,id)=>transact([name],false,(tx,done)=>{tx.objectStore(name).get(id).onsuccess=e=>done(e.target.result);});
const put=(name,value)=>transact([name],true,tx=>tx.objectStore(name).put(value));
export const radioLibrary={
 tracks:()=>all('tracks'),playlists:()=>all('playlists'),
 file:async id=>(await get('files',id))?.blob,
 playback:()=>get('playback','last'),savePlayback:value=>put('playback',{...value,id:'last'}),
 savePlaylist:value=>put('playlists',value),
 removePlaylist:id=>transact(['playlists'],true,tx=>tx.objectStore('playlists').delete(id)),
 updateTrack:value=>put('tracks',value),
 async add(file,kind){
  validateRadioFile(file);
  const fingerprint=[file.name,file.size,file.lastModified].join(':');
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(fingerprint))),x=>x.toString(16).padStart(2,'0')).join('');
  const existing=await get('tracks',id);if(existing)return {track:existing,added:false};
  const track={id,title:file.name.replace(/\.[^.]+$/,''),filename:file.name,kind:kind==='podcast'?'podcast':'music',size:file.size,created:Date.now()};
  await transact(['tracks','files'],true,tx=>{tx.objectStore('tracks').put(track);tx.objectStore('files').put({id,blob:file});});
  return {track,added:true};
 },
 async removeTrack(id){
  const lists=await all('playlists');
  await transact(['tracks','files','playlists'],true,tx=>{
   tx.objectStore('tracks').delete(id);tx.objectStore('files').delete(id);
   for(const list of lists)if(list.ids.includes(id))tx.objectStore('playlists').put({...list,ids:list.ids.filter(x=>x!==id)});
  });
 }
};
