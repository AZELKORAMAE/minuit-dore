const $ = selector => document.querySelector(selector);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = $('#sound');
const piano = $('#piano');
let muted=false;
const stop = () => piano.pause();
function play() {
  if (!document.hidden && !muted) piano.play().catch(updateSound);
}
function updateSound(){
  if(document.hidden)stop();
  sound.setAttribute('aria-pressed',String(!piano.paused));
  sound.setAttribute('aria-label',piano.paused ? 'Activer la musique' : 'Couper la musique');
}
piano.addEventListener('play',updateSound);
piano.addEventListener('pause',updateSound);
sound.onclick=()=>{
  muted=!piano.paused;
  if(muted)stop();
  else play();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
window.addEventListener('blur',stop);

const journey=$('#journey');
const paper=$('#paper');
const cover=$('#cover');
const reading=$('#reading');
const finale=$('#finale');

function focusOn(selector){
  window.scrollTo(0,0);
  $(selector).focus({preventScroll:true});
}

function setHeading() {
  const h=$('h1');
  h.style.fontSize='';
  const size=parseFloat(getComputedStyle(h).fontSize);
  if(h.offsetHeight>size*1.55)h.style.fontSize=Math.max(28,size*.75)+'px';
}

// Preview is local to the same-origin studio dialog. It never saves a letter,
// nor does it copy personal information into the preview URL.
function previewLetter(){
  return new Promise(resolve=>{
    function receive(event){
      if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='minuit-preview')return;
      removeEventListener('message',receive);
      resolve(event.data.card);
    }
    addEventListener('message',receive);
    parent.postMessage({type:'minuit-ready'},location.origin);
  });
}

async function setup(){
  const preview=window.parent!==window && location.hash==='#apercu';
  const card=await (preview?previewLetter():readLetter());
  const theme=themeOf(card);
  const original=theme===THEMES[ORIGINAL];
  const root=document.documentElement;
  const art=original && matchMedia('(max-aspect-ratio:1/1)').matches?'paris-tall':theme.art;
  const background=new Image();
  background.src='/assets/'+art+'.webp';
  const [parts]=await Promise.all([
    loadStationery(card),background.decode(),
    document.fonts.load('52px Vibes'),document.fonts.load('23px Cormorant'),document.fonts.load('16px Jost')
  ]);
  for(const [part,image] of Object.entries(parts)){
    root.style.setProperty('--'+part,'url("'+image.src+'")');
  }
  root.dataset.theme=card.theme ?? ORIGINAL;
  root.classList.toggle('light',Boolean(theme.light));
  root.style.setProperty('--ink',theme.ink);
  root.style.setProperty('--accent',theme.accent);
  root.style.setProperty('--letter-color',theme.paper);
  root.style.setProperty('--scene','url(/assets/'+theme.art+'.webp)');
  document.title='Minuit doré · '+occasion(card);
  $('.occasion span').textContent=occasion(card);
  $('h1').textContent=heading(card);
  $('#dear').textContent=(card.name || 'Mon amour')+',';
  $('#signature').textContent=card.from;
  $('#signoff').textContent=card.closing ?? theme.closing;
  $('#wish span').textContent=theme.wish;
  $('.congrats').textContent=theme.title;
  $('#toast h2').textContent=original ? card.year : card.name;
  $('.last').textContent=original ? 'Je t’aime, '+(card.name||theme.fallback)+'.' : theme.last;
  sky.configure(theme.effect);
  // Group the reveal on long letters to keep the animation smooth on mobile.
  const output=$('#words');
  const words=card.text.match(/\S+\s*|\s+/gu) ?? [];
  const group=Math.max(1,Math.ceil(words.length/240));
  const writing=Math.min(4.4,Math.max(.75,words.length*.054));
  paper.style.setProperty('--finish',(writing+.26)+'s');
  if (group>1) output.style.textWrap='wrap';
  const fragment=document.createDocumentFragment();
  for (let i=0;i<words.length;i+=group) {
    const ink=document.createElement('span');
    ink.style.setProperty('--delay',(.16+i/words.length*writing)+'s');
    ink.textContent=words.slice(i,i+group).join('');
    fragment.append(ink);
  }
  output.append(fragment);
  setHeading();
  window.addEventListener('resize',()=>{if(journey.dataset.state==='sealed')setHeading()});
  cover.removeAttribute('aria-busy');
  journey.classList.add('loaded');
  $('#open').disabled=false;
}

function calmSky(quiet){
  $('#sky').classList.toggle('quiet',quiet);
  $('#night').classList.toggle('dim',quiet);
}

async function startOpening(){
  if(journey.dataset.state!=='sealed')return;
  if(piano.paused)play();
  cover.inert=true;
  calmSky(true);
  try{
    await openStationery(journey,motion.matches);
  }catch{
    paper.classList.add('reread');
  }
  // Only retire the empty envelope once it has travelled below the viewport.
  // The article is already at its final, untransformed layout position.
  cover.hidden=true;
  journey.dataset.state='reading';
  reading.inert=false;
  sky.show('letter');
  focusOn('#paper');
}
$('#open').onclick=startOpening;

async function depart(element){
  if(motion.matches||!element.animate)return;
  element.inert=true;
  await element.animate([
    {opacity:1,transform:'none'},
    {opacity:0,transform:'translateY(-30px) scale(.96)'}
  ],{duration:390,easing:'cubic-bezier(.45,0,.6,1)'}).finished;
  element.inert=false;
}
function arrive(element){
  if(motion.matches||!element.animate)return Promise.resolve();
  return element.animate([
    {opacity:0,transform:'translateY(30px) scale(.95)'},
    {opacity:1,transform:'none'}
  ],{duration:640,easing:'cubic-bezier(.2,.72,.22,1)'}).finished;
}
$('#wish').onclick=async()=>{
  await depart(paper);
  journey.hidden=true;
  finale.hidden=false;
  calmSky(false);
  sky.show('end');
  focusOn('#toast');
};
$('#again').onclick=async()=>{
  await depart($('#toast'));
  finale.hidden=true;
  paper.classList.remove('writing');
  paper.classList.add('reread');
  journey.hidden=false;
  calmSky(true);
  sky.show('letter');
  focusOn('#paper');
  arrive(paper);
};
$('#replay').onclick=async()=>{
  await depart(paper);
  reading.inert=true;
  paper.classList.remove('writing','reread');
  journey.dataset.state='sealed';
  cover.hidden=false;
  cover.inert=true;
  setHeading();
  calmSky(false);
  sky.show('cover');
  window.scrollTo(0,0);
  await arrive($('#mail'));
  await startOpening();
};

setup().catch(()=>{
  $('.subject').hidden=true;
  cover.removeAttribute('aria-busy');
  $('#problem').hidden=false;
  $('#mail').hidden=true;
});
if(window.parent!==window && location.hash==='#apercu'){
  window.addEventListener('keydown',event=>{
    if(event.key==='Escape')parent.postMessage({type:'minuit-close'},location.origin);
  });
}
