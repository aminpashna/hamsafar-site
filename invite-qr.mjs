import QRCode from './group-qr.mjs';
export function drawInviteQR(canvas,text) {
 const code=new QRCode(-1,1);
 code.addData(text);
 code.make();
 const size=code.getModuleCount(), scale=5;
 canvas.width=canvas.height=(size+8)*scale;
 const brush=canvas.getContext('2d');
 brush.fillStyle='#fff';
 brush.fillRect(0,0,canvas.width,canvas.height);
 brush.fillStyle='#12332d';
 for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
  if(code.isDark(y,x)) brush.fillRect((x+4)*scale,(y+4)*scale,scale,scale);
 }
}
