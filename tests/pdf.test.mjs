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
