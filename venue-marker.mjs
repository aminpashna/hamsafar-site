// Word-free venue pins: the name belongs in a tooltip, never on the location icon.
export function venueMarkerSVG(kind){
 const stay=kind==='stay',color=stay?'#176b60':'#e78047';
 const symbol=stay?'<path d="M10 22V12m0 7h16v6m-16-3h16M13 16v-3h5v6m0-4h5a3 3 0 0 1 3 3v1"/>':'<path d="M12 12v5m3-5v5m-6-5v5a3 3 0 0 0 6 0m-3 3v7m10-15c-3 2-4 5-4 8h4m0-8v15"/>';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44" aria-hidden="true"><path d="M18 42C15 37 2 28 2 18a16 16 0 1 1 32 0c0 10-13 19-16 24Z" fill="'+color+'" stroke="white" stroke-width="2"/><g fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbol+'</g></svg>';
}
export function venueLeafletIcon(L,kind){return L.divIcon({className:'venue-map-pin',html:venueMarkerSVG(kind),iconSize:[36,44],iconAnchor:[18,44],tooltipAnchor:[20,-28]});}
