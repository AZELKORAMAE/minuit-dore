import {get, put} from '@vercel/blob';
import {hasStore, letterHandler} from '../lib/storage.js';

export default letterHandler(hasStore(process.env) ? {get,put} : null);
