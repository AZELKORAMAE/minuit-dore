// Regenerate the original paper layers with @napi-rs/canvas 1.2.1.
// Assets are checked in so the site itself has no graphics dependencies.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const {writeFileSync,mkdirSync}=require('node:fs');
const out='public/assets/poste';
mkdirSync(out,{recursive:true});
const W=1200,H=720,TAU=2*Math.PI;
const models={
  anniversaire:['#a6425f','#81243d','#581129','#340b1b'],
  diplome:['#317361','#165246','#0a372f','#03251d'],
  naissance:['#c9e4f1','#a0c5dc','#7dacca','#5283a7'],
  mariage:['#fff2e6','#f3d1c6','#e6b8aa','#bf857e'],
  'nouvel-an':['#334979','#1c2e55','#0e1c3c','#071329']
};
let seed=241;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function path(c,d,fill,stroke,width=2){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function grad(c,colors,x=0,y=0,dx=W,dy=H){
  const g=c.createLinearGradient(x,y,dx,dy);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
function gold(c){
  return grad(c,['#9b581e','#f7cc71','#ffefbc','#d9a34a','#925323','#ffe39c','#fcf0ba','#b87b36','#f6c262','#83501a','#ffeaa3','#bd863b'],0,0,W,H*.54)
}
function foil(c,d,width=3){
  c.save();c.translate(0,1.7);path(c,d,null,'#351602b0',width+1);c.translate(0,-2.8);path(c,d,null,'#ffedc388',width+1);c.translate(0,1.1);path(c,d,null,gold(c),width);c.restore();
}
function dot(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()}
function star(c,x,y,r,col){
  c.save();c.translate(x,y);c.scale(r,r);
  path(c,'M0 -1Q.05 -.06 .78 0Q.05 .06 0 1Q-.05 .06 -.78 0Q-.05 -.06 0 -1Z',col);
  c.restore();
}
function grain(c,intensity){
  const img=c.getImageData(0,0,W,H),data=img.data;
  let last=0;
  for(let i=0;i<data.length;i+=4){
    if(!data[i+3])continue;
    const fiber=(rand()+rand()-1)*intensity;
    const amount=last*.32+fiber;
    last=fiber;
    for(let k=0;k<3;k++)data[i+k]+=amount;
  }
  c.putImageData(img,0,0);
}
function vine(c,x,y,length,angle,col,flower){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(length/250,length/250);
  path(c,'M0 0Q111 -66 245 -27',null,col,2.5);
  for(let i=1;i<=8;i++){
    let t=i/9;
    let u=222*t*(1-t)+245*t*t,v=-132*t*(1-t)-27*t*t;
    for(const side of [-1,1]){
      c.save();c.translate(u,v);c.rotate(-.5+.76*t+side*.53);
      c.scale(.66+Math.sin(t*3)*.34,side);
      path(c,'M0 0Q13 -16 43 -8Q19 9 0 0',col);
      path(c,'M2 -.5L35 -7',null,'#7f4b2866',1.4);
      if(flower && (side===1?i%3===1:i%3===0)){
        c.translate(29,14);
        for(let j=0;j<6;j++){c.rotate(TAU/6);dot(c,7,0,5.5,'#fff6e9')}
        dot(c,0,0,4,'#c98a43');
      }
      c.restore();
    }
  }
  c.restore();
}
function details(c,k){
  for(let side of [1,-1]){
    c.save();
    if(side===-1){c.translate(W,0);c.scale(-1,1)}
    let col=grad(c,['#b2752e','#ffeabc','#e5b364','#9d5d1e','#ffde92'],0,540,420,642);
    if(k==='diplome'||k==='mariage'){
      vine(c,63,656,313,-.05,col,k==='mariage');
      vine(c,56,633,201,-1.16,col,k==='mariage');
      if(k==='mariage')vine(c,61,659,215,-.48,col,true);
      else path(c,'M76 662L269 517M90 665L288 518',null,col,2);
    }else if(k==='anniversaire'){
      path(c,'M35 456 C176 377 57 713 235 639 C327 601 182 563 198 639 C216 707 398 641 487 592',null,col,4);
      path(c,'M32 480 C184 379 67 716 239 648 C353 598 171 545 189 644 C209 712 400 650 508 600',null,col,1.7);
      for(let i=0;i<24;i++){
        c.save();c.translate(60+rand()*310,464+rand()*189);c.rotate(6*rand());c.fillStyle=col;
        c.fillRect(-2,-6,3+rand()*5,6+rand()*13);c.restore();
      }
    }else if(k==='naissance'){
      path(c,'M42 627 C70 570 102 583 120 591 C140 505 235 520 248 581 C311 567 328 602 333 628 Q378 614 404 659', '#f7f5e662',col,3);
      path(c,'M37 662 Q80 620 133 646 C147 593 231 580 253 638 Q316 613 359 681', '#f5fbff69',col,3);
      star(c,117,508,29,'#fff3bf');star(c,264,474,14,'white');
    }else{
      path(c,'M44 544 C112 718 365 693 452 565 M34 488 C104 737 407 663 516 585 M37 485 Q81 615 271 607',null,col,3);
      star(c,146,549,36,col);star(c,322,564,18,col);
    }
    c.restore();
  }
}
function paper(key,colors,lid){
  const canvas=createCanvas(W,H),c=canvas.getContext('2d');
  c.lineCap='round';c.lineJoin='round';
  const [a,b,d,e]=colors;
  const shape=lid?'M0 0H1200V16Q1200 24 1181 37L631 437Q600 459 569 437L19 37Q0 24 0 16Z':'M0 0L600 361L1200 0V720H0Z';
  c.clip(new Path2D(shape));
  c.fillStyle=grad(c,lid?[a,b,d,b]:[d,b,e,d]);c.fillRect(0,0,W,H);
  if(lid){
    path(c,'M0 0H1200L600 435Z',grad(c,['#ffffff09','#00000000','#10011722'],214,40,394,442));
    foil(c,'M-12 7L576 432Q600 449 624 432L1212 7',6);
    foil(c,'M33 17H1167L619 411Q600 425 581 411Z',2.9);
    const col=gold(c);
    for(let i=0;i<114;i++){
      const x=rand()*1080+60,y=rand()*370+35;
      if(y>388-Math.abs(600-x)*.713)continue;
      if(i%5===0)star(c,x,y,rand()*9+6,col);else dot(c,x,y,1+rand()*2,col);
    }
    for(const side of [1,-1]){
      c.save();if(side===-1){c.translate(W,0);c.scale(-1,1)}
      if(key==='mariage'||key==='diplome')vine(c,170,65,223,.36,grad(c,['#b2762f','#ffdd8a','#f8ecb1'],180,32,390,140),key==='mariage');
      if(key==='naissance'){
        for(let i=0;i<3;i++){
          const x=368+i*85, y=[117,167,99][i];
          path(c,'M'+x+' 17V'+y,null,'#f6d093',2);
          star(c,x,y,20,'#fff1c9');dot(c,x,y,6,'#c78028');
        }
      }
      if(key==='anniversaire'){
        path(c,'M208 21 Q249 128 300 67 C327 37 269 21 278 74 Q301 163 428 133 Q478 121 464 59',null,grad(c,['#ac6d29','#ffecba','#ca8437'],205,25,420,148),3.8);
        star(c,460,58,22,'#ffe8b0');
      }
      if(key==='nouvel-an'){
        c.translate(376,92);
        for(let i=0;i<28;i++){
          c.rotate(TAU/28);const r=rand()*45+26;
          path(c,'M0 12V'+r,null,'#ffd980',2);dot(c,0,r+7,2,'#f6d581');
        }
      }
      c.restore();
    }
    star(c,600,130,33,'#ffe8af');star(c,600,130,20,'#fff8e3');
    dot(c,600,191,4,'#f7c577');dot(c,600,212,2,'#fdcf83');
  }else{
    c.save();
    c.shadowColor='#10020ca3';c.shadowOffsetY=-3;c.shadowBlur=15;
    path(c,'M-20 724L563 328Q600 307 637 328L1220 724Z',grad(c,[a,b,d],174,245,688,828),'#ffffff62',3);
    c.restore();
    path(c,'M0 704L536 345M1200 704L664 345',null,'#17050b49',3);
    foil(c,'M15 5V705H1185V5',4);
    foil(c,'M27 15V693H1173V15',1.5);
    details(c,key);
    const col=gold(c);
    for(let i=0;i<100;i++){
      const x=rand()*1110+45,y=rand()*540+118;
      if(y<460-Math.abs(600-x)*.62)continue;
      if(i%6===0)star(c,x,y,rand()*12+6,col);else dot(c,x,y,1+rand()*2,col);
    }
    star(c,600,612,19,col);
    path(c,'M504 612H572M628 612H696',null,col,2);
    foil(c,'M0 5L600 366L1200 5',3);
  }
  grain(c,18);
  return canvas;
}
function wax(key){
  const canvas=createCanvas(320,320),c=canvas.getContext('2d');
  c.save();c.translate(160,160);c.lineCap='round';c.lineJoin='round';
  // Relief on a polished wax medallion. Its surface normals light the bevels and the irregular rim.
  const motif={
    anniversaire:'M-57 49H57M-49 49V-9Q-49 -16 -42 -16H42Q49 -16 49 -9V49M-48 10Q-32 32 -17 10Q0 32 17 10Q33 32 48 10M-27 -16V-38M0 -16V-38M27 -16V-38',
    diplome:'M-73 -19L0 -54L73 -19L0 16ZM-45 -3V34Q0 65 45 34V-3M0 -19L61 -2V30M58 39L57 49H66L64 39',
    mariage:'M-59 4a36 36 0 1 0 72 0a36 36 0 1 0 -72 0M-13 4a36 36 0 1 0 72 0a36 36 0 1 0 -72 0M-22 -53L-29 -63M0 -57V-72M22 -53L29 -63',
    naissance:'M16 -57A58 58 0 1 0 59 28A62 62 0 0 1 16 -57Z',
    'nouvel-an':'M0 57C-94 -6 -53 -80 -6 -39L0 -31L6 -39C53 -80 94 -6 0 57Z'
  }[key];
  path(c,motif,null,'white',10.5);
  if(key==='naissance')star(c,41,-26,28,'white');
  if(key==='anniversaire')for(const x of [-27,0,27]){c.save();c.translate(x,-54);path(c,'M0 -13Q17 9 0 9Q-11 9 0 -13','white');c.restore()}
  c.restore();
  const shape=c.getImageData(0,0,320,320);
  const relief=new Float32Array(320*320),height=new Float32Array(320*320);
  const g=t=>Math.exp(-t*t);
  for(let i=0;i<320*320;i++){
    const x=i%320-160,y=Math.floor(i/320)-160,r=Math.hypot(x,y),a=Math.atan2(y,x);
    const radius=142+3.9*Math.cos(7*a)+3.1*Math.sin(5*a)+1.7*Math.sin(13*a)+1.1*Math.sin(17*a);
    const m=r/radius;
    if(m>1)continue;
    const edge=22*Math.sqrt(1-((m-.896)/.107)**2);
    const field=9+1.2*Math.cos(a*2+r*.03)+2.5*g((r-95)/2.5)+5*g((r-107)/3.8)+10*g((r-119)/7);
    height[i]=(m<.80?field:Math.max(edge||0,field*(1-Math.min(1,(m-.8)*5))))+.035*rand();
    if(r<85&&shape.data[i*4+3]>100)relief[i]=7;
  }
  for(let j=0;j<9;j++){
    const orig=relief.slice();
    for(let i=321;i<320*319-1;i++)relief[i]=(orig[i]*2+orig[i-320]+orig[i+320]+orig[i-1]+orig[i+1])/6;
  }
  for(let i=0;i<height.length;i++)height[i]+=relief[i];
  for(let i=0;i<height.length;i++){
    const p=i*4;
    if(!height[i]){shape.data[p+3]=0;continue}
    const x=i%320-160,y=Math.floor(i/320)-160;
    const dx=(height[i-1]-height[i+1])*.6,dy=(height[i-320]-height[i+320])*.6;
    const normal=1/Math.hypot(dx,dy,1);
    const light=(.66-dx*.55-dy*.52)*normal;
    const gleam=(.912-dx*.25-dy*.33)*normal;
    const shine=Math.pow(Math.max(0,gleam),22)*130+Math.pow(Math.max(0,(.83+.5*dx+.26*dy)*normal),42)*106;
    const base=.60+light*.47+.18*Math.cos((x+y)*.021+1.6)+relief[i]*.033+(rand()-.5)*.065;
    const bronze=[211,140,52];
    for(let j=0;j<3;j++)shape.data[p+j]=bronze[j]*base+shine;
    shape.data[p+3]=255;
  }
  c.putImageData(shape,0,0);
  return canvas;
}
for(const [key,colors] of Object.entries(models)){
  const pocket=paper(key,colors,false),lid=paper(key,colors,true),seal=wax(key);
  for(const [part,img] of Object.entries({pocket,lid,seal})){
    writeFileSync(out+'/'+key+'-'+part+'.webp',img.toBuffer('image/webp',part==='seal'?91:78));
  }
}
