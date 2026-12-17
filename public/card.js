// The URL fragment is read only on the recipient's device.
const YEAR = '2027';
const LETTER = `Quand j’ai choisi ce bijou en or, je t’ai imaginée en train d’ouvrir l’écrin. J’ai même souri tout seul dans la boutique.

Ce que j’aime le plus, c’est quand tu commences à rire avant d’avoir fini de raconter ton histoire. Alors, pour cette nouvelle année, je nous souhaite des milliers de ces petits moments où il n’y a que toi et moi.

Et chaque fois que tu porteras ce bijou, souviens-toi de ce que je te dirais à minuit, tout bas, à l’oreille.`;

// A missing theme identifies both earlier editions of the New Year card.
const ORIGINAL = 'nouvel-an';
const THEMES = {
  anniversaire: {
    label:'Anniversaire', occasion:'Joyeux anniversaire', art:'anniversaire',
    nameLabel:'Prénom ou nom', example:'Leïla', intro:'Pour toi,', fallback:'toi',
    closing:'Je t’embrasse.', wish:'Faire un vœu',
    title:'Joyeux anniversaire', last:'Que ton vœu se réalise !',
    ink:'#571730', accent:'#ffdcaa', paper:'#ffeedf', effect:'confetti',
    text:`Aujourd’hui, j’aimerais pouvoir garder un instant en photo. Celui où tu fermes les yeux, juste avant de souffler tes bougies, avec ce petit sourire qui garde ton vœu secret.

Pour cette nouvelle année de ta vie, je te souhaite des matins où tu as hâte de te lever et des soirées où tu oublies de regarder l’heure.

Et si je pouvais faire un vœu moi aussi, ce serait de partager encore beaucoup de ces moments avec toi.`
  },
  diplome: {
    label:'Diplôme', occasion:'Remise de diplôme', art:'diplome',
    nameLabel:'Prénom ou nom', example:'Yassine', intro:'Pour toi,', fallback:'toi',
    closing:'Avec toute ma fierté,', wish:'Fêter ma réussite',
    title:'Félicitations', last:'Ce diplôme, tu l’as mérité !',
    ink:'#0a4435', accent:'#ffda8d', paper:'#fff4dd', effect:'caps',
    text:`Je repense aux soirs où tu me disais « encore une page » et où la lumière restait allumée bien après minuit. Aujourd’hui, tu tiens enfin ton diplôme entre les mains.

Ce que j’admire le plus, c’est ta façon de recommencer le lendemain, même quand la veille avait été difficile.

Prends le temps de savourer ta victoire. J’ai tellement hâte de voir ce que tu vas faire de tout ce que tu as appris.`
  },
  naissance: {
    label:'Naissance', occasion:'Heureuse naissance', art:'naissance',
    nameLabel:'Prénom(s) des parents', example:'Inès et Adam', intro:'Pour vous,', fallback:'vous',
    closing:'Avec tendresse,', wish:'Découvrir la surprise',
    title:'Félicitations', last:'Bienvenue à votre petit trésor !',
    ink:'#234963', accent:'#71501e', paper:'#203f59', effect:'stars', light:true,
    text:`Quelle joie d’apprendre la naissance de votre bébé ! Il suffit de dix petits doigts pour que deux mains paraissent soudain immenses.

Je vous souhaite de garder en mémoire le poids de cette petite tête au creux de votre épaule, le tout premier sourire et le son de vos voix quand vous racontez la même histoire pour la centième fois.

Que votre maison se remplisse de rires et de chansons douces.`
  },
  mariage: {
    label:'Mariage', occasion:'Vive les mariés', art:'mariage',
    nameLabel:'Prénoms des mariés', example:'Lina et Sami', intro:'Pour vous,', fallback:'vous',
    closing:'Tous mes vœux de bonheur,', wish:'Célébrer notre union',
    title:'Félicitations', last:'À votre bonheur, aujourd’hui et toujours.',
    ink:'#6c303a', accent:'#84572e', paper:'#632c39', effect:'petals', light:true,
    text:`Il y aura les belles photos de cette journée, les fleurs et la musique. Moi, je garderai en tête cette façon que vous avez de vous chercher du regard quand il y a du monde autour de vous.

Je vous souhaite de garder cette complicité toute votre vie, des grands départs en voyage aux dimanches où le café refroidit parce que vous avez trop de choses à vous raconter.

Félicitations pour votre mariage !`
  },
  [ORIGINAL]: {
    label:'Nouvel An', occasion:'Nouvel An', art:'paris',
    nameLabel:'Prénom ou nom', example:'Leïla', intro:'Pour toi,', fallback:'mon amour',
    closing:'Je t’aime.', wish:'Faire un vœu', title:'Bonne année',
    ink:'#0a1830', accent:'#ffdb92', paper:'#fff3d9', effect:'fireworks', text:LETTER
  }
};

function themeOf(card) {
  return THEMES[card.theme ?? ORIGINAL];
}
function occasion(card) {
  const theme=themeOf(card);
  return theme.effect==='fireworks' ? theme.occasion+' '+card.year : theme.occasion;
}
function heading(card) {
  const theme=themeOf(card);
  return card.name ? theme.intro+' '+card.name : theme.intro+' '+theme.fallback;
}

