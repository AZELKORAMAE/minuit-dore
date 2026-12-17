import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import {hasStore,letterHandler} from '../lib/storage.js';
import productionApi from '../api/lettres.js';

const origin='https://demo-cartes.vercel.app';
const card={name:'Leïla',from:'Mehdi',year:'2028',text:'Bonne année, mon amour !\nJe t’aime. ✨ أحبك'};
const source=await readFile('public/card.js','utf8');

const client=(url,send,stored)=>new Function('location','fetch',
  source.replace('const STORE_LETTERS = false;', 'const STORE_LETTERS = '+stored+';')+
  '\nreturn {letterURL,readLetter}')(new URL(url,origin),send);

function setup(){
  const files=new Map();
  const handle=letterHandler({
    async put(key,value,options) {
      assert.equal(options.allowOverwrite,false);
      assert.equal(options.access,'private');
      assert.equal(options.addRandomSuffix,false);
      assert(!files.has(key));
      files.set(key,value);
    },
    async get(key,options) {
      assert.equal(options.access,'private');
      return files.has(key)?{statusCode:200,stream:new Blob([files.get(key)]).stream()}:null;
    }
  });
  async function send(url,options){
    const request=new Request(new URL(url,origin),options);
    const path=new URL(request.url);
    assert.equal(path.pathname,'/api/lettres');
    assert.equal(path.hash,'');
    const req={method:request.method,headers:Object.fromEntries(request.headers),
      query:Object.fromEntries(path.searchParams),body:Buffer.from(await request.arrayBuffer())};
    const headers = new Headers();
    return handle(req,{
      setHeader:(name,value)=>headers.set(name,value),
      status(status){this.statusCode=status;return this},
      json(data){return Response.json(data,{status:this.statusCode,headers})},
      end(data){return new Response(data,{status:this.statusCode,headers})}
    });
  }
  return {send,files,api:url=>client(url,send,true)};
}

test('No storage needed on first import. Self-contained letters survive a storage upgrade',async()=>{
  assert.equal(typeof productionApi,'function');
  assert.equal(hasStore({}),false);
  assert.equal(hasStore({BLOB_STORE_ID:'demo'}),true);
  assert.equal(hasStore({BLOB_READ_WRITE_TOKEN:'demo'}),true);
  const offline=()=>assert.fail('Unexpected network request');
  const studio=client('/admin',offline,false);
  const {THEMES}=new Function(source+';return {THEMES}')();
  for(const [theme,t] of Object.entries(THEMES)){
    const input={...card,theme,text:t.text,closing:t.closing};
    const first=new URL(await studio.letterURL(input));
    const second=new URL(await studio.letterURL(input));
    assert.equal(first.origin,origin);
    assert.match(first.pathname,/^\/lettre\/[a-f0-9]{32}$/);
    assert.notEqual(first.pathname,second.pathname);
    assert.notEqual(first.hash,second.hash);
    assert(!first.href.includes('Mehdi'));
    assert.deepEqual(await client(first,offline,false).readLetter(),input);
    assert.deepEqual(await client(first,offline,true).readLetter(),input);
    await assert.rejects(client(second.pathname+first.hash,offline,false).readLetter());
    await assert.rejects(client(first.pathname,offline,false).readLetter());
  }
});

