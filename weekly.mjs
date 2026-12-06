import {destinations} from './planner.mjs';

const dayMs = 86400000;
const firstSaturday = Date.UTC(1970,0,3);
const tehranDate = new Intl.DateTimeFormat('en-CA',{
 timeZone:'Asia/Tehran',calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'numeric',day:'numeric'
});
const labels = {nature:'طبیعت‌گردی',quiet:'گردش آرام',history:'گردش تاریخی'};
const key = 'raftani-weekly-v1';

export function weekOf(date) {
 const parts = Object.fromEntries(tehranDate.formatToParts(date).map(part => [part.type, part.value]));
 const civilDate = Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day));
 return Math.floor((civilDate-firstSaturday)/(7*dayMs));
}

export function weeklyPicks(week, votes, profile = {}) {
 const groups = ['nature','quiet','history'];
 const history = Object.values(votes).filter(vote => vote.week < week);
 const scores = Object.fromEntries(groups.map(mood => [
  mood, history.reduce((sum,vote) => sum + (vote.mood === mood ? vote.value : 0),0)
  + (profile.mood === mood ? 1 : 0)
 ]));
 const ordered = [...groups].sort((a,b) => scores[b]-scores[a] || (groups.indexOf(a)+week)%3 - (groups.indexOf(b)+week)%3);
 const [first,second,third] = ordered;
 const mix = scores[first] > scores[third] ? [first,second,first] : ordered;
 const count = {};
 return mix.map(mood => {
  const pool = destinations.filter(place => place.mood === mood);
  const ranked = [...pool].sort((a,b) => {
   if (profile.near === 'yes') return a.minutes-b.minutes;
   if (profile.group === 'family') return Number(b.family)-Number(a.family);
   return 0;
  });
  const offset = count[mood] ?? 0;
  count[mood] = offset+1;
  const size = profile.near === 'yes' ? Math.min(ranked.length,4) : ranked.length;
  return ranked[((week+offset)%size+size)%size];
 });
}

if (typeof document !== 'undefined') start();

function start() {
 const get = id => document.getElementById(id);
 const status = get('weekly-status');
 const cards = get('weekly-cards');
 const reset = get('weekly-reset');
 const number = new Intl.NumberFormat('fa-IR');
 let votes = {};
 let profile = {};
 try {
  const raw = JSON.parse(localStorage.getItem(key));
  if (raw && typeof raw === 'object') votes = Object.fromEntries(Object.entries(raw).filter(([,vote]) =>
   vote && Number.isInteger(vote.week) && Object.hasOwn(labels,vote.mood) && [1,-1].includes(vote.value)));
  profile = JSON.parse(localStorage.getItem('raftani-companion-v1')) ?? {};
 } catch {}

 function persist(next) {
  try {
   if (Object.keys(next).length) localStorage.setItem(key,JSON.stringify(next));
   else localStorage.removeItem(key);
   votes = next;
   return true;
  } catch {
   status.textContent = 'ذخیرهٔ رأی‌ها در این مرورگر ممکن نشد.';
   return false;
  }
 }

 function render(week) {
  cards.replaceChildren();
  reset.hidden = !Object.keys(votes).length;
  const usedPhotos=new Set();
  for (const [index,place] of weeklyPicks(week,votes,profile).entries()) {
   const card = document.createElement('article');
   card.className = 'card';
   card.innerHTML = `<div class="cardhead"><span class="hint muted"></span><h3></h3></div><div class="cardbody"><p></p><div class="chips" role="group"></div></div>`;
   const specific={'فیروزکوه':'firoozkooh','نیاسر':'niasar'}[place.name];
   const photo=specific&&!usedPhotos.has(specific)?specific:['weekly-one','weekly-two'][index];
   if(photo){
    usedPhotos.add(photo);
    const image = document.createElement('img');
    image.className = 'weekly-photo';
    image.src = './photos/' + photo + '.webp';
    image.alt = '';
    image.loading = 'lazy';
    card.prepend(image);
   }
   card.querySelector('span').textContent = labels[place.mood] + ' · حدود ' + number.format(place.minutes) + ' دقیقه رانندگی';
   card.querySelector('h3').textContent = place.name;
   card.querySelector('p').textContent = place.first;
   const actions = card.querySelector('.chips');
   actions.setAttribute('aria-label','نظر دربارهٔ تجربهٔ ' + place.name);
   const voteId = week + ':' + place.name;
   for (const [value,label] of [[1,'دوست دارم'],[-1,'به سلیقه‌ام نمی‌خوره']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed',String(votes[voteId]?.value === value));
    button.addEventListener('click',() => {
     const next = {...votes};
     const remove = next[voteId]?.value === value;
     if (remove) delete next[voteId];
     else next[voteId] = {week,mood:place.mood,value};
     if (!persist(next)) return;
     for (const item of actions.querySelectorAll('button')) item.setAttribute('aria-pressed',String(!remove && item === button));
     reset.hidden = !Object.keys(votes).length;
     status.textContent = remove ? 'رأی برداشته شد.' : 'رأی ثبت شد و در پیشنهادهای هفته‌های بعد اثر می‌گذارد.';
    });
    actions.append(button);
   }
   cards.append(card);
  }
 }

 let currentWeek = weekOf(new Date());
 reset.addEventListener('click',() => {
  if (!persist({})) return;
  render(currentWeek);
  status.textContent = 'رأی‌های تجربه‌های سفر پاک شد.';
 });
 function refresh() {
  const week = weekOf(new Date());
  if (week === currentWeek) return;
  currentWeek = week;
  status.textContent = '';
  render(week);
 }
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('focus',refresh);
 window.addEventListener('raftani-profile-updated',() => {
  try { profile = JSON.parse(localStorage.getItem('raftani-companion-v1')) ?? {}; } catch { profile = {}; }
  render(currentWeek);
 });
 render(currentWeek);
}
