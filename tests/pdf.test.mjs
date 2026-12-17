import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const origin = 'https://cartes-test.vercel.app';
const script = await readFile('public/card.js','utf8');
const studio = await readFile('public/admin/studio.js','utf8');
const qr = await readFile('public/admin/qr.js','utf8');
const createPdf = new Function(studio.slice(0,studio.indexOf('const $ ='))+';return makePdf')();
const encode = new Function(qr+';return qrcode;')();
const {THEMES,letterURL} = new Function('location',script+';return {THEMES,letterURL}')(new URL(origin+'/admin'));

test('All five autonomous links fit their QR code and fill the clickable PDF annotation',async()=>{
  for (const [theme,settings] of Object.entries(THEMES)) {
    const card={theme,name:settings.example,from:'Amine',text:settings.text,closing:settings.closing};
    if(theme==='nouvel-an') card.year='2027';
    const url=await letterURL(card);
    assert.equal(new URL(url).origin, origin);
    const qr=encode(0,'M');
    qr.addData(url,'Byte');
    qr.make();
    assert.ok(Math.floor(638/(qr.getModuleCount()+8))>=5);
    const pdf=Buffer.concat(createPdf(new Uint8Array([0xff,0xd8,0xff,0xd9]),url)).toString('latin1');
    assert.ok(pdf.includes('/URI ('+url+')'));
    assert.ok(pdf.includes('/Rect [0 0 240.945 155.906]'));
    const {readLetter}=new Function('location',script+';return {readLetter}')(new URL(url));
    assert.deepEqual(await readLetter(),card);
  }
});

test('A long letter generates either a scannable QR or a clickable digital envelope, with the full URL',async()=>{
  const ctx=new Proxy({measureText:()=>({width:35})},{get:(obj,key)=>obj[key]??(()=>{})});
  const paint=new Function('ctx','qrcode','image','stationery',script+'\n'+studio.slice(studio.indexOf('function line('),studio.indexOf('function formData('))+';return paint')(ctx,encode,{},{});
  for(const [text,hasQR] of [
    ['Je te souhaite une année remplie de beaux voyages. '.repeat(90),true],
    [Array.from({length:900},()=>crypto.randomUUID()).join(' '),false],
  ]){
    const card={theme:'anniversaire',name:'Leïla',from:'Ali',text};
    const url=await letterURL(card);
    assert.equal(paint(card,url),hasQR);
    const pdf=Buffer.concat(createPdf(new Uint8Array([255,216,255,217]),url)).toString('latin1');
    assert.ok(pdf.includes('/URI ('+url+')'));
    const {readLetter}=new Function('location',script+';return {readLetter}')(new URL(url));
    assert.deepEqual(await readLetter(),card);
  }
});