test('Two submissions create separate immutable links that work on another device',async()=>{
  const {files,api,send}=setup();
  const studio=api('/admin/');
  const first=await studio.letterURL(card);
  const second=await studio.letterURL(card);
  const updated={...card,from:'Samir',name:'Nour',text:'أهلاً بك في هذا اليوم الجميل. '.repeat(240)};
  const third=await studio.letterURL(updated);
  assert.equal(files.size,3);
  assert.notEqual(new URL(first).pathname,new URL(second).pathname);
  assert.notEqual(new URL(first).hash,new URL(second).hash);
  assert.match(first,/\/lettre\/[0-9a-f]{32}#[\w-]{43}$/);
  for(const data of files.values())assert(!Buffer.from(data).includes('Mehdi'));
  assert.deepEqual(await api(first).readLetter(),card);
  assert.deepEqual(await api(second).readLetter(),card);
  assert.deepEqual(await api(third).readLetter(),updated);
  assert.equal(new URL(first).origin,origin);
  await assert.rejects(api(new URL(first).pathname).readLetter());
  await assert.rejects(api(new URL(first).pathname+new URL(second).hash).readLetter());
  await assert.rejects(api('/lettre/'+'a'.repeat(32)+new URL(first).hash).readLetter());
  await assert.rejects(studio.letterURL({...card,name:'    '}));
  assert.equal(files.size,3);
});

test('Old QR codes still work, with or without compression',async()=>{
  const {api}=setup();
  const before='/#pour=Le%C3%AFla&de=Mehdi&an=2028&';
  const zip=deflateSync(card.text).toString('base64url');
  assert.deepEqual(await api(before+'z='+zip).readLetter(),card);
  assert.deepEqual(await api(before+'lettre='+encodeURIComponent(card.text)).readLetter(),card);
  assert.equal((await api('/').readLetter()).year,'2027');
});

test('Only expected uploads are accepted. No listing or updates',async()=>{
  const {send,files}=setup();
  const create=(body,headers={})=>send('/api/lettres',{method:'POST',body,headers:{'Content-Type':'application/octet-stream',...headers}});
  assert.equal((await create(new Uint8Array(1))).status,400);
  assert.equal((await create(new Uint8Array(4_500_001))).status,413);
  assert.equal((await create(new Uint8Array(150),{'Sec-Fetch-Site':'cross-site'})).status,403);
  assert.equal((await create('text',{'Content-Type':'text/plain'})).status,415);
  assert.equal((await send('/api/lettres')).status,405);
  assert.equal((await send('/api/lettres?slug='+'1'.repeat(32),{method:'PUT'})).status,405);
  assert.equal(files.size,0);
});

test('Vercel routes and static files',async()=>{
  const config=JSON.parse(await readFile('vercel.json','utf8'));
  assert.equal(config.outputDirectory,'dist');
  assert.deepEqual(config.rewrites,[
    {source:'/admin',destination:'/admin/index.html'},
    {source:'/lettre/:slug([a-f0-9]{32})',destination:'/index.html'}
  ]);
  for (const path of ['/index.html','/admin/index.html','/admin/studio.js','/admin/qr.js','/letter.js','/minuit.css','/sky.js','/assets/minuit.mp3']){
    assert.ok((await readFile('dist'+path)).byteLength>0);
  }
  assert.match(await readFile('dist/index.html','utf8'),/src="\/card.js"/);
});

test('All five themes round-trip, with custom sign-offs and appropriate addressees',async()=>{
  const {api,send}=setup();
  const {THEMES,themeOf,occasion,heading}=new Function(source+'\nreturn {THEMES,themeOf,occasion,heading}')();
  assert.deepEqual(Object.keys(THEMES),['anniversaire','diplome','naissance','mariage','nouvel-an']);
  const effects=new Set();
  for (const [theme,t] of Object.entries(THEMES)){
    const input={theme,name:t.example,text:t.text,closing:'À bientôt,',from:'Ali'};
    if(theme==='nouvel-an')input.year='2031';
    const url=await api('/admin/').letterURL(input);
    const letter=await api(url).readLetter();
    assert.deepEqual(letter,input);
    assert.equal(themeOf(letter),t);
    assert.equal(heading(letter),(['mariage','naissance'].includes(theme)?'Pour vous, ':'Pour toi, ')+t.example);
    assert.equal(occasion(letter),theme==='nouvel-an'?'Nouvel An 2031':t.occasion);
    assert.ok(t.text.trim());
    assert((await readFile('dist/assets/'+t.art+'.webp')).length>0);
    effects.add(t.effect);
  }
  assert.equal(effects.size,5);
  const old=await api(await api('/admin/').letterURL(card)).readLetter();
  assert.equal(themeOf(old),THEMES['nouvel-an']);
  assert.equal(occasion(old),'Nouvel An 2028');
  assert.equal(heading(await api('/').readLetter()),'Pour toi, mon amour');
  await assert.rejects(api('/admin/').letterURL({...card,theme:'__proto__'}));
  await assert.rejects(api('/admin/').letterURL({...card,closing:'x'.repeat(61)}));
});

test('The message field accepts long texts and both link formats preserve Unicode and paragraphs',async()=>{
  const html=await readFile('dist/admin/index.html','utf8');
  assert.doesNotMatch(html.match(/<textarea[^>]+id="text"[^>]*>/)[0],/maxlength/i);
  const {api}=setup();
  const offline=()=>assert.fail('Unexpected network request');
  for(const text of [
    'Une phrase à partager avec toi. أحبك 💛\n\n'.repeat(225)+'Fin.',
    Array.from({length:1400},(_,i)=>'souvenir-'+(Math.imul(i,211213)>>>0).toString(36)).join(' '),
  ]) {
    const input={...card,text};
    assert.ok(text.split(/\s+/).length>650);
    assert.ok(Buffer.byteLength(text)>5000);
    const embedded=await client('/admin',offline,false).letterURL(input);
    assert.deepEqual(await client(embedded,offline,false).readLetter(),input);
    const short=await api('/admin').letterURL(input);
    assert.ok(short.length<180);
    assert.deepEqual(await api(short).readLetter(),input);
    const old='/#pour=Le%C3%AFla&de=Mehdi&an=2028&';
    assert.deepEqual(await api(old+'lettre='+encodeURIComponent(text)).readLetter(),input);
    assert.deepEqual(await api(old+'z='+deflateSync(text).toString('base64url')).readLetter(),input);
  }
});

test('Very long self-contained links do not overflow the base64 encoder',async()=>{
  const chars=Array.from({length:4800},()=>crypto.randomUUID()).join(' ');
  const input={...card,text:chars};
  const offline=()=>assert.fail('No network access');
  const url=await client('/admin',offline,false).letterURL(input);
  assert.ok(url.length>7000);
  assert.deepEqual(await client(url,offline,false).readLetter(),input);
});
