import {renderRoomReviewQueue} from '../accommodation-rooms/room-workspace.mjs';
import { element as el, api, field, notice, link, scopeLabels } from '../../shared/account-ui.mjs';
import { publicationPreview, previewDish, n, money } from './publication-preview-model.mjs';

const types = [['', 'همه'], ['accommodation', 'اقامتگاه‌ها'], ['restaurant', 'رستوران‌ها']];
function action(label, run, variant = '') {
  const b = el('button', label, 'pub-button ' + variant);
  b.type = 'button';
  b.onclick = run;
  return b;
}
function stage(title) {
  const section = el('section', '', 'pub-section');
  const h = el('h4', title);
  h.tabIndex = -1;
  section.append(h);
  return section;
}
function facts(rows) {
  const dl = el('dl', '', 'pub-facts');
  for (const [label, value] of rows) {
    if (value == null || value === '') continue;
    const field = el('div');
    field.append(el('dt', label), el('dd', value));
    dl.append(field);
  }
  return dl.children.length ? dl : el('p', 'اطلاعاتی ثبت نشده است.', 'pub-muted');
}
function table(headers, rows, empty) {
  if (!rows.length) return el('p', empty, 'pub-muted');
  const shell = el('div', '', 'pub-table-wrap');
  const table = el('table');
  const caption = el('caption', headers.join('، '), 'pub-visually-hidden');
  const top = el('tr');
  for (const label of headers) {
    const th = el('th', label);
    th.scope = 'col';
    top.append(th);
  }
  const head = el('thead');
  head.append(top);
  const body = el('tbody');
  for (const row of rows) {
    const tr = el('tr');
    row.forEach((value,i) => {
      const td = el('td', value || '—');
      td.dataset.label = headers[i];
      tr.append(td);
    });
    body.append(tr);
  }
  table.append(caption,head,body);
  shell.append(table);
  return shell;
}
function photoGallery(model) {
  const section = stage('تصاویر و فایل‌ها');
  const photos = model.photos.filter(p => p.mime !== 'application/pdf');
  const pdfs = model.photos.filter(p => p.mime === 'application/pdf');
  if (!photos.length && !pdfs.length) section.append(el('p', 'تصویری ثبت نشده است.', 'pub-muted'));
  if (photos.length) {
    const mosaic = el('div', '', 'pub-mosaic');
    mosaic.dataset.count = Math.min(5,photos.length);
    const dialog = el('dialog', '', 'pub-lightbox');
    dialog.setAttribute('aria-label','نمایش کامل تصاویر مجموعه');
    const close = action('بستن', () => dialog.close());
    const frame = el('figure');
    const image = el('img');
    const caption = el('figcaption');
    frame.append(image,caption);
    const controls = el('div', '', 'pub-photo-controls');
    const count = el('span');
    count.setAttribute('aria-live','polite');
    let index = 0, trigger;
    function draw(delta) {
      index = (delta + photos.length) % photos.length;
      const photo = photos[index];
      image.hidden = false;
      image.src = photo.url;
      image.alt = photo.caption || 'تصویر مجموعه';
      caption.textContent = photo.caption || '';
      count.textContent = n(index+1) + ' از ' + n(photos.length);
    }
    image.onerror = () => { image.hidden = true; caption.textContent = 'این تصویر بارگذاری نشد.'; };
    const previous = action('قبلی', () => draw(index-1)), next = action('بعدی', () => draw(index+1));
    previous.hidden = next.hidden = photos.length < 2;
    controls.append(previous,count,next);
    dialog.append(el('div', '', 'pub-photo-close'),frame,controls);
    dialog.firstChild.append(close);
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        draw(index + (event.key === 'ArrowLeft' ? 1 : -1));
      }
    });
    dialog.addEventListener('close', () => trigger?.focus());
    function view(i,event) { trigger = event.currentTarget; draw(i); dialog.showModal(); close.focus(); }
    photos.slice(0,5).forEach((photo,i) => {
      const tile = action('',event => view(i,event),'pub-photo');
      tile.setAttribute('aria-label','بزرگ‌نمایی تصویر ' + n(i+1) + (photo.caption ? ': '+photo.caption : ''));
      const img = el('img');
      img.alt = photo.caption || '';
      img.loading = 'lazy';
      img.src = photo.url;
      img.onerror = () => { img.remove(); tile.textContent = 'تصویر در دسترس نیست'; };
      tile.append(img);
      mosaic.append(tile);
    });
    section.append(mosaic,action('دیدن همهٔ ' + n(photos.length) + ' تصویر',event => view(0,event)),dialog);
  }
  for (const [i,pdf] of pdfs.entries()) {
    const file = link(pdf.caption || 'باز کردن فایل منو ' + n(i+1),pdf.url,'pub-file');
    file.target = '_blank';
    file.rel = 'noopener noreferrer';
    section.append(file);
  }
  return section;
}
function menuPreview(model) {
  const section = stage('منو و قیمت‌ها');
  if (!model.menu.length) section.append(el('p','منویی ثبت نشده است.','pub-muted'));
  model.menu.forEach((category,index) => {
    const group = el('details','','pub-disclosure');
    group.open = index === 0;
    group.append(el('summary',category.name + ' · ' + n(category.items.length) + ' مورد' + (category.active ? '' : ' · غیرفعال')));
    if (!category.items.length) group.append(el('p','در این دسته غذایی ثبت نشده است.','pub-muted'));
    const grid = el('div','','pub-menu-grid');
    for (const item of category.items) {
      const dish = el('article','','pub-dish');
      dish.append(el('h5',item.name),el('strong',money(item.price)),el('p',item.available && category.active ? 'قابل سفارش' : 'غیرقابل سفارش','pub-muted'));
      if (item.details?.description) dish.append(el('p',item.details.description,'pub-prose'));
      dish.append(facts(previewDish(item)));
      if (item.details?.options?.length) {
        const options = el('ul');
        for (const option of item.details.options) options.append(el('li',option.name + ' · ' + money(option.price) + (option.available === false ? ' · ناموجود' : '')));
        dish.append(el('h6','افزودنی‌ها'),options);
      }
      grid.append(dish);
    }
    group.append(grid);
    section.append(group);
  });
  return section;
}
function spacesPreview(model) {
  const section = stage('فضاها و میزها');
  if (!model.tableGroups.length) section.append(el('p','فضایی ثبت نشده است.','pub-muted'));
  for (const space of model.tableGroups) {
    const item = el('details','','pub-disclosure');
    item.append(el('summary',space.name + (space.kind ? ' · '+space.kind : '')+' · '+n(space.tables.length)+' میز'+(space.active ? '' : ' · غیرفعال')));
    if (space.description) item.append(el('p',space.description,'pub-prose'));
    item.append(table(['میز','حداقل نفر','حداکثر نفر','گروه ترکیب','وضعیت'],space.tables.map(t =>
      [t.name,n(t.min_guests),n(t.max_guests),t.combine_group,t.active && space.active ? 'فعال' : 'غیرفعال']),
      'میزی برای این فضا ثبت نشده است.'));
    section.append(item);
  }
  return section;
}
function reviewPane(item,data,{isOwner,onClose,onDone,onRefresh}) {
  const model = publicationPreview(item.type,data.resource,data.calendar);
  const pane = el('article','','pub-preview');
  const banner = el('header','','pub-preview-head');
  const title = el('h3',model.title || item.name || 'مجموعهٔ بدون نام');
  title.tabIndex = -1;
  const tags = el('div','','pub-tags');
  tags.append(el('span','پیش‌نمایش داخلی','pub-chip'),el('span','در انتظار انتشار','pub-chip pub-pending'));
  const close = action('بستن پیش‌نمایش',onClose);
  banner.append(tags,close,title,el('p',model.subtitle));
  pane.append(banner);
  const shortcuts = el('nav','','pub-shortcuts');
  shortcuts.setAttribute('aria-label','بخش‌های پیش‌نمایش');
  pane.append(shortcuts);
  const body = el('div','','pub-preview-body');
  pane.append(body);
  function add(section,short) {
    const h = section.querySelector('h4');
    const button = action(short || h.textContent,() => h.focus());
    shortcuts.append(button);
    body.append(section);
  }
  const overview = stage('خلاصهٔ مجموعه');
  if (model.description) overview.append(el('p',model.description,'pub-prose'));
  overview.append(facts(model.highlights));
  add(overview,'خلاصه');
  add(photoGallery(model),'تصاویر');
  const location = stage('موقعیت و نشانی');
  location.append(facts(model.location));
  add(location,'موقعیت');
  const amenities = stage('امکانات و مشخصات');
  const chips = el('ul','','pub-amenities');
  for (const amenity of model.amenities) chips.append(el('li',amenity,'pub-chip'));
  amenities.append(chips.children.length ? chips : el('p','امکاناتی انتخاب نشده است.','pub-muted'),facts(model.amenitiesDetails));
  if (model.structure) amenities.append(facts(model.structure));
  add(amenities,'امکانات');
  if (item.type === 'accommodation') {
    const pricing = stage('نرخ‌ها و تقویم');
    pricing.append(facts(model.pricing),el('h5','تغییرات ثبت‌شدهٔ آینده'),
      el('p','حداکثر ۳۰ تاریخ بعدی؛ این بخش شامل رزروهای مسافران نیست.','pub-muted'),
      table(['تاریخ','پذیرش','نرخ شب','حداقل اقامت'],model.calendar,'تغییر اختصاصی آینده ثبت نشده است.'));
    add(pricing,'نرخ و تقویم');
  } else {
    add(menuPreview(model),'منو');
    add(spacesPreview(model),'فضا و میز');
    const hours = stage('ساعت‌ها و استثناهای کاری');
    hours.append(table(['روز','وعده','شروع','پایان','آخرین سفارش'],model.hours,'ساعت پذیرشی ثبت نشده است.'));
    if (model.exceptions.length) hours.append(el('h5','تغییرات روزهای مشخص'),
      table(['تاریخ','وعده','وضعیت','توضیحات'],model.exceptions,'استثنایی ثبت نشده است.'));
    add(hours,'ساعت کاری');
  }
  const rules = stage('شرایط رزرو و لغو');
  rules.append(facts(model.rules));
  add(rules,'قوانین');

  const decision = stage('تصمیم انتشار');
  decision.classList.add('pub-decision');
  const own = !!item.isMine;
  if (data.resource.reviewState !== 'pending') {
    decision.append(notice('این مجموعه دیگر در صف بررسی نیست.'),action('تازه‌کردن صف',onRefresh));
  } else if (own && !isOwner) {
    decision.append(notice('این مجموعه به حساب خودت تعلق دارد و تصمیم انتشار باید توسط بازبین دیگری ثبت شود.'));
  } else {
    const form = el('form');
    const choices = [['','یک تصمیم انتخاب کن'],['approved','تأیید و انتشار'],...(own ? [] : [['rejected','رد انتشار']])];
    const choice = field('تصمیم',{name:'decision',options:choices,required:true});
    const reason = field('دلیل تصمیم',{name:'reason',required:true,type:'textarea',maxLength:500,rows:3});
    reason.input.placeholder = 'مثلاً: تصاویر، اطلاعات ظرفیت و شرایط رزرو بررسی شد.';
    const submit = el('button','ثبت تصمیم انتشار','pub-button pub-primary');
    submit.type = 'submit';
    const feedback = el('div');
    const helper = el('p','تصمیم و دلیل آن در سوابق ثبت می‌شود.','pub-muted');
    choice.input.addEventListener('change',() => {
      helper.textContent = choice.input.value === 'approved' ? 'با ثبت تأیید، این نسخه برای بازدیدکنندگان همسفر نمایش داده می‌شود.'
        : choice.input.value === 'rejected' ? 'با ثبت رد، مجموعه منتشر نمی‌شود و دلیل تصمیم در سوابق می‌ماند.'
        : 'تصمیم و دلیل آن در سوابق ثبت می‌شود.';
    });
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const why = reason.input.value.trim();
      if (!why) { feedback.replaceChildren(notice('دلیل تصمیم را وارد کن.','error')); reason.input.focus(); return; }
      submit.disabled = true;
      feedback.replaceChildren(notice('در حال ثبت تصمیم…'));
      try {
        await api('/admin/publications/decide',{type:item.type,id:item.id,version:data.revision,decision:choice.input.value,reason:why});
        onDone(choice.input.value === 'approved' ? 'تأیید شد و مجموعه منتشر شد.' : 'رد انتشار ثبت شد.');
      } catch (error) {
        feedback.replaceChildren(notice(error.message || 'تصمیم ثبت نشد.','error'));
        if (error.status === 409) feedback.append(action('تازه‌کردن صف و نسخه',onRefresh));
        submit.disabled = false;
      }
    };
    if (own) decision.append(notice('این مجموعه متعلق به حساب توست. تأیید آن با دسترسی مدیر کل ثبت می‌شود.'));
    form.append(choice.wrap,reason.wrap,helper,submit,feedback);
    decision.append(form);
  }
  add(decision,'تصمیم انتشار');
  return {pane,title};
}

