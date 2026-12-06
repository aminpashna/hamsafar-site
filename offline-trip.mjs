import {androidDevice} from './android-runtime.mjs';
export function escapeHTML(value) {
 return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
export function offlineHTML({title,summary='',sections=[],savedAt=Date.now()}) {
 const saved=new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',dateStyle:'long',timeStyle:'short'}).format(savedAt);
 const body=sections.map(section=>'<section><h2>'+escapeHTML(section.title)+'</h2><pre>'+escapeHTML(section.text)+'</pre></section>').join('');
 return '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+escapeHTML(title)+'</title><style>body{font-family:Tahoma,Arial,sans-serif;line-height:1.9;margin:0;background:#f2f7f2;color:#17382c}main{max-width:850px;margin:auto;padding:24px}header,section{background:white;border:1px solid #ccdcd0;border-radius:16px;padding:20px;margin-bottom:16px}h1{font-size:1.7rem;margin-top:0}h2{font-size:1.15rem}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}.hint{font-size:.85rem;color:#526c5b}@media print{body{background:white}main{padding:0}section{break-inside:avoid}}</style></head><body><main><header><p>همسفر · بستهٔ آفلاین سفر</p><h1>'+escapeHTML(title)+'</h1><p>'+escapeHTML(summary)+'</p><p class="hint">ذخیره‌شده در '+escapeHTML(saved)+'</p><p class="hint">این فایل بدون اینترنت باز می‌شود. تغییرات بعدی برنامه در این نسخه نیست؛ قبل حرکت دوباره ذخیره کن. نقشه و خدمات آنلاین به اینترنت نیاز دارند.</p></header>'+body+'<footer class="hint">این نسخه شامل اطلاعات سفرت است؛ هنگام اشتراک‌گذاری، کدهای رزرو و یادداشت‌های خصوصی را در نظر بگیر.</footer></main></body></html>';
}
export function downloadOffline(html) {
 if(typeof androidDevice()?.saveOffline==='function') {androidDevice().saveOffline(html);return;}
 const url=URL.createObjectURL(new Blob(['\ufeff',html],{type:'text/html;charset=utf-8'}));
 const anchor=document.createElement('a');anchor.href=url;anchor.download='hamsafar-offline-trip.html';anchor.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
