import {tripRequest} from './trip-request.mjs';
// An explicit, local demonstration. It never requests AI generation or a real booking.
export function venueDemoSnapshot(now=Date.now()){
 const start=new Date(now+7*86400000).toISOString().slice(0,10),end=new Date(now+8*86400000).toISOString().slice(0,10);
 const input={origin:'تهران',destination:'کاشان',start,end,travelers:'2',party:'بزرگسال',vehicle:'خودرو شخصی',transport:'road',tripType:'round',departure:'08:00',hours:'5',budget:'18',pace:'light',food:'غذای محلی',lodging:'بوم‌گردی',hamsafarSelect:'yes',stopMode:'auto',returnMode:'same',readyServices:'',notes:'نمونهٔ انتخاب و رزرو از مکان‌های داخلی همسفر'};
 const entry=(kind,title,minute,length,extra={})=>({kind,title,minute,length,...extra});
 return {id:crypto.randomUUID(),title:'نمونهٔ سفر تهران تا کاشان',input,request:tripRequest(input),data:{...input,travelers:2,hours:5},road:true,budget:18,transport:{out:'road',back:'road'},plan:[{date:start,from:'تهران',city:'کاشان',night:true},{date:end,from:'کاشان',city:'تهران',night:false}],sharedEntries:[
  [entry('drive','حرکت از تهران به کاشان',480,180,{leg:['تهران','کاشان'],transport:'road'}),entry('visit','گردش در بافت تاریخی کاشان',690,60,{map:'بافت تاریخی کاشان'}),entry('meal','ناهار',780,60,{placeCity:'کاشان'}),entry('stay','اقامت شب',900,null,{placeCity:'کاشان'})],
  [entry('meal','صبحانه',480,45,{placeCity:'کاشان'}),entry('drive','حرکت از کاشان به تهران',600,180,{leg:['کاشان','تهران'],transport:'road'}),entry('meal','ناهار',810,60,{placeCity:'تهران'})]
 ]};
}
