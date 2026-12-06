import {element as el} from '../../shared/account-ui.mjs';
const paths={
 overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 services:'<path d="m3 9 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5"/>',
 reservations:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4"/>',
 operations:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
 finance:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
 support:'<path d="M5 18l-2 3v-6a7 7 0 0 1-1-4c0-5 4-8 10-8s10 3 10 8-4 8-10 8c-2 0-5-.3-7-1Z"/><path d="M8 11h8"/>',
 cooperation:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6m2 3c2 1 3 2 3 5v1"/>',
 accommodation:'<path d="M3 19V7m0 9h18v3M5 15v-5h5v5m0-4h7a4 4 0 0 1 4 4v1"/>',
 restaurant:'<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18m11 0V3c-3 1-4 4-4 8h4"/>',
 guide:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};
export function icon(name){
 const wrap=el('span','','partner-icon');wrap.setAttribute('aria-hidden','true');
 wrap.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||'')+'</svg>';
 return wrap;
}
export function normalizePartnerName(value){
 return String(value??'').normalize('NFC').replace(/ي/g,'ی').replace(/ك/g,'ک')
  .replace(/[\u200c\u200d\u0640]/g,'').replace(/[\u064b-\u065f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
}
export function matchPartnerResources(resources,query){
 const terms=normalizePartnerName(query).split(' ').filter(Boolean);
 return resources.filter(r=>terms.every(term=>normalizePartnerName(r.name+' '+(r.city||'')).includes(term)));
}
