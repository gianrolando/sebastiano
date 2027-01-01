import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {build} from 'esbuild';
import {Miniflare} from 'miniflare';

test('Workers e D1: configurazione, accesso, credenziali errate e uscita con limite PBKDF2 nativo',async()=>{
 const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  import {sessionAction} from './lib/admin-auth.ts';
  const native=crypto.subtle.deriveBits.bind(crypto.subtle);
  crypto.subtle.deriveBits=async (algorithm,...args)=>{
   if(algorithm.name==='PBKDF2'&&algorithm.iterations>100000)throw new DOMException('Pbkdf2 failed: iteration counts above 100000 are not supported.','NotSupportedError');
   return native(algorithm,...args);
  };
  export default {fetch(request,env){return sessionAction(request,env.DB,'owner@example.invalid');}};
 `},bundle:true,format:'esm',platform:'browser',external:['cloudflare:workers'],write:false});
 const mf=new Miniflare({modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB']});
 try{
  const db=await mf.getD1Database('DB');
  for(const name of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())for(const sql of readFileSync('drizzle/'+name,'utf8').split('--> statement-breakpoint').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
  const headers={'oai-authenticated-user-id':'fixture-id','oai-authenticated-user-email':'owner@example.invalid',Origin:'https://example.test','Content-Type':'application/json'};
  const call=(body,cookie)=>mf.dispatchFetch('https://example.test/api/admin/session',{method:body?'POST':'GET',headers:{...headers,...(cookie?{Cookie:cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
  assert.equal((await (await call()).json()).configured,false);
  const credentials={username:'fixture-admin',password:'password soltanto per test Workers'};
  const setup=await call({action:'setup',...credentials});assert.equal(setup.status,200);
  const cookie=setup.headers.get('set-cookie').split(';')[0];
  assert.equal((await (await call(undefined,cookie)).json()).authenticated,true);
  assert.equal((await call({action:'login',...credentials,password:'password errata soltanto per test'})).status,401);
  assert.equal((await call({action:'login',...credentials,username:'altro-utente'})).status,401);
  assert.equal((await call({action:'login',...credentials})).status,200);
  assert.equal((await call({action:'logout'},cookie)).status,200);
  assert.equal((await (await call(undefined,cookie)).json()).authenticated,false);
 }finally{await mf.dispose();}
});
