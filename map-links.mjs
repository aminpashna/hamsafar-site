const googleHosts=new Set(['google.com','www.google.com','maps.google.com']);
export function parseMapLink(href) {
 let url;
 try {url=new URL(href);}catch{return null;}
 if(url.protocol!=='https:') return null;
 if(googleHosts.has(url.hostname)&&url.pathname.startsWith('/maps')) {
  if(url.searchParams.get('dir_action')==='navigate'||url.searchParams.has('query_place_id')||url.searchParams.has('destination_place_id'))return null;
  const from=url.searchParams.get('origin')||url.searchParams.get('saddr');
  const to=url.searchParams.get('destination')||url.searchParams.get('daddr');
  if(from&&to) return {kind:'route',from:from.slice(0,250),to:to.slice(0,250),mode:url.searchParams.get('travelmode')||'driving'};
  const query=url.searchParams.get('query')||url.searchParams.get('q');
  if(query) return {kind:'place',query:query.slice(0,350)};
 }
 if(url.hostname==='www.openstreetmap.org'||url.hostname==='openstreetmap.org') {
  const lat=Number(url.searchParams.get('mlat')),lng=Number(url.searchParams.get('mlon'));
  if(url.searchParams.has('mlat')&&url.searchParams.has('mlon')&&Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180) return {kind:'point',point:[lat,lng],query:'نقطهٔ انتخاب‌شده'};
 }
 return null;
}
export function mapEmbedURL(action) {
 const params=new URLSearchParams({output:'embed',hl:'fa',z:'14'});
 if(action.kind==='route') {params.delete('z');params.set('saddr',action.from);params.set('daddr',action.to);params.set('dirflg',action.mode==='walking'?'w':'d');}
 else params.set('q',action.kind==='point'?action.point.join(','):action.query);
 return 'https://maps.google.com/maps?'+params;
}
