export function normalizeSearch(value) {
 return value.normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u0670\u0640\u200c]/g,'').replace(/\s+/g,' ').trim().toLocaleLowerCase('fa');
}
export function filterCompanions(people,query='',filter='all') {
 const needle=normalizeSearch(query);
 return people.flatMap(person=>{
  const trips=person.trips.filter(trip=>(filter==='all'||(filter==='closed'?trip.closed:!trip.closed))&&
   (!needle||normalizeSearch(person.name).includes(needle)||normalizeSearch(trip.title).includes(needle)));
  return trips.length?[{...person,trips}]:[];
 });
}
