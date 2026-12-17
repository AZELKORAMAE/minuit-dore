function makePdf(jpeg, url) {
  const chunks = [];
  const offsets = [0];
  const encoder = new TextEncoder();
  let length = 0;
  function append(data) {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    length += bytes.byteLength;
    chunks.push(bytes);
  }
  function object(number, body, stream) {
    offsets[number] = length;
    append(number + ' 0 obj\n<< ' + body);
    if (stream) {
      append(' /Length ' + stream.byteLength + ' >>\nstream\n');
      append(stream);
      append('\nendstream');
    } else {
      append(' >>');
    }
    append('\nendobj\n');
  }
  append('%PDF-1.4\n%âãÏÓ\n');
  object(1, '/Type /Catalog /Pages 2 0 R');
  object(2, '/Type /Pages /Kids [3 0 R] /Count 1');
  object(3, '/Type /Page /Parent 2 0 R /MediaBox [0 0 240.945 155.906] /Resources << /XObject << /Gift 4 0 R >> >> /Contents 5 0 R /Annots [6 0 R]');
  object(4, '/Type /XObject /Subtype /Image /Width 1700 /Height 1100 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', jpeg);
  object(5, '', encoder.encode('q 240.945 0 0 155.906 0 0 cm /Gift Do Q'));
  object(6, '/Type /Annot /Subtype /Link /Rect [0 0 240.945 155.906] /Border [0 0 0] /Contents (Minuit dore - Ouvrir la lettre) /A << /S /URI /URI (' + url + ') >>');
  const start = length;
  append('xref\n0 7\n0000000000 65535 f \n');
  for (const offset of offsets.slice(1)) append(String(offset).padStart(10, '0') + ' 00000 n \n');
  append('trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
  return chunks;
}

const $ = selector => document.querySelector(selector);
const canvas=$('canvas');
const ctx=canvas.getContext('2d');
let image;
const statusLine=$('#status');
const form=$('form');
const download=$('#download');
const share=$('#share');
const copy=$('#copy');
const see=$('#see');
const generate=$('#generate');
let stationery;
const preview=$('#preview');
const screenDialog=$('#screen');
let busy=false;
let pdf, ready=false;
const drafts=new Map();
let active;
const commonAssets=Promise.all([document.fonts.load('48px Jost'),document.fonts.load('145px Vibes')]);

function line(text,x,y,font,size,color,width,tracking=0){
  ctx.font=size+'px '+font;
  ctx.letterSpacing=tracking+'px';
  const length=ctx.measureText(text).width;
  if(length>width)ctx.font=Math.floor(size*width/length)+'px '+font;
  ctx.fillStyle=color;
  ctx.fillText(text,x,y,width);
}
function paint(data,url){
  ctx.drawImage(image,0,0,1700,1100);
  const theme=themeOf(data);
  const original=theme===THEMES[ORIGINAL];
  if(original){
    ctx.fillStyle='#04102d59';
    ctx.fillRect(0,0,1700,1100);
  }
  ctx.strokeStyle=theme.light?'#ac7e47':'#e4b96a';
  ctx.lineWidth=3;
  ctx.strokeRect(33,33,1634,1034);
  ctx.textBaseline='middle';
  ctx.textAlign='center';
  // Reserve a larger print area for dense codes. At 200 dpi each 5px module
  // on this 1700px canvas occupies about two printer dots.
  let qr;
  if (url && url.length<=2953) {
    qr=qrcode(0,url.length>1280?'L':'M');
    qr.addData(url,'Byte');
    qr.make();
  }
  const count=qr?.getModuleCount() ?? 0;
  const cell=Math.max(5,Math.floor(638/(count+8)));
  const side=qr ? Math.max(646,(count+8)*cell+8) : 646;
  const left=side===646 ? 957 : 1620-side;
  const x=side===646 ? (original?495:545) : (left+47)/2;
  const space=left-126;
  const y=({diplome:-60,naissance:-48})[data.theme] ?? 0;
  const name=data.name || (original?theme.fallback:theme.example);
  line(occasion(data).toUpperCase(),x,226+y,'Jost',43,theme.accent,Math.min(space,original?720:670),original?9:6);
  line(theme.intro,x,405+y,'Vibes',149,theme.paper,Math.min(space,700));
  const width=data.theme==='naissance'?660:original?799:718;
  line(name,x,586+y,'Vibes',168,theme.paper,Math.min(space,width));
  // Gold heart and two fine rules below the recipient's name.
  ctx.save();
  ctx.translate(x,original?746:740+y);
  ctx.lineWidth=3;
  ctx.beginPath();
  ctx.moveTo(-170,0);ctx.lineTo(-45,0);
  ctx.moveTo(45,0);ctx.lineTo(170,0);
  ctx.moveTo(0,21);
  ctx.bezierCurveTo(-59,-21,-12,-37,0,-12);
  ctx.bezierCurveTo(12,-37,59,-21,0,21);
  ctx.stroke();
  ctx.restore();

  // A single version-40 QR at level L holds at most 2,953 ASCII bytes.
  // Keep the complete, clickable letter on a digital card when it won't fit.
  if (!qr) {
    ctx.save();
    ctx.translate(930,342);
    ctx.scale(680/1200,680/1200);
    ctx.fillStyle=theme.ink;
    ctx.shadowColor='#1f100f55';
    ctx.shadowBlur=25;
    ctx.shadowOffsetY=19;
    ctx.fillRect(0,0,1200,720);
    ctx.shadowColor='transparent';
    ctx.drawImage(stationery.pocket,0,0);
    ctx.shadowColor='#24101588';
    ctx.shadowBlur=6;
    ctx.shadowOffsetY=5;
    ctx.drawImage(stationery.lid,0,0);
    ctx.drawImage(stationery.seal,450,259,300,300);
    ctx.restore();
    if (url) line('Ouvrir la lettre',1270,826,'Jost',44,theme.paper,620,2);
    return false;
  }
  const start=Math.round(left+(side-count*cell)/2);
  const top=550-Math.floor(count*cell/2);
  ctx.fillStyle='white';
  ctx.beginPath();
  ctx.roundRect(left,550-side/2,side,side,29);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle='#06122b';
  for(let y=0;y<count;y++)for(let x=0;x<count;x++){
    if(qr.isDark(y,x))ctx.fillRect(start+x*cell,top+y*cell,cell,cell);
  }
  return true;
}
function formData(){
  const card={theme:active};
  for(const key of ['name','from','text','closing'])card[key]=$('#'+key).value.trim();
  if(active===ORIGINAL)card.year=$('#year').value;
  return card;
}

function resetResult(){
  pdf=null;
  copy.hidden=download.hidden=share.hidden=see.hidden=true;
  see.removeAttribute('href');
  generate.textContent='Générer le PDF';
}

function update(){
  resetResult();
  const data=formData();
  $('#name').setCustomValidity(data.name?'':'Indiquez au moins un prénom ou un nom.');
  $('#text').setCustomValidity(data.text?'':'Écrivez votre message.');
  const count=data.text.match(/\S+/gu)?.length ?? 0;
  $('#count').value=count.toLocaleString('fr-FR')+(count>1?' mots':' mot');
  if(!ready)return;
  paint({...data,year:/^20\d\d$/.test(data.year)?data.year:YEAR});
  statusLine.textContent=STORE_LETTERS || data.text.length<1200
    ? 'Le QR code apparaîtra à la génération du PDF.'
    : 'La lettre sera conservée en entier. Si le lien dépasse la capacité du QR code, le PDF restera cliquable.';
}

function restoreText(){
  $('#text').value=THEMES[active].text;
  $('#closing').value=THEMES[active].closing;
  update();
}

async function selectTheme(key){
  if(busy || key===active)return;
  // Keep each draft in this tab only. Switching themes never sends the draft to the server.
  if(active){
    drafts.set(active,Object.fromEntries(['name','from','year','text','closing'].map(id=>[id,$('#'+id).value])));
  }
  active=key;
  const theme=THEMES[key];
  const values=drafts.get(key) ?? {name:'',from:'',year:YEAR,text:theme.text,closing:theme.closing};
  for(const [id,value] of Object.entries(values))$('#'+id).value=value;
  $('#nameLabel').textContent=theme.nameLabel;
  $('#name').placeholder='Ex. '+theme.example;
  $('#yearBox').hidden=$('#year').disabled=key!==ORIGINAL;
  document.documentElement.style.setProperty('--ink',theme.ink);
  canvas.setAttribute('aria-label','Aperçu de la carte · '+theme.label);
  ready=false;
  preview.disabled=generate.disabled=true;
  update();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  statusLine.textContent='Préparation de la carte…';
  const nextImage=new Image();
  image=nextImage;
  nextImage.src='/assets/'+theme.art+'.webp';
  try{
    const [layers]=await Promise.all([loadStationery({theme:key}),nextImage.decode(),commonAssets]);
    if(nextImage!==image)return;
    stationery=layers;
    ready=true;
    preview.disabled=generate.disabled=false;
    update();
  }catch{
    if(nextImage===image)statusLine.textContent='Rechargez la page pour préparer la carte.';
  }
}

form.oninput=event=>{
  if(event.target.name==='theme')selectTheme(event.target.value);
  else update();
};
$('#original').onclick=restoreText;
form.onsubmit=async event=>{
  event.preventDefault();
  if(!ready||busy||!form.reportValidity())return;
  const data=formData();
  if(!validLetter(data))return;
  busy=true;
  for(const el of form.elements)el.disabled=true;
  resetResult();
  statusLine.textContent='Création de votre lien unique…';
  generate.textContent='Génération en cours…';
  try{
    const url=await letterURL(data);
    const hasQr=paint(data,url);
    const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.97));
    const bytes=await jpeg.arrayBuffer();
    const fileName=data.name.replace(/[^\p{L}\p{M}\d]+/gu,'-');
    const id=new URL(url).pathname.split('/').pop().slice(0,8);
    pdf=new File(makePdf(bytes,url),'Minuit-'+data.theme+'-'+fileName+'-'+id+'.pdf',{type:'application/pdf'});
    share.hidden=!(navigator.share&&navigator.canShare?.({files:[pdf]}));
    see.href=url;
    copy.hidden=download.hidden=see.hidden=false;
    generate.textContent='Générer un autre PDF';
    statusLine.textContent=hasQr
      ? 'Votre carte est prête. Vérifiez la lettre et le QR code avant d’imprimer.'
      : 'PDF numérique sans QR code. Touchez l’enveloppe pour lire la lettre complète. Pour imprimer avec un QR code, activez Vercel Blob.';
  }catch(error){
    resetResult();
    paint(data);
    statusLine.textContent=error.message==='Payload too large'
      ? 'Le fichier dépasse la capacité de transfert de Vercel. Votre texte reste dans le formulaire.'
      : 'La carte n’a pas pu être créée. Vérifiez votre connexion et réessayez.';
  }finally{
    busy=false;
    for(const el of form.elements)el.disabled=false;
    $('#year').disabled=active!==ORIGINAL;
  }
  if(pdf)download.click();
};
download.onclick=()=>{
  if(!pdf)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(pdf);a.download=pdf.name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
};
share.onclick=async()=>{
  try{await navigator.share({files:[pdf]})}
  catch(error){if(error.name!=='AbortError')statusLine.textContent='Téléchargez le PDF pour le joindre à votre message.'}
};
copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(see.href);statusLine.textContent='Lien de la lettre copié.'}
  catch{statusLine.textContent=see.href}
};
const choices=$('.themes');
for(const [key,theme] of Object.entries(THEMES)){
  const label=document.createElement('label');
  const input=document.createElement('input');
  input.type='radio';
  input.name='theme';
  input.value=key;
  input.checked=key==='anniversaire';
  const caption=document.createElement('span');
  caption.textContent=theme.label;
  caption.style.setProperty('--photo','url(/assets/'+theme.art+'.webp)');
  caption.append(document.createElement('i'));
  label.append(input,caption);
  choices.append(label);
}
selectTheme(form.elements.theme.value);

// Preview the same experience in a temporary dialog without creating a saved letter.
let demo,previewData;
preview.onclick=()=>{
  if(!ready||busy||screenDialog.open)return;
  const data=formData();
  const theme=themeOf(data);
  if(!$('#year').reportValidity())return;
  previewData={...data,name:data.name||theme.example,text:data.text||theme.text};
  if(!validLetter(previewData))return;
  demo=document.createElement('iframe');
  demo.title='Lettre animée · '+theme.label;
  demo.src='/#apercu';
  screenDialog.append(demo);
  screenDialog.showModal();
};
window.addEventListener('message',event=>{
  if(!demo||event.origin!==location.origin||event.source!==demo.contentWindow)return;
  if(event.data?.type==='minuit-ready'){
    demo.contentWindow.postMessage({type:'minuit-preview',card:previewData},location.origin);
  }
  if(event.data?.type==='minuit-close')screenDialog.close();
});
$('#dismiss').onclick=()=>screenDialog.close();
screenDialog.onclose=()=>{
  demo?.remove();
  demo=previewData=null;
  preview.focus({preventScroll:true});
};
