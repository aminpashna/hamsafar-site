const MB=1024*1024;
const inputTypes=new Set(['image/jpeg','image/png','image/webp']);
export function stayPhotoDimensions(width,height,longSide=1920){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||width*height>65e6)throw Error('ابعاد این عکس برای پردازش مناسب نیست.');
 const ratio=Math.min(1,longSide/Math.max(width,height));
 return [Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio))];
}
async function decodePhoto(file){
 if(typeof createImageBitmap==='function'){
  try{
   const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
   return {image:bitmap,width:bitmap.width,height:bitmap.height,dispose:()=>bitmap.close()};
  }catch{}
 }
 const url=URL.createObjectURL(file),img=new Image();
 try{
  await new Promise((ok,fail)=>{img.onload=ok;img.onerror=()=>fail(Error('این تصویر باز نمی‌شود.'));img.src=url;});
  return {image:img,width:img.naturalWidth,height:img.naturalHeight,dispose:()=>URL.revokeObjectURL(url)};
 }catch(e){URL.revokeObjectURL(url);throw e;}
}
export async function encodeStayPhoto(file,{decode=decodePhoto,createCanvas=()=>document.createElement('canvas')}={}){
 if(!file?.size||file.size>25*MB)throw Error('حجم فایل نباید از ۲۵ مگابایت بیشتر باشد.');
 if(!inputTypes.has(file.type)&&!(!file.type&&/\.(jpe?g|png|webp)$/i.test(file.name||'')))throw Error('فقط JPG، PNG یا WebP قابل بارگذاری است.');
 const source=await decode(file),canvas=createCanvas();
 try{
  const context=canvas.getContext('2d');
  if(!context)throw Error('پردازش تصویر در این مرورگر در دسترس نیست.');
  let latest;
  for(const [limit,quality] of [[1920,.86],[1920,.76],[1600,.74],[1280,.68]]){
   [canvas.width,canvas.height]=stayPhotoDimensions(source.width,source.height,limit);
   context.imageSmoothingQuality='high';
   context.drawImage(source.image,0,0,canvas.width,canvas.height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
   if(blob?.type!=='image/webp'||!blob.size)throw Error('مرورگر نتوانست WebP بسازد. با مرورگر به‌روز دوباره امتحان کن.');
   latest=blob;
   if(blob.size<=1.5*MB)return blob;
  }
  if(latest.size<=5*MB)return latest;
  throw Error('عکس حتی پس از کم‌حجم‌کردن از ۵ مگابایت بزرگ‌تر است.');
 }finally{source.dispose();canvas.width=0;canvas.height=0;}
}
