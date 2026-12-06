const rad=n=>n*Math.PI/180;
const km=(a,b)=>12742*Math.asin(Math.min(1,Math.sqrt(Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2)));
// Project onto the actual road polyline; never report straight-line distance as road distance.
export function routeProgress(route,point){
 const points=route?.points;if(!Array.isArray(points)||points.length<2||!Array.isArray(point))return null;
 let total=0,travelled=0,nearest=Infinity;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],scale=Math.cos(rad(point[0])),ax=(a[1]-point[1])*scale,ay=a[0]-point[0],bx=(b[1]-point[1])*scale,by=b[0]-point[0];
  const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/length)):0;
  const distance=Math.hypot(ax+t*dx,ay+t*dy)*111195,segment=km(a,b);
  if(distance<nearest){nearest=distance;travelled=total+segment*t;}total+=segment;
 }
 const fraction=total?Math.max(0,Math.min(1,(total-travelled)/total)):0;
 return {offRoadMeters:nearest,travelledKM:travelled,remainingKM:Math.max(0,(route.km??total)*fraction),remainingMinutes:Number.isFinite(route.minutes)?Math.max(0,Math.ceil(route.minutes*fraction)):null};
}
