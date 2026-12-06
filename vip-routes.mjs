const routes=[
 {place:'کاشان',title:'از خانه‌های تاریخی تا باغ فین',photo:'detail-kashan',type:'heritage',days:[
  'محلهٔ سلطان امیراحمد، خانه‌های تاریخی و بازار کاشان',
  'باغ فین و گشت نیم‌روزه در نیاسر'
 ]},
 {place:'گیلان',title:'از بازار رشت تا شالیزارهای فومن',photo:'group-rasht',type:'nature',days:[
  'بازار رشت، میدان شهرداری و آشنایی با خوراک محلی',
  'پیاده‌روی در ماسوله و توقف در فومن',
  'تالاب انزلی و گشت کنار ساحل'
 ]},
 {place:'شیراز',title:'باغ‌های شیراز و شکوه تخت جمشید',photo:'group-shiraz',type:'heritage',days:[
  'باغ ارم، حافظیه و گشت عصرگاهی در شهر',
  'مسجد نصیرالملک، بازار و مجموعهٔ وکیل',
  'تخت جمشید و نقش رستم'
 ]},
 {place:'استانبول',title:'محله‌گردی از سلطان‌احمد تا بسفر',photo:'group-istanbul',type:'city',days:[
  'میدان سلطان‌احمد و گشت در بافت تاریخی',
  'بازار بزرگ، محلهٔ امینونو و ساحل بسفر',
  'گالاتا و کاراکوی',
  'گشت در کادیکوی و محلهٔ مودا'
 ]},
 {place:'یزد',title:'کوچه‌های خشتی و شب کویر',photo:'group-yazd',type:'heritage',days:[
  'بافت تاریخی فهادان و میدان امیرچخماق',
  'باغ دولت‌آباد و برنامهٔ عصر کویر در صورت مساعد بودن شرایط',
  'بازار یزد و کارگاه‌های صنایع‌دستی'
 ]},
 {place:'مازندران',title:'جنگل و ساحل در مسیر چالوس',photo:'group-chalus',type:'nature',days:[
  'توقف‌های مسیر کوهستانی و گشت ساحلی چالوس',
  'پیاده‌روی سبک در جنگل و ناهار محلی'
 ]},
 {place:'اصفهان',title:'نقش‌جهان، جلفا و پل‌های تاریخی',photo:'group-isfahan',type:'heritage',days:[
  'میدان نقش‌جهان، کاخ عالی‌قاپو و بازار قیصریه',
  'جلفا، کلیسای وانک و گشت کنار زاینده‌رود'
 ]},
 {place:'کیش',title:'از شهر حریره تا غروب خلیج فارس',photo:'group-kish',type:'city',days:[
  'شهر تاریخی حریره و گشت ساحلی',
  'دوچرخه‌سواری ساحلی و تماشای غروب در ساحل کشتی یونانی',
  'گردش آزاد در اسکله و بازارهای جزیره'
 ]}
];
const labels={heritage:'تاریخ و فرهنگ',nature:'طبیعت‌گردی',city:'شهر و ساحل'};
const number=new Intl.NumberFormat('fa-IR');
const gallery=document.getElementById('vip-gallery');
const dialog=document.getElementById('vip-detail');
const filters=[...document.querySelectorAll('[data-vip-filter]')];
let activeCard;
function node(tag,text='',className=''){
 return Object.assign(document.createElement(tag),{textContent:text,className});
}
function show(route,card){
 activeCard=card;
 const title=node('h2',route.title);title.id='vip-detail-title';
 const days=node('ol');
 route.days.forEach(day=>days.append(node('li',day)));
 const info=node('div','','vip-detail-body');
 info.append(node('p',route.place+' · '+number.format(route.days.length)+' روز','vip-place'),title,node('h3','برنامهٔ پیشنهادی'),days,
  node('h3','راهنما و پشتیبانی مجموعه'),
  node('p','انتخاب راهنمای متخصص مسیر، هماهنگی توقف‌ها و همراهی در طول سفر پیش‌بینی شده است.'),
  node('p','زمان حرکت، راهنمای اختصاص‌یافته و هزینه هنوز اعلام نشده‌اند.','vip-availability'));
 document.getElementById('vip-detail-content').replaceChildren(info);
 dialog.showModal();
}
function render(filter){
 const visible=routes.filter(route=>filter==='all'||route.type===filter);
 gallery.replaceChildren(...visible.map(route=>{
  const article=node('article','','vip-route');
  article.dataset.kind=route.type;
  const button=node('button','','vip-route-button');
  button.type='button';
  button.setAttribute('aria-haspopup','dialog');
  const photo=node('span','','vip-route-photo');
  const image=node('img');
  image.src='./photos/'+route.photo+'.webp';image.alt='';image.loading='lazy';image.decoding='async';
  photo.append(image);
  const body=node('span','','vip-route-body');
  body.append(node('span',route.place+' · '+labels[route.type],'vip-place'),
   node('strong',route.title,'vip-route-title'),
   node('span',number.format(route.days.length)+' روز · دیدن برنامه','vip-route-action'));
  button.append(photo,body);
  button.addEventListener('click',()=>show(route,button));
  article.append(button);
  return article;
 }));
}
dialog.addEventListener('close',()=>activeCard?.focus());
filters.forEach(button=>button.addEventListener('click',()=>{
 filters.forEach(filter=>filter.setAttribute('aria-pressed',String(filter===button)));
 render(button.dataset.vipFilter);
}));
render('all');
