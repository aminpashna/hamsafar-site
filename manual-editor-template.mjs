export const manualEditorMarkup=String.raw`
<section class="editor">
<h1 id="manual-editor-title">ساخت برنامه سفر درون‌شهری</h1>
<form id="trip-details">
<label>نام سفر<input name="title" maxlength="100" placeholder="مثلاً سفر به دبی"></label>
<div class="fields">
<label>مبدأ<input name="origin" required maxlength="60"></label>
<label>مقصد اصلی<input name="destination" required maxlength="60"></label>
<label>شروع<input name="start" type="date" required></label>
<label>پایان<input name="end" type="date" required></label>
</div>
<button type="submit">تنظیم روزهای سفر</button>
</form>
<div class="toolbar" id="actions" hidden>
<button type="button" id="preview">باز کردن برنامهٔ سفر</button>
<button type="button" id="share">اشتراک برنامهٔ زنده</button>
</div>
<p id="status" role="status"></p>
<nav id="days-nav" aria-label="روزهای سفر"></nav>
<section id="explore" class="budget" hidden>
<h2>کاوش</h2>
<div class="fields">
<label>روز سفر<select id="explore-day"></select></label>
<label>به چه چیزی علاقه داری؟<select id="explore-interest"><option>همهٔ پیشنهادها</option><option>دیدنی‌های تاریخی</option><option>طبیعت و فضای باز</option><option>غذا و بازار</option><option>گردش خانوادگی</option></select></label>
</div>
<button id="explore-search" type="button">پیدا کردن پیشنهادها</button>
<div id="explore-results" class="suggestions" aria-live="polite"></div>
</section>
<section id="reservations" class="budget" hidden>
<h2>رزروها و پیوست‌ها</h2>
<form id="reservation-form">
<div class="fields">
<label>نوع<select name="kind"><option>پرواز</option><option>اقامتگاه</option><option>اجاره خودرو</option><option>قطار</option><option>اتوبوس</option><option>کشتی</option><option>پیوست سفر</option><option>سایر</option></select></label>
<label>عنوان<input name="title" maxlength="100" required></label>
<label>تاریخ<input name="date" type="date"></label>
<label>کد پیگیری<input name="reference" maxlength="80"></label>
</div>
<label>فایل پیوست (حداکثر ۱۰ مگابایت)<input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp"></label>
<button type="submit">ثبت در سفر</button>
</form>
<p id="reservation-status" role="status"></p>
<ul id="reservation-list" class="reservation-list"></ul>
</section>
<div id="days"></div>
<section id="budget" class="budget" hidden aria-labelledby="budget-title">
<h2 id="budget-title">بودجهٔ سفر</h2>
<form id="budget-settings">
<div class="fields">
<label>سقف بودجه<input name="limit" inputmode="decimal" maxlength="18" placeholder="مثلاً ۵۰۰۰۰۰۰"></label>
<label>واحد پول<select name="currency"><option value="IRT">تومان</option><option value="USD">دلار آمریکا</option><option value="EUR">یورو</option><option value="AED">درهم امارات</option><option value="TRY">لیر ترکیه</option><option value="IDR">روپیه اندونزی</option></select></label>
</div>
<button type="submit">ذخیرهٔ بودجه</button>
</form>
<div id="budget-summary" class="budget-summary"></div>
<progress id="budget-progress" aria-label="سهم هزینه از سقف بودجه" hidden></progress>
<form id="expense-form">
<div class="fields">
<label>عنوان هزینه<input name="description" maxlength="100" required></label>
<label>مبلغ<input name="amount" inputmode="decimal" maxlength="18" required></label>
<label>دسته<select name="category"><option>رفت‌وآمد</option><option>اقامت</option><option>غذا</option><option>تفریح</option><option>خرید</option><option>سایر</option></select></label>
<label>تاریخ هزینه<input name="date" type="date"></label>
</div>
<button id="expense-submit" type="submit">افزودن هزینه</button>
<button id="expense-cancel" type="button" hidden>انصراف از ویرایش</button>
</form>
<p id="budget-status" role="status"></p>
<h3>هزینه‌ها</h3>
<ul id="expenses"></ul>
</section>
</section>
<section class="map-panel" aria-label="نقشهٔ برنامه">
<div class="map-heading"><button type="button" id="manual-close-map" class="manual-close-map">بازگشت به برنامه</button><strong>نقشهٔ سفر</strong><button id="fit" type="button">نمایش همهٔ مکان‌ها</button></div>
<div id="map"></div>
<p id="map-status" role="status">شهرهای شناخته‌شده روی نقشه نشان داده می‌شوند. برای نقطهٔ دقیق، روی «انتخاب روی نقشه» بزن.</p>
</section>
`;
