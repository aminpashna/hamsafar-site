export const transportNames = {road:'جاده‌ای',plane:'هواپیما',train:'قطار',bus:'اتوبوس',ferry:'کشتی'};

export function transportFor({transport='road',transportOut='road',transportBack='train',tripType,origin,destination,transportVia=''}) {
 if (transport !== 'mixed') return {out:transport,back:transport,via:''};
 if (transportOut === transportBack) throw new Error('برای سفر ترکیبی دو وسیلهٔ متفاوت انتخاب کن.');
 const via = transportVia.trim();
 if (tripType === 'oneway' && (!via || [origin,destination].includes(via))) {
  throw new Error('برای سفر ترکیبی یک‌طرفه، شهر تغییر وسیله را متفاوت از مبدأ و مقصد وارد کن.');
 }
 return {out:transportOut,back:transportBack,via:tripType === 'oneway' ? via : ''};
}

export function legLink(entry) {
 const [from,to] = entry.leg;
 const mode = entry.transport ?? 'road';
 if (mode === 'road'||mode==='walking') return {label:'مسیر و زمان در نقشه',url:'https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',origin:entry.fromPoint?.join(',')||from,destination:entry.toPoint?.join(',')||entry.point?.join(',')||to,...(entry.fromGooglePlaceId?{origin_place_id:entry.fromGooglePlaceId}:{}),...(entry.googlePlaceId?{destination_place_id:entry.googlePlaceId}:{}),travelmode:mode==='walking'?'walking':'driving'})};
 const query = 'بلیط '+(transportNames[mode]??mode)+' از '+from+' به '+to;
 return {label:'جست‌وجوی '+query,url:'https://www.google.com/search?'+new URLSearchParams({q:query})};
}
