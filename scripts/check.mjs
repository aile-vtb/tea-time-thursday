import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import worker from '../src/worker.js';
import {root,files,stage} from './stage.mjs';
await stage();
const data=JSON.parse(await readFile(path.join(root,'dist/files/program-data.json'),'utf8'));
assert.equal(data.episodes.length, data.summary.video_count);
assert.equal(new Set(data.episodes.map(e=>e.id)).size,data.episodes.length);
assert.ok(data.episodes.some(e=>e.id==='3QWeo-LR6Zg' && e.episode==='262'));
assert.ok(data.episodes.reduce((n,e)=>n+e.topics.length,0)>224);
assert.deepEqual(data.episodes.slice(-2).map(e=>e.episode),['223','221']);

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
for(const p of ['/ttt/','/ttt/archive/','/ttt/assets/app.js','/ttt/files/話題.csv'])assert.equal((await worker.fetch(new Request('https://otoge.live'+p),mock)).status,200);
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else out.push(p);}return out;}
const staged=(await walk(path.join(root,'.wrangler/public/ttt'))).map(p=>path.relative(path.join(root,'.wrangler/public/ttt'),p).replaceAll('\\','/')).sort();
assert.deepEqual(staged,[...files].sort());
const home=await readFile(path.join(root,'dist/index.html'),'utf8');
const archive=await readFile(path.join(root,'dist/archive/index.html'),'utf8');
assert.ok(home.includes('data-page="home"') && home.includes('最新收錄'));
assert.ok(home.includes('assets/ttt_logo.png') && home.includes('assets/profile_logo.png'));
assert.ok(!home.includes('id="numbers"'));
assert.ok(archive.includes('data-page="archive"') && archive.includes('id="numbers"'));
assert.ok(archive.includes('../assets/app.js') && archive.includes('../files/program-data.json'));
console.log('PASS: route boundaries, slash redirect, archive count, unique episode IDs, public-file allowlist');
