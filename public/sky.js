// Each spark follows a path with quadratic drag approximated by exponential
// damping. Short fading trails and an unlit gap give the stars room to glitter.
const sky = (() => {
  const canvas = document.querySelector('#sky');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let w,h,clock=0,previous=0,next=0,frame,mode='cover';
  let bursts = [],stars = [];
  const tau = Math.PI*2;
  const palettes = [
    ['255,191,91','255,227,165','255,249,218'],
    ['255,163,133','255,214,152','255,229,221'],
    ['255,215,138','252,250,222','235,170,93']
  ];
  let effect='fireworks', pieces=[],start=0;
  const useFireworks=()=>effect==='fireworks'||(effect==='confetti'&&mode==='end');
  const palette={
    confetti:['#ffdc91','#ffa6a7','#f2837e','#ffd973','#ffe9bc'],
    caps:['#d9b360','#fce4a9','#e0c791','#fce4a9','#fff6cb'],
    petals:['#ee9996','#e98183','#fabbb4','#fff8f0','#d97869'],
    stars:['#b68242','#fffeef','#d3a14c','#fffaf4']
  };
  function scatter(){
    if(effect==='fireworks')return;
    const colors=palette[effect];
    const number=Math.floor(Math.min(w/10,105)*(mode==='end'?1.6:.74));
    pieces=Array.from({length:number},(_,i)=>({
      x:Math.random(),y:Math.random(),s:.45+Math.random()*.82,v:.5+Math.random(),
      angle:Math.random()*tau,color:colors[i%colors.length]
    }));
  }
  function starShape(r){
    ctx.beginPath();
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      const k=i%2?r*.26:r;
      ctx.lineTo(Math.cos(a)*k,Math.sin(a)*k);
    }
    ctx.closePath();ctx.fill();
  }
  function cap(){
    ctx.fillStyle='#0b2921';ctx.strokeStyle='#f3d68e';ctx.lineWidth=1.3;
    ctx.beginPath();
    ctx.moveTo(-16,0);ctx.lineTo(-16,11);ctx.quadraticCurveTo(0,23,16,11);ctx.lineTo(16,0);
    ctx.fill();ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0,-13);ctx.lineTo(31,0);ctx.lineTo(0,12);ctx.lineTo(-31,0);ctx.closePath();
    ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(21,5);ctx.lineTo(22,16);ctx.stroke();
    ctx.fillStyle='#ebc072';ctx.fillRect(20,15,4,7);
  }
  function drift(){
    const finale=mode==='end';
    const elapsed=clock-start;
    const breeze=effect==='petals';
    ctx.globalCompositeOperation='source-over';
    for(const [i,p] of pieces.entries()){
      const t=elapsed*p.v;
      const x=p.x*w+Math.sin(t+p.angle)*27;
      const a=p.angle+t;
      ctx.save();
      ctx.fillStyle=p.color;
      if(effect==='stars'){
        ctx.translate(x,p.y*h+Math.sin(a*.76)*17);
        ctx.globalAlpha=(.42+.36*Math.sin(a*1.7))*(finale?1:.7);
        ctx.rotate(Math.sin(a)*.3);
        starShape(p.s*(finale?12:7));
      }else if(effect==='caps' && finale && i%7===0 && !reduced.matches){
        // Toss caps from the outer edges, then let gravity carry them back down.
        const phase=((elapsed+p.y*4.8)%4.8)/3.5;
        const side=i%2 ? 1 : -1;
        const progress=4*phase*(1-phase);
        ctx.translate(w*(.5+side*(.26+p.x*.22)),h*(1.1-progress*(.68+p.y*.34)));
        ctx.rotate(side*(phase*2-.6));
        const scale=p.s*Math.min(1,w/550);
        ctx.scale(scale,scale);
        cap();
      }else{
        const speed=breeze?24:finale?110:42;
        const y=(p.y*(h+70)+t*speed)%(h+70)-35;
        ctx.translate(x,y);
        ctx.globalAlpha=(finale?.92:.68)*(.82+.18*Math.cos(a));
        ctx.rotate(a*(breeze?.7:1.4));
        ctx.scale(p.s*(breeze?1.35:1),p.s*Math.cos(a*2.4));
        if(breeze){
          ctx.beginPath();ctx.moveTo(-8,2);
          ctx.bezierCurveTo(-3,-10,11,-7,7,3);
          ctx.quadraticCurveTo(2,9,-8,2);ctx.fill();
        }else{
          ctx.fillRect(-2,-5,4,10);
        }
      }
      ctx.restore();
    }
  }
  function burst(x,y,size,age=0,theme=0,heart=false) {
    const rays=[];
    const count=heart ? 120 : 156;
    for(let i=0;i<count;i++) {
      const a=i/count*tau+Math.random()*.043;
      const r=(i%3===0 ? .49 : .86)+Math.random()*.19;
      const dx=heart ? Math.sin(a)**3 : r*Math.cos(a);
      const dy=heart ? -(13*Math.cos(a)-5*Math.cos(a*2)-2*Math.cos(a*3)-Math.cos(a*4))/17 : r*Math.sin(a);
      rays.push({dx,dy,life:1.35+Math.random()*.96,phase:Math.random()*tau,
        color:palettes[theme][i%3],width:.5+Math.random()*1.12});
    }
    bursts.push({x,y,size,start:clock-age,rays});
  }
  function reset(){
    w=innerWidth; h=innerHeight;
    const d=Math.min(devicePixelRatio,1.6);
    canvas.width=w*d;canvas.height=h*d;
    ctx.setTransform(d,0,0,d,0,0);
    stars=Array.from({length:145},()=>({x:Math.random()*w,y:Math.random()*h*.74,r:Math.random()**3*1.4+.28,phase:Math.random()*tau}));
    bursts=[];
    scatter();
    if(!useFireworks()){draw();return;}
    const tall=w<h;
    burst(w*.18,h*(tall?.145:.305),Math.min(w*.178,h*.225),.87);
    burst(w*.838,h*(tall?.226:.37),Math.min(w*.188,h*.268),.69,1);
    if (!tall) burst(w*.71,h*.16,h*.102,.55);
    next=clock+.44;
    draw();
  }
  function trace(f,time) {
    const age=time-f.start;
    if(age<0) return;
    const {x,y,size}=f;
    const glow=size*(.22+Math.min(1,age));
    const glowColor=f.rays[0].color;
    const gradient=ctx.createRadialGradient(x,y,0,x,y,glow);
    gradient.addColorStop(0,'rgba('+glowColor+','+ .3*Math.exp(-age*3)+')');
    gradient.addColorStop(1,'rgba('+glowColor+',0)');
    ctx.fillStyle=gradient;
    ctx.fillRect(x-glow,y-glow,2*glow,2*glow);
    // Sample the same trajectory at successively earlier times for each trail.
    const coords=[];
    for(let j=0;j<=8;j++){
      const t=Math.max(0,age-j*.061);
      coords.push({r:size*(1-Math.exp(-1.92*t)),g:size*.112*t*t});
    }
    for(const s of f.rays) {
      if(age>s.life) continue;
      const opacity=Math.min(1,(s.life-age)*1.85);
      const shimmer=.52+.48*Math.sin(age*16+s.phase);
      const ax=x+s.dx*coords[0].r;
      const ay=y+s.dy*coords[0].r+coords[0].g;
      ctx.strokeStyle=ctx.fillStyle='rgb('+s.color+')';
      ctx.lineWidth=s.width;
      ctx.globalAlpha=opacity*(.55+shimmer*.45);
      ctx.fillRect(ax-1,ay-1,s.width*1.55,s.width*1.55);
      for(let j=1;j<coords.length;j++) {
        ctx.globalAlpha=opacity*(.9-j*.104)*(.55+.45*Math.cos(j*s.phase+age*12));
        const before=coords[j-1],after=coords[j];
        ctx.beginPath();
        ctx.moveTo(x+s.dx*before.r,y+s.dy*before.r+before.g);
        ctx.lineTo(x+s.dx*after.r,y+s.dy*after.r+after.g);
        ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
  function draw() {
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    for(const star of stars) {
      const shine=.5+.5*Math.cos(star.phase+clock*1.7);
      ctx.globalAlpha=.17+shine*.72;
      ctx.fillStyle='#ffda96';
      ctx.fillRect(star.x,star.y,star.r,star.r);
      if(star.r>1.4){
        const l=shine*3;
        ctx.fillRect(star.x-l,star.y,l*2+1,1);
        ctx.fillRect(star.x,star.y-l,1,l*2+1);
      }
    }
    ctx.globalAlpha=1;
    if(mode!=='letter'){
      if(useFireworks())for(const f of bursts)trace(f,clock);
      if(effect!=='fireworks')drift();
    }
  }
  let left=false;
  function loop(now) {
    frame=requestAnimationFrame(loop);
    if(now-previous<15) return;
    clock+=Math.min(.065,(now-previous)/1000);
    previous=now;
    if(useFireworks() && clock>=next && mode!=='letter'){
      const tall=w<h;
      const x=left?.1+Math.random()*.15:.75+Math.random()*.15;
      burst(w*x,h*(tall?.09+Math.random()*.15:.16+Math.random()*.28),
        Math.min(w*.20,h*.27)*(.58+Math.random()*.52),0,Math.floor(Math.random()*3));
      left=!left;
      next=clock+(mode==='end'?.42:.83)+Math.random()*.34;
    }
    bursts=bursts.filter(b=>clock-b.start<2.35);
    draw();
  }
  function run(){
    cancelAnimationFrame(frame);
    if(!document.hidden && !reduced.matches && mode!=='letter') frame=requestAnimationFrame(loop);
    else draw();
  }
  addEventListener('resize',reset);
  document.addEventListener('visibilitychange',run);
  reduced.addEventListener('change',run);
  document.addEventListener('pointerdown',e=>{
    if(!useFireworks()||mode==='letter'||reduced.matches||e.target.closest('button'))return;
    burst(e.clientX,e.clientY,Math.min(w*.15,h*.17),0,1,true);
  });
  return {configure(name){
    effect=name;
    reset();run();
  },show(state){
    mode=state;
    start=clock;
    if(state==='end'){
      reset();
      if(useFireworks()&&!reduced.matches){
        for(let j=0;j<7;j++){
          burst(w*(.1+Math.random()*.8),h*(.13+Math.random()*.43),Math.min(w*.21,h*.21),-j*.19,j%3,j===3);
        }
      }
    }else if(state==='cover')reset();
    run();
  }};
})();
