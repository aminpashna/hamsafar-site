export function locationProblem(state,errorCode){
 if(state?.permitted===false)return {message:'اجازهٔ موقعیت همسفر فعال نیست. در تنظیمات برنامه، دسترسی هنگام استفاده و موقعیت دقیق را فعال کن.',action:'permission'};
 if(state?.enabled===false)return {message:'اجازهٔ همسفر ثبت شده، اما لوکیشن خود گوشی خاموش است. «روشن‌کردن لوکیشن» را بزن و بعد به همسفر برگرد.',action:'enable'};
 if(state?.precise===false)return {message:'فقط موقعیت تقریبی مجاز است. برای نمایش مسیر زنده، موقعیت دقیق را در تنظیمات همسفر فعال کن.',action:'precision'};
 return {message:errorCode===1?'دسترسی موقعیت را در تنظیمات مرورگر یا برنامه فعال کن و دوباره GPS را بزن.':state?.enabled===true?'لوکیشن روشن است، اما مختصات دقیق هنوز دریافت نشده. نزدیک پنجره یا در فضای باز دوباره تلاش کن.':'موقعیت هنوز دریافت نشده؛ روشن‌بودن لوکیشن گوشی و اجازهٔ دسترسی را بررسی کن.',action:'retry'};
}
