const make=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
function field(form,title,name,type='text'){
 const l=make('label',title),i=make(type==='textarea'?'textarea':'input');i.name=name;if(type!=='textarea')i.type=type;l.append(i);form.append(l);return i;
}
async function api(body){const response=await fetch('/api/radio/manage',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});const data=await response.json();if(!response.ok)throw Error(data.error||'ذخیرهٔ رادیو ممکن نشد.');return data;}
export async function mountRadioAdmin(host){
 const status=make('p','در حال دریافت تنظیمات رادیو…');status.setAttribute('role','status');host.append(make('h2','مدیریت رادیو همراه'),status);
 let data=await api(),editingId=null;status.textContent='';
 const station=make('form');const title=field(station,'نام پخش زنده','title'),url=field(station,'لینک مستقیم HTTPS پخش زنده','streamURL','url'),enabled=field(station,'پخش زنده فعال باشد','enabled','checkbox');
 title.required=true;title.maxLength=100;url.maxLength=2048;url.dir='ltr';title.value=data.station.title;url.value=data.station.streamURL;enabled.checked=data.station.enabled;
 const save=make('button','ذخیرهٔ پخش زنده');save.type='submit';station.append(save);host.append(make('h3','پخش آنلاین'),make('p','لینک مستقیم صوت سازگار با مرورگر، مانند MP3 یا AAC را ثبت کن. لینک صفحهٔ سایت یا فهرست پخش جایگزین فایل صوتی نیست.'),station);
 station.addEventListener('submit',async e=>{e.preventDefault();save.disabled=true;try{await api({action:'station',title:title.value,streamURL:url.value,enabled:enabled.checked});status.textContent='تنظیمات پخش آنلاین ذخیره شد.';}catch(error){status.textContent=error.message;}finally{save.disabled=false;}});
 const form=make('form');const name=field(form,'عنوان برنامه','title'),description=field(form,'توضیح برنامه','description','textarea'),source=field(form,'لینک مستقیم HTTPS فایل صوتی','url','url');
 name.required=true;name.maxLength=150;source.required=true;source.maxLength=2048;source.dir='ltr';description.maxLength=600;
 const kind=make('select');kind.add(new Option('پادکست','podcast'));kind.add(new Option('موسیقی','music'));const kindLabel=make('label','نوع برنامه');kindLabel.append(kind);form.append(kindLabel);
 const published=field(form,'در آرشیو عمومی منتشر شود','published','checkbox');published.checked=true;
 const submit=make('button','افزودن به آرشیو'),cancel=make('button','انصراف از ویرایش');submit.type='submit';cancel.type='button';cancel.hidden=true;form.append(submit,cancel);
 host.append(make('h3','برنامه‌های آرشیوی'),make('p','برنامه‌هایی را ثبت کن که اجازهٔ انتشارشان را داری. برای برداشتن برنامه از آرشیو، ویرایشش کن و گزینهٔ انتشار را خاموش کن.'),form);
 const list=make('div');host.append(list);
 function reset(){editingId=null;form.reset();published.checked=true;submit.textContent='افزودن به آرشیو';cancel.hidden=true;}
 cancel.onclick=reset;
 function draw(){list.replaceChildren();if(!data.episodes.length)list.append(make('p','هنوز برنامه‌ای در آرشیو ثبت نشده است.'));for(const item of data.episodes){const row=make('article');row.append(make('h4',item.title),make('p',(item.published?'منتشرشده':'پیش‌نویس')+' · '+(item.kind==='music'?'موسیقی':'پادکست')));const edit=make('button','ویرایش برنامه');edit.type='button';edit.onclick=()=>{editingId=item.id;name.value=item.title;description.value=item.description;source.value=item.url;kind.value=item.kind;published.checked=!!item.published;submit.textContent='ذخیرهٔ برنامه';cancel.hidden=false;form.scrollIntoView({block:'center'});name.focus();};row.append(edit);list.append(row);}}
 form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;try{await api({action:'episode',...(editingId?{id:editingId}:{}),title:name.value,description:description.value,url:source.value,kind:kind.value,published:published.checked});data=await api();reset();draw();status.textContent='آرشیو رادیو به‌روز شد.';}catch(error){status.textContent=error.message;}finally{submit.disabled=false;}});
 draw();
}
