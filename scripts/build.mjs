import {cp, readFile, writeFile} from 'node:fs/promises';
import {hasStore} from '../lib/storage.js';

// The only deployment setting that reaches the browser is a boolean.
await cp('public','dist',{recursive:true});
const script = await readFile('public/card.js','utf8');
const configured = hasStore(process.env);
await writeFile('dist/card.js',script.replace('const STORE_LETTERS = false;', 'const STORE_LETTERS = '+configured+';'));
console.log(configured ? 'Liens courts avec Vercel Blob' : 'Liens autonomes sans stockage externe');
