import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import worker from '../src/worker.js';
import {root,files,stage} from './stage.mjs';
await stage();
const data=JSON.parse(await readFile(path.join(root,'dist/files/program-data.json'),'utf8'));
assert.equal(data.episodes.length,13);
assert.ok(data.episodes.reduce((n,e)=>n+e.topics.length,0)>128);
assert.deepEqual(data.episodes.slice(-2).map(e=>e.episode),['233','230']);
assert.ok(!data.episodes.some(e=>['228','227','226'].includes(e.episode)));
const mock={ASSETS:{fetch:async r=>new Response(new URL(r.url).pathname)}};
const redirect=await worker.fetch(new Request('https://otoge.live/ttt?topic=language'),mock);
assert.equal(redirect.status,308);assert.equal(redirect.headers.get('location'),'https://otoge.live/ttt/?topic=language');
const preview=await worker.fetch(new Request('https://tea-time-thursday.example.workers.dev/'),mock);
assert.equal(preview.status,308);assert.equal(preview.headers.get('location'),'https://tea-time-thursday.example.workers.dev/ttt/');
assert.equal((await worker.fetch(new Request('https://tea-time-thursday.example.workers.dev/missing'),mock)).status,404);
const originalFetch=globalThis.fetch;
try {
 globalThis.fetch=async request=>new Response('Existing origin: '+new URL(request.url).pathname);
 for(const p of ['/','/iidx','/tttt','/ttt-extra','/ttt2/'])assert.equal(await(await worker.fetch(new Request('https://otoge.live'+p),mock)).text(),'Existing origin: '+p);
} finally { globalThis.fetch=originalFetch; }
for(const p of ['/ttt/','/ttt/assets/app.js','/ttt/files/話題.csv'])assert.equal((await worker.fetch(new Request('https://otoge.live'+p),mock)).status,200);
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else out.push(p);}return out;}
const staged=(await walk(path.join(root,'.wrangler/public/ttt'))).map(p=>path.relative(path.join(root,'.wrangler/public/ttt'),p).replaceAll('\\','/')).sort();
assert.deepEqual(staged,[...files].sort());
console.log('PASS: route boundaries, slash redirect, 13 episodes through #230, public-file allowlist');
