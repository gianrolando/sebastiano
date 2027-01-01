import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {build} from 'esbuild';
import {Miniflare} from 'miniflare';
test('Workers/D1: un solo vincitore quando più utenti chiedono l’ultimo posto beta',async()=>{
 const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  import {BetaQuota} from './lib/beta-quota.ts';
  export default {async fetch(request,env){const quota=new BetaQuota(env.DB);try{if(request.method==='GET')return Response.json(await quota.status());const {id}=await request.json();await quota.reserve(id);await quota.complete(id);return Response.json({saved:true},{status:201});}catch(error){return Response.json({error:error.message},{status:error.status||500});}}};
 `},bundle:true,format:'esm',platform:'browser',write:false});
 const mf=new Miniflare({modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-05-15',d1Databases:['DB']});
 try{
  const db=await mf.getD1Database('DB');for(const name of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())for(const sql of readFileSync('drizzle/'+name,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
  const seeds=Array.from({length:299},()=>crypto.randomUUID());await db.batch(seeds.map(id=>db.prepare("INSERT INTO beta_uploads VALUES (?, 'completed', ?, ?)").bind(id,Date.now(),0)));
  assert.equal((await (await mf.dispatchFetch('https://example.test/')).json()).remaining,1);
  const calls=await Promise.all(Array.from({length:10},()=>mf.dispatchFetch('https://example.test/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:crypto.randomUUID()})})));
  assert.equal(calls.filter(r=>r.status===201).length,1);assert.equal(calls.filter(r=>r.status===410).length,9);
  assert.deepEqual(await (await mf.dispatchFetch('https://example.test/')).json(),{total:300,remaining:0,completed:300,inProgress:0});
 }finally{await mf.dispose();}
});