function validLetter(card) {
  return card && typeof card.name === 'string' && card.name.trim() && card.name.length <= 36
    && typeof card.from === 'string' && card.from.length <= 36
    && (card.theme === undefined || (typeof card.theme === 'string' && Object.hasOwn(THEMES,card.theme)))
    && (card.closing === undefined || (typeof card.closing === 'string' && card.closing.length <= 60))
    && ((card.theme ?? ORIGINAL) !== ORIGINAL || (typeof card.year === 'string' && /^20\d\d$/.test(card.year)))
    && typeof card.text === 'string' && !!card.text.trim();
}

const STORE_LETTERS = false;
// Work in blocks so long messages don't exceed the argument limit of fromCharCode.
function encode64(bytes) {
  let binary='';
  for (let i=0; i<bytes.length; i+=16384) {
    binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  }
  return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
const decode64 = value => Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));

// Bound expansion of untrusted compressed fragments. Larger originals use raw mode.
const inflateBudget = 16 * 1024 * 1024;
async function inflateLetter(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  let size=0;
  const checked=stream.pipeThrough(new TransformStream({
    transform(chunk,controller) {
      size+=chunk.byteLength;
      if (size>inflateBudget) throw Error('Invalid compressed data');
      controller.enqueue(chunk);
    }
  }));
  return new Response(checked).arrayBuffer();
}

async function letterURL(card) {
  if (!validLetter(card)) throw Error('Invalid letter');
  const key = await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']);
  const secret = new Uint8Array(await crypto.subtle.exportKey('raw',key));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  let plaintext = new TextEncoder().encode(JSON.stringify(card));
  const cipher = {name:'AES-GCM',iv};
  let slug, mode = 'r';
  if (!STORE_LETTERS) {
    // Independent of the hosting account. Bind the URL path to the ciphertext.
    slug = crypto.randomUUID().replaceAll('-','');
    if (plaintext.byteLength<=inflateBudget && typeof CompressionStream !== 'undefined') {
      const stream = new Blob([plaintext]).stream().pipeThrough(new CompressionStream('deflate'));
      const packed = new Uint8Array(await new Response(stream).arrayBuffer());
      if (packed.length < plaintext.length) {
        mode = 'z';
        plaintext = packed;
      }
    }
    cipher.additionalData = new TextEncoder().encode(slug+mode);
  }
  const encrypted = await crypto.subtle.encrypt(cipher,key,plaintext);
  const body = new Blob([iv,encrypted]);
  let fragment = encode64(secret);
  if (STORE_LETTERS) {
    const response = await fetch('/api/lettres',{
      method:'POST', headers:{'Content-Type':'application/octet-stream'},
      body, signal:AbortSignal.timeout(20000)
    });
    if (response.status===413) throw Error('Payload too large');
    if (!response.ok) throw Error('Unable to save letter');
    slug = (await response.json()).slug;
    if (!/^[0-9a-f]{32}$/.test(slug)) throw Error('Invalid link');
  } else {
    fragment += '.'+mode+encode64(new Uint8Array(await body.arrayBuffer()));
  }
  const url = new URL('/lettre/'+slug,location.origin);
  url.hash = fragment;
  return url.href;
}

async function readLetter() {
  if (!location.pathname.startsWith('/lettre/')) return readOriginalLetter();
  const slug = /^\/lettre\/([a-f0-9]{32})\/?$/.exec(location.pathname)?.[1];
  const match = /^#([A-Za-z0-9_-]{43})(?:\.([zr])([A-Za-z0-9_-]{38,}))?$/.exec(location.hash);
  if (!slug || !match) throw Error('Incomplete link');
  const [,secret,mode,embedded] = match;
  const key = await crypto.subtle.importKey('raw',decode64(secret),'AES-GCM',false,['decrypt']);
  let data;
  if (embedded) {
    data = decode64(embedded);
  } else {
    const response = await fetch('/api/lettres?slug='+slug, {signal:AbortSignal.timeout(20000)});
    if (!response.ok) throw Error('Missing letter');
    data = new Uint8Array(await response.arrayBuffer());
  }
  const cipher = {name:'AES-GCM',iv:data.slice(0,12)};
  if (embedded) cipher.additionalData = new TextEncoder().encode(slug+mode);
  const plain = await crypto.subtle.decrypt(cipher,key,data.slice(12));
  const card = JSON.parse(new TextDecoder().decode(mode==='z' ? await inflateLetter(plain) : plain));
  if (!validLetter(card)) throw Error('Invalid letter');
  return card;
}

// Preserve printed cards from the first edition, including compressed custom letters.
async function readOriginalLetter() {
  const args = new URLSearchParams(location.hash.slice(1));
  const name = args.get('pour')?.trim().slice(0,36) || '';
  const from = args.get('de')?.trim().slice(0,36) || '';
  const year = /^20\d\d$/.test(args.get('an')) ? args.get('an') : YEAR;
  let text = args.get('lettre')?.trim() || LETTER;
  if (args.has('z')) {
    text = new TextDecoder().decode(await inflateLetter(decode64(args.get('z'))));
    if (!text.trim()) throw Error('Empty message');
  }
  return {name,from,year,text};
}

// The studio thumbnail and the recipient's moving envelope use the same layers.
async function loadStationery(card){
  const theme=card.theme ?? ORIGINAL;
  const parts={};
  await Promise.all(['pocket','lid','seal'].map(async part=>{
    const image=new Image();
    image.src='/assets/poste/'+theme+'-'+part+'.webp';
    await image.decode();
    parts[part]=image;
  }));
  return parts;
}
