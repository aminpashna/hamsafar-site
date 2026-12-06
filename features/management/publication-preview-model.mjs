import { restaurantServices, restaurantClock } from '../../restaurant-model.mjs';

const fa = new Intl.NumberFormat('fa-IR');
export const n = (value) => Number.isFinite(value) ? fa.format(value) : 'ثبت نشده';
export const money = (value) => Number.isFinite(value) ? fa.format(value) + ' تومان' : 'ثبت نشده';
const unit = (value, label) => Number.isFinite(value) ? n(value) + ' ' + label : '';
const days = ['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
const orderedWeek = [6,0,1,2,3,4,5];
const slots = (v) => restaurantServices[v] || v;
const mode = (v) => v === 'instant' ? 'تأیید خودکار' : v === 'request' ? 'با تأیید مجموعه' : '';
const dateFormat = new Intl.DateTimeFormat('fa-IR', { timeZone:'Asia/Tehran', dateStyle:'medium' });
export function dayLabel(value) {
  const dt = new Date(value + 'T12:00:00+03:30');
  return Number.isFinite(dt.getTime()) ? dateFormat.format(dt) : 'تاریخ نامشخص';
}
const clock = (v) => Number.isFinite(v) ? restaurantClock(v) + (v >= 1440 ? ' (روز بعد)' : '') : '';
const validCoords = (l) => Number.isFinite(l.latitude) && Math.abs(l.latitude) <= 90
  && Number.isFinite(l.longitude) && Math.abs(l.longitude) <= 180;
const place = (r) => [r.province, r.city].filter(Boolean).join('، ');

export function publicationPreview(type, r, calendar = []) {
  const stay = type === 'accommodation';
  const d = r.details || {}, l = r.location || {}, p = (stay ? r.pricing : r.policies) || {};
  const rules = r.rules || {};
  const availableMenu = (r.menu || []).filter(i => i.available && (r.categories || []).some(c => c.id === i.categoryId && c.active));
  const spaces = r.spaces || [], activeTables = (r.tables || []).filter(t => t.active && spaces.some(s => s.id === t.space_id && s.active));
  const model = {
    title: stay ? r.title : r.name,
    subtitle: [stay ? r.type : r.cuisine, !stay && r.branch, place(r)].filter(Boolean).join(' · '),
    description: d.description,
    amenities: d.amenities || [],
    photos: (r.photos || []).filter(photo => /^\/api\/(accommodation|restaurant)-media\/[a-f0-9-]{36}$/.test(photo.url || '')),
    highlights: stay ? [
      ['نرخ پایه هر شب', money(p.basePrice)], ['ظرفیت حداکثر', unit(d.maxGuests,'نفر')],
      ['زیربنا', unit(d.area,'مترمربع')], ['نوع فضا', d.privacy],
    ] : [
      ['غذای قابل سفارش', n(availableMenu.length)], ['میز فعال', n(activeTables.length)],
      ['مدت هر رزرو', unit(p.durationMinutes,'دقیقه')], ['روش رزرو', mode(p.bookingMode)],
    ],
    location: [
      ['استان و شهر', place(r)], ['نشانی ثبت‌شده',l.address], ['راهنمای دسترسی',l.directions],
      ['مختصات ثبت‌شده',validCoords(l) ? l.latitude.toFixed(5)+' ، '+l.longitude.toFixed(5) : 'ثبت نشده'],
      ...(stay ? [['نمایش موقعیت برای مسافر',l.publicExact ? 'نقطهٔ دقیق روی نقشه' : 'نقطهٔ تقریبی روی نقشه']] :
        [['تلفن عمومی',l.publicPhone],['پارکینگ',l.parking]]),
    ],
    amenitiesDetails: stay ? [
      ['اطراف اقامتگاه',d.surroundings],['دسترسی',d.access],['امکانات نزدیک',d.nearby],
      ['نکات ایمنی',d.safetyNotes],['استخر',d.poolDetails],
    ] : [
      ['غذاهای شاخص',d.specialties],['دسترس‌پذیری',d.accessibility],['موسیقی و برنامه',d.musicDetails],
      ['پذیرش گروه',d.groupPolicy],['شرایط کودکان',d.childPolicy],['وب‌سایت',d.website],['اینستاگرام',d.instagram],
    ],
  };
  if (stay) return {...model,
    structure: [
      ['ظرفیت پایه',unit(d.baseGuests,'نفر')],['تعداد اتاق',n(d.bedrooms)],['مساحت زمین',unit(d.landArea,'مترمربع')],
      ['تخت یک‌نفره',n(d.singleBeds)],['تخت دونفره',n(d.doubleBeds)],['جای خواب زمینی',n(d.floorBeds)],
      ['حمام',n(d.bathrooms)],['سرویس ایرانی',n(d.iranianToilets)],['سرویس فرنگی',n(d.westernToilets)],
      ['طبقه',n(d.floor)],['تعداد پله',n(d.stairs)],
    ],
    pricing: [
      ['نرخ پایه هر شب', money(p.basePrice)],['نرخ آخر هفته',money(p.weekendPrice)],['نفر اضافه',money(p.extraGuestPrice)],
      ['نظافت',money(p.cleaningFee)],['ودیعه',money(p.deposit)],['تخفیف هفتگی',unit(p.weeklyDiscount,'درصد')],['تخفیف ماهانه',unit(p.monthlyDiscount,'درصد')],
    ],
    rules: [
      ['ورود',rules.checkIn && rules.checkInUntil ? rules.checkIn+' تا '+rules.checkInUntil : rules.checkIn],
      ['خروج',rules.checkOut],['روش رزرو',mode(rules.bookingMode)],
      ['روزهای پذیرش',orderedWeek.filter(day => rules.weekdays?.includes(day)).map(day => days[day]).join('، ')],
      ['حداقل اقامت',unit(rules.minNights,'شب')],['حداکثر اقامت',unit(rules.maxNights,'شب')],
      ['مهلت رزرو پیش از ورود',unit(rules.noticeHours,'ساعت')],['افق رزرو',unit(rules.horizonDays,'روز')],
      ['مدارک ورود',rules.documents],['کودک بدون هزینه تا سن',unit(rules.freeChildAge,'سال')],['قانون کودکان',rules.childPolicy],
      ['حیوان خانگی',rules.pets],['سیگار',rules.smoking],['مهمانی',rules.parties],
      ['گروه‌های مجردی',rules.singleGroups],['مهمان خارجی',rules.foreignGuests],['سایر قوانین',rules.extraRules],
      ['مهلت لغو',unit(rules.cancellationDays,'روز پیش از ورود')],['بازپرداخت در مهلت',unit(rules.refundPercent,'درصد')],
      ['بازپرداخت دیرهنگام',unit(rules.lateRefundPercent,'درصد')],['توضیحات لغو',rules.cancellationNote],
    ],
    calendar: calendar.map(row => [dayLabel(row.date),row.state === 'blocked' ? 'بسته' : 'باز',row.price == null ? 'نرخ پایه' : money(row.price),row.min_nights == null ? 'طبق قوانین' : unit(row.min_nights,'شب')]),
  };
  return {...model,
    menu: (r.categories || []).map(category => ({...category,items:(r.menu || []).filter(item => item.categoryId === category.id)})),
    tableGroups: spaces.map(space => ({...space,tables:(r.tables || []).filter(t => t.space_id === space.id)})),
    hours: [...(r.hours || [])].sort((a,b) => orderedWeek.indexOf(a.weekday)-orderedWeek.indexOf(b.weekday) || a.start_minute-b.start_minute)
      .map(h => [days[h.weekday],slots(h.service),clock(h.start_minute),clock(h.end_minute),clock(h.last_order_minute)]),
    exceptions: [...(r.exceptions || [])].sort((a,b) => a.date.localeCompare(b.date))
      .map(e => [dayLabel(e.date),slots(e.service),e.closed ? 'تعطیل' : 'باز',e.note || '—']),
    rules: [
      ['روش رزرو',mode(p.bookingMode)],['مدت میز',unit(p.durationMinutes,'دقیقه')],['فاصلهٔ رزروها',unit(p.bufferMinutes,'دقیقه')],
      ['مهلت رزرو',unit(p.minNoticeMinutes,'دقیقه پیش از ورود')],['مهلت پیش‌سفارش',unit(p.preorderMinutes,'دقیقه پیش از ورود')],
      ['افق رزرو',unit(p.horizonDays,'روز')],['مهلت پاسخ',unit(p.responseMinutes,'دقیقه')],['ظرفیت آشپزخانه',n(p.kitchenCapacity)],
      ['بیعانه',money(p.depositAmount)],['مبنای بیعانه',p.depositBasis === 'person' ? 'به‌ازای نفر' : p.depositBasis === 'booking' ? 'برای هر رزرو' : ''],
      ['حداقل سفارش',money(p.minSpend)],['ورودی',money(p.coverCharge)],['مالیات',unit(p.taxPercent,'درصد')],['حق سرویس',unit(p.servicePercent,'درصد')],
      ['مهلت لغو',unit(p.cancellationHours,'ساعت')],['بازپرداخت در مهلت',unit(p.refundPercent,'درصد')],
      ['بازپرداخت دیرهنگام',unit(p.lateRefundPercent,'درصد')],['توضیحات لغو',p.cancellationNote],
      ['سیاست تأخیر',p.lateArrivalPolicy],['سایر قوانین',p.extraRules],
    ],
  };
}

export function previewDish(item) {
  const d = item.details || {};
  return [
    ['نوع',d.kind === 'package' ? 'پکیج' : 'غذا'],['سهمیهٔ هر وعده',n(item.serviceLimit)],
    ['مناسب برای',unit(d.serves,'نفر')],['اندازهٔ پرس',d.portion],['آماده‌سازی',unit(d.prepMinutes,'دقیقه')],
    ['وعده‌ها',(d.services || []).map(slots).join('، ')],['آلرژن‌ها',d.allergens],
    ['رژیم‌ها',(d.diets || []).join('، ')],
  ];
}