export async function renderPublications(host,context) {
  const page = el('div','','pub-page');
  const header = el('header','','pub-hero');
  const count = el('strong','…','pub-total');
  count.setAttribute('aria-live','polite');
  const copy = el('div');
  copy.append(el('p','کنترل کیفیت همسفر','pub-kicker'),el('h2','بررسی انتشار مجموعه‌ها'),
    el('p','پرونده را باز کن، اطلاعات ثبت‌شده را ببین و دربارهٔ انتشار همان نسخه تصمیم بگیر.'));
  header.append(copy,count);
  const feedback = el('div');
  const queue = el('section','','pub-queue');
  const title = el('h3','صف انتشار');
  title.tabIndex = -1;
  const toolbar = el('div','','pub-toolbar');
  const tabs = el('div','','pub-filters');
  tabs.setAttribute('aria-label','نوع مجموعه');
  const search = field('جست‌وجو در صف',{type:'search',maxLength:100});
  search.input.placeholder = 'نام مجموعه، شهر یا استان';
  toolbar.append(tabs,search.wrap);
  const rows = el('div','','pub-rows'), pages = el('div','','pub-pager'), detail = el('div','','pub-detail');
  queue.append(title,toolbar,rows,pages);
  page.append(header,feedback,queue,detail);
  host.append(page);
  let selected = '', offset = 0, responseId = 0, previewId = 0, debounce, opener;
  function close(restore = true) {
    previewId++;
    detail.replaceChildren();
    if (restore) (opener?.isConnected ? opener : title).focus();
  }
  const filters = types.map(([value,label]) => ({value,label,button:action(label,() => {
    clearTimeout(debounce);
    selected = value;
    offset = 0;
    close(false);
    void load();
  })}));
  filters.forEach(({button}) => tabs.append(button));
  search.input.addEventListener('input',() => {
    clearTimeout(debounce);
    responseId++;
    offset = 0;
    close(false);
    debounce = setTimeout(() => void load(),220);
  });
  async function load() {
    const id = ++responseId;
    for (const {value,button} of filters) button.setAttribute('aria-pressed',String(value === selected));
    rows.setAttribute('aria-busy','true');
    try {
      const data = await api('/admin/publications/queue?' + new URLSearchParams({type:selected,q:search.input.value,page:offset}));
      if (id !== responseId) return;
      if (offset > 0 && !data.items.length) { offset--; return load(); }
      const total = (data.counts.accommodation || 0)+(data.counts.restaurant || 0);
      count.textContent = n(total) + ' در صف' + (search.input.value.trim() ? ' مطابق جست‌وجو' : '');
      for (const {value,label,button} of filters)
        button.textContent = label + ' · ' + n(value ? data.counts[value] || 0 : total);
      rows.replaceChildren();
      for (const item of data.items) {
        const entry = el('article','','pub-queue-row');
        const info = el('div');
        const subtitle = [scopeLabels[item.type],item.province,item.city].filter(Boolean).join(' · ');
        info.append(el('h4',item.name || 'بدون نام'),el('p',subtitle,'pub-muted'));
        if (item.isMine) info.append(el('span','مجموعهٔ من','pub-chip'));
        entry.append(info,action('باز کردن پیش‌نمایش',event => open(item,event.currentTarget),'pub-primary'));
        rows.append(entry);
      }
      if (!data.items.length) rows.append(notice(search.input.value.trim() ?
        'مجموعه‌ای مطابق جست‌وجو پیدا نشد.' : 'در این بخش، پرونده‌ای منتظر انتشار نیست.'));
      pages.replaceChildren();
      if (data.total > data.perPage) {
        const last = Math.ceil(data.total/data.perPage)-1;
        const previous = action('صفحهٔ قبل',() => { offset--; close(false); void load(); }),
          next = action('صفحهٔ بعد',() => { offset++; close(false); void load(); });
        previous.disabled = offset === 0;
        next.disabled = offset >= last;
        pages.append(previous,el('span',n(offset+1)+' از '+n(last+1)),next);
      }
    } catch (error) {
      if (id === responseId) {
        rows.replaceChildren(notice(error.message || 'صف انتشار بارگذاری نشد.','error'),action('تلاش دوباره',load));
        pages.replaceChildren();
      }
    } finally { if (id === responseId) rows.removeAttribute('aria-busy'); }
  }
  async function open(item,trigger) {
    const id = ++previewId;
    opener = trigger;
    feedback.replaceChildren();
    detail.replaceChildren(notice('در حال بارگذاری پیش‌نمایش…'));
    try {
      const data = await api('/admin/publication?' + new URLSearchParams({type:item.type,id:item.id}));
      if (id !== previewId || !page.isConnected) return;
      const {pane,title:heading} = reviewPane(item,data,{
        isOwner:context?.isOwner === true,
        onClose:close,
        onDone(message) {
          close(false);
          feedback.replaceChildren(notice(message,'success'));
          title.focus();
          void load();
        },
        onRefresh() { close(); void load(); },
      });
      detail.replaceChildren(pane);
      heading.focus();
    } catch (error) {
      if (id === previewId) detail.replaceChildren(notice(error.message || 'پیش‌نمایش باز نشد.','error'),
        action('تلاش دوباره',() => open(item,trigger)));
    }
  }
  await Promise.all([load(),renderRoomReviewQueue(host)]);
}
