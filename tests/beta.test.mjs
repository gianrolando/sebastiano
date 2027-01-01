import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BetaQuota,BETA_RESERVATION_MS} from '../lib/beta-quota.ts';
import {handleAnalysis} from '../lib/analysis-handler.ts';
import {readAnalysisResponse} from '../lib/analysis-progress.ts';
import {demoChat,deepDemoReport} from '../lib/demo.ts';
import {createTestDb} from './d1-fixture.mjs';
const req=(id,chat=demoChat,headers={})=>new Request('https://example.test/api/analyze',{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json','Idempotency-Key':id,...headers},body:JSON.stringify({chat,tone:'pungente',consent:true})});
test('Beta globale: parte da 300, resiste a richieste parallele e non supera il limite',async()=>{
 const {db,sqlite}=createTestDb();try{
  sqlite.prepare('INSERT INTO analysis_receipts VALUES (?, ?, ?)').run(crypto.randomUUID(),'auto',Date.now());
  const quota=new BetaQuota(db);assert.equal((await quota.status()).remaining,300);
  const ids=Array.from({length:310},()=>crypto.randomUUID()),results=await Promise.allSettled(ids.map(id=>quota.reserve(id)));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,300);assert.equal((await quota.status()).remaining,0);
  const accepted=ids.find((_,i)=>results[i].status==='fulfilled');await assert.rejects(()=>quota.reserve(accepted),error=>error.status===409);await quota.complete(accepted);await assert.rejects(()=>quota.reserve(accepted),error=>error.status===409);
  assert.equal((await quota.status()).remaining,0);await quota.release(accepted);assert.equal((await quota.status()).remaining,1);
  assert.equal((await new BetaQuota(db).status()).remaining,1);
  assert.deepEqual(sqlite.prepare('PRAGMA table_info(beta_uploads)').all().map(row=>row.name),['request_id','state','created_at','expires_at']);
 }finally{sqlite.close();}
});
test('Prenotazioni abbandonate scadono; quelle completate rimangono conteggiate',async()=>{
 const {db,sqlite}=createTestDb();let now=Date.now();try{
  const quota=new BetaQuota(db,()=>now),done=crypto.randomUUID(),abandoned=crypto.randomUUID();await quota.reserve(done);await quota.complete(done);await quota.reserve(abandoned);assert.equal((await quota.status()).remaining,298);
  now+=BETA_RESERVATION_MS+1;assert.equal((await quota.status()).remaining,299);await assert.rejects(()=>quota.complete(abandoned));await quota.reserve(abandoned);assert.equal((await quota.status()).remaining,298);
 }finally{sqlite.close();}
});
test('API: duplicati, errori e file non validi non consumano posti extra; esaurimento blocca l’AI',async()=>{
 const {db,sqlite}=createTestDb(),oldKey=process.env.OPENAI_API_KEY,oldFetch=globalThis.fetch;process.env.OPENAI_API_KEY='fixture-placeholder';const quota=new BetaQuota(db);let calls=0;
 try{
  globalThis.fetch=async()=>{calls++;return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(deepDemoReport)}]}]});};
  assert.equal((await handleAnalysis(req(crypto.randomUUID(),'file non valido'),db)).status,400);assert.equal((await quota.status()).remaining,300);assert.equal(calls,0);
  const id=crypto.randomUUID();assert.equal((await handleAnalysis(req(id),db)).status,200);assert.equal((await quota.status()).remaining,299);assert.equal((await handleAnalysis(req(id),db)).status,409);assert.equal(calls,1);
  globalThis.fetch=async()=>Response.json({error:{code:'credit_balance_exhausted'}},{status:429});assert.equal((await handleAnalysis(req(crypto.randomUUID()),db)).status,402);assert.equal((await quota.status()).remaining,299);
  const pendingId=crypto.randomUUID();let release,started;const waiting=new Promise(resolve=>{started=resolve;});globalThis.fetch=()=>new Promise(resolve=>{release=()=>resolve(Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(deepDemoReport)}]}]}));});
  const response=await handleAnalysis(req(pendingId,demoChat,{Accept:'application/x-ndjson'}),db);const pending=readAnalysisResponse(response,p=>{if(p.step===2)started();});await waiting;assert.equal((await quota.status()).remaining,298);assert.equal((await handleAnalysis(req(pendingId),db)).status,409);release();await pending;assert.equal((await quota.status()).completed,2);
  const status=await quota.status();await Promise.all(Array.from({length:status.remaining},()=>quota.reserve(crypto.randomUUID())));globalThis.fetch=async()=>{throw Error('AI non deve essere chiamata');};assert.equal((await handleAnalysis(req(crypto.randomUUID()),db)).status,410);
  assert.equal((await handleAnalysis(req(crypto.randomUUID()),null)).status,503);
 }finally{sqlite.close();globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldKey;}
});
