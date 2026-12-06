import {an,ab,cancellationText,faNumber} from '../../accommodation-ui.mjs';
import {accommodationAmenities} from '../../accommodation-model.mjs';
import {stayDetailIcon as icon,stayAmenityIcon} from '../../accommodation-detail-sections.mjs';

export function previewHeading(level,title,mark){
 const h=an(level,'','partner-preview-heading');h.tabIndex=-1;
 h.append(icon(mark),an('span',title));return h;
}
export function previewEditLink(id,owns,rooms=false){
 const query=new URLSearchParams({[owns?'edit':'adminEdit']:id,from:'partners',...(rooms?{rooms:'open'}:{})});
 const link=an('a','','partner-link');link.href='./register-accommodation.html?'+query;
 link.append(icon(rooms?'bed':'file'),an('span',rooms?'ویرایش اتاق‌ها و نرخ‌ها':'ویرایش اقامتگاه'));return link;
}
function jump(target){
 const heading=target.querySelector('.partner-preview-heading')||target;
 heading.focus({preventScroll:true});target.scrollIntoView({block:'start'});
}
export function previewNav(groups){
 const nav=an('nav','','partner-preview-nav');nav.setAttribute('aria-label','بخش‌های پیش‌نمایش اقامتگاه');
 for(const [text,mark,target] of groups){
  const button=ab('',()=>jump(target),'light');button.append(icon(mark),an('span',text));nav.append(button);
 }
 return nav;
}
export function previewSummary(context,active){
 const property=context.property,card=an('section','','room-sale-section partner-preview-overview'),cover=an('div','','partner-preview-cover');
 const kicker=an('span','نمای خصوصی میزبان','partner-preview-kicker');
 const title=previewHeading('h4',context.name,'home');
 const locality=[property?.city,property?.province].filter((value,i,all)=>value&&all.indexOf(value)===i).join('، ');
 cover.append(kicker,title);
 if(property)cover.append(an('p',[property.type,locality,property.hostName?'میزبان: '+property.hostName:null].filter(Boolean).join(' · ')));
 const chips=an('div','','partner-preview-chips'),published=context.listingStatus==='published';
 for(const [text,kind,tone] of [
  [published?'اقامتگاه منتشرشده':context.listingStatus==='draft'?'پیش‌نویس اقامتگاه':'نمای عمومی غیرفعال',published?'check':'file',published?'live':'neutral'],
  [active?'رزرو اتاق فعال':context.sale==='paused'?'فروش اتاق متوقف است':'رزرو اتاق هنوز وصل نیست',active?'calendar':'clock',active?'live':'neutral'],
 ]){
  const chip=an('span');chip.dataset.tone=tone;chip.append(icon(kind),an('span',text));chips.append(chip);
 }
 cover.append(chips);card.append(cover);return card;
}
function metric(label,value,kind){
 const entry=an('div','','stay-info-tile'),copy=an('div');copy.append(an('dt',label),an('dd',value));entry.append(icon(kind),copy);return entry;
}
export function previewFacts(property,{id,published,active}){
 const section=an('section','','room-sale-section partner-preview-facts');
 section.append(previewHeading('h4','دربارهٔ اقامتگاه','home'));
 if(!property){section.append(an('p','جزئیات عمومی هنوز آماده نیست.'));return section;}
 if(property.description)section.append(an('p',property.description,'room-sale-text partner-preview-description'));
 if(property.summary){
  const d=property.summary,tiles=an('dl','','stay-info-tiles');
  for(const [label,value,mark] of [['زیربنا',d.area?faNumber(d.area)+' متر مربع':null,'size'],['نوع فضا',d.privacy,'lock'],
    ['حداکثر ظرفیت',d.maxGuests?faNumber(d.maxGuests)+' نفر':null,'users'],['اتاق خواب',d.bedrooms!=null?faNumber(d.bedrooms)+' اتاق':null,'bed'],
    ['حمام',d.bathrooms!=null?faNumber(d.bathrooms)+' حمام':null,'bath']])
   if(value!=null)tiles.append(metric(label,value,mark));
  section.append(tiles);
  if(active)section.append(an('small','این مشخصات برای کل اقامتگاه است، نه ظرفیت هر اتاق.','stay-info-footnote'));
 }
 section.append(previewHeading('h5','امکانات عمومی','sparkle'));
 const facilities=an('div','','stay-feature-groups');
 for(const [name,values] of Object.entries(accommodationAmenities)){
  const filtered=values.filter(value=>property.amenities?.includes(value));
  if(!filtered.length)continue;
  const group=an('section','','stay-feature-group'),list=an('ul','','stay-feature-list');
  for(const value of filtered){const item=an('li');item.append(icon(stayAmenityIcon(value)),an('span',value));list.append(item);}
  group.append(an('h6',name),list);facilities.append(group);
 }
 if(!facilities.children.length)facilities.append(an('p','هنوز امکانات عمومی ثبت نشده است.'));
 section.append(facilities);
 const loc=an('div','','partner-preview-location'),locationCopy=an('div');
 locationCopy.append(an('strong','موقعیت در نمای مسافر'),an('p',property.hasLocation
  ?property.approximateAddress?'محدودهٔ تقریبی نشان داده می‌شود.':'موقعیت دقیق با اجازهٔ میزبان نشان داده می‌شود.'
  :'موقعیت هنوز ثبت نشده است.'));
 loc.append(icon('map'),locationCopy);
 if(published&&property.hasLocation){
  const map=an('a','دیدن نقشهٔ مسافر','partner-link');
  map.href='./accommodation.html?id='+encodeURIComponent(id)+'#stay-location-section';loc.append(map);
 }
 section.append(loc);
 const r=property.rules;
 if(r){
  section.append(previewHeading('h5','ساعت پذیرش و قوانین','clock'));
  const tiles=an('dl','','stay-info-tiles');
  const fmt=time=>time?time.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]):'ثبت نشده';
  tiles.append(metric('ورود',fmt(r.checkIn)+(r.checkInUntil?' تا '+fmt(r.checkInUntil):''),'clock'),
   metric('خروج',fmt(r.checkOut),'clock'),metric('مدت اقامت',faNumber(r.minNights)+' تا '+faNumber(r.maxNights)+' شب','calendar'));
  const details=an('details','','stay-policy-more'),summary=an('summary');
  summary.append(icon('file'),an('span','دیدن قوانین و مدارک پذیرش'));
  const rules=an('div','','partner-preview-rules');
  for(const text of [
   r.documents?'مدارک پذیرش: '+r.documents:'',
   'تأیید رزرو: '+(r.bookingMode==='instant'?'خودکار':'با تأیید میزبان'),
   'حیوان خانگی: '+r.pets+' · دخانیات: '+r.smoking+' · جشن و مهمانی: '+r.parties,
   r.childPolicy?'شرایط کودکان: '+r.childPolicy:'',
   cancellationText(r)+' شرایط اختصاصی هر طرح اتاق می‌تواند متفاوت باشد.',r.extraRules
  ])if(text)rules.append(an('p',text,'room-sale-text'));
  details.append(summary,rules);section.append(tiles,details);
 }
 return section;
}
