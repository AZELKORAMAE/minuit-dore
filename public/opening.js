// Map the actual article's final layout into the envelope. Everything, including
// the back of the flap, is animated on the document timeline in the same scene.
function openingFrames(env,paper,viewportHeight){
  const x=env.left+env.width/2-paper.left-paper.width/2;
  const scale=.91*env.width/paper.width;
  const fold=Math.max(0,paper.height-env.height*.86/scale);
  const foldedHeight=(paper.height-fold)*scale;
  const inset=env.height*.07;
  const lift=Math.max(0,viewportHeight*.445-env.top);
  const pulled=Math.max(16,Math.min(viewportHeight*.27,env.top+lift-0.43*env.height));
  const clear=Math.max(env.top+lift,pulled+foldedHeight+26);
  const away=viewportHeight+env.height*.84;
  const ease='cubic-bezier(.38,0,.27,1)';
  function layer(offset,top,easing=ease){
    return {offset,transform:'translate3d(0,'+(top-env.top)+'px,0)',easing};
  }
  function sheet(offset,top,zoom,cut,dx,easing=ease){
    return {offset,transform:'translate3d('+dx+'px,'+(top-paper.top)+'px,0) scale('+zoom+')',
      clipPath:'inset(0px 0px '+cut+'px 0px round 5px)',easing};
  }
  return {
    layers:[
      layer(0,env.top),layer(.09,env.top),layer(.39,env.top+lift),
      layer(.66,clear,'cubic-bezier(.51,0,.42,1)'),layer(1,away)
    ],
    sheet:[
      sheet(0,env.top+inset,scale,fold,x),sheet(.09,env.top+inset,scale,fold,x),
      sheet(.39,env.top+lift+inset,scale,fold,x,'cubic-bezier(.44,0,.26,1)'),
      sheet(.66,pulled,scale,fold,x,'cubic-bezier(.34,0,.18,1)'),
      sheet(1,paper.top,1,0,0)
    ],
    foldedRatio:(paper.height-fold)/paper.height
  };
}

function openStationery(journey,reduce){
  const find=selector=>journey.querySelector(selector);
  const paper=find('#paper');
  const env=find('#envelope').getBoundingClientRect();
  const rect=paper.getBoundingClientRect();
  const height=journey.clientHeight;
  const frames=openingFrames(env,rect,height);
  const duration=2940;
  const animations=[];
  const sparks=find('.sparks');
  journey.dataset.state='opening';
  if(reduce||!paper.animate){
    paper.classList.add('reread');
    return Promise.resolve();
  }
  function track(element,keys,begin=0,end=1,easing='linear'){
    const anim=element.animate(keys,{
      duration:(end-begin)*duration,delay:begin*duration,fill:'both',easing
    });
    animations.push(anim);
    return anim;
  }
  const soft='cubic-bezier(.24,.67,.24,1)';
  track(find('.subject'),[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-38px) scale(.97)'}],0,.22,soft);
  track(find('#open'),[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(25px)'}],0,.16,soft);
  track(find('.seal'),[
    {transform:'scale(1) rotate(0)',opacity:1},
    {offset:.24,transform:'scale(.945) rotate(-4deg)',opacity:1},
    {offset:.66,transform:'translateY(-5%) scale(1.21) rotate(5deg)',opacity:1},
    {transform:'translateY(-19%) scale(1.42) rotate(12deg)',opacity:0}
  ],0,.17);
  for(let i=0;i<22;i++){
    const spark=document.createElement('i');
    sparks.append(spark);
    const angle=i*2.4;
    const radius=env.width*(.14+(i%6)*.044);
    const tx=Math.cos(angle)*radius,ty=Math.sin(angle)*radius-18;
    track(spark,[
      {opacity:0,transform:'scale(.08)'},
      {offset:.33,opacity:1,transform:'translate('+tx*.64+'px,'+ty*.64+'px) rotate(25deg) scale(1)'},
      {opacity:0,transform:'translate('+tx+'px,'+(ty+18)+'px) rotate(75deg) scale(.23)'}
    ],.085+(i%5)*.009,.32+(i%4)*.04,soft);
  }

  // Keep foreground, backing, and hinge locked together. The hinge moves
  // behind the letter only at the instant its edge faces the viewer.
  for(const layer of journey.querySelectorAll('.layer'))track(layer,frames.layers);
  const hinge=find('.hinge');
  const flip=degrees=>'perspective('+Math.round(env.width*2.8)+'px) rotateX('+degrees+'deg)';
  track(hinge,[
    {transform:flip(0),easing:'cubic-bezier(.48,0,.71,.56)'},
    {offset:.48,transform:flip(90),easing:'cubic-bezier(.25,.44,.39,1)'},
    {offset:.9,transform:flip(181),easing:'ease-in-out'},
    {transform:flip(177)}
  ],.135,.435);
  track(find('.flap'),[{zIndex:4,offset:0},{zIndex:4,offset:.2789},{zIndex:1,offset:.279},{zIndex:1,offset:1}]);
  track(paper,frames.sheet);
  track(paper,[{zIndex:2,offset:0},{zIndex:2,offset:.6599},{zIndex:6,offset:.66},{zIndex:6,offset:1}]);
  track(find('.fold'),[
    {transform:'scaleY('+frames.foldedRatio+')',opacity:1},
    {transform:'scaleY(1)',opacity:0}
  ],.66,1,'cubic-bezier(.34,0,.18,1)');
  const salutation=track(find('#dear'),[
    {opacity:0,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0 -4% 0 -4%)'}
  ],.48,.805,soft);
  salutation.finished.then(()=>paper.classList.add('writing'));
  const resize=()=>{
    if(Math.abs(journey.clientHeight-height)>10 || Math.abs(paper.offsetWidth-rect.width)>2){
      for(const anim of animations)anim.finish();
    }
  };
  window.addEventListener('resize',resize);
  return Promise.all(animations.map(a=>a.finished)).then(()=>{
    window.removeEventListener('resize',resize);
    sparks.replaceChildren();
    for(const a of animations)a.cancel();
  });
}
