// North-up, two-dimensional guidance. No traffic or turn instructions are inferred.
export function mapAppearance(choice,hour=new Date().getHours()){
 return choice==='night'||choice==='auto'&&(hour<6||hour>=19)?'night':'day';
}
export function movementHeading(fix,previous){
 if(Number.isFinite(fix.heading)&&fix.heading>=0&&fix.heading<360&&(!Number.isFinite(fix.speed)||fix.speed>=1))return fix.heading;
 if(!previous)return null;
 const radians=n=>n*Math.PI/180;
 const [lat1,lng1]=previous.point,[lat2,lng2]=fix.point;
 const distance=Math.hypot((lat2-lat1)*111195,(lng2-lng1)*111195*Math.cos(radians(lat1)));
 if(distance<Math.max(15,(fix.accuracy+previous.accuracy)/2))return null;
 const d=radians(lng2-lng1),a=radians(lat1),b=radians(lat2);
 return (Math.atan2(Math.sin(d)*Math.cos(b),Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d))*180/Math.PI+360)%360;
}
