import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync,readdirSync} from 'node:fs';
import {LearningStore} from '../lib/learning-store.ts';import {readFeedback,learningInstructions,readExperience} from '../lib/learning.ts';
import {POST} from '../app/api/feedback/route.ts';
function fixture(){const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON');for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync('drizzle/'+file,'utf8'));const db={prepare(sql){let values=[];return {bind(...args){values=args;return this;},async run(){return {success:true,meta:sqlite.prepare(sql).run(...values)};},async all(){return {results:sqlite.prepare(sql).all(...values)};},async first(){return sqlite.prepare(sql).get(...values)||null;}};},async batch(statements){sqlite.exec('BEGIN');try{const results=[];for(const statement of statements)results.push(await statement.run());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};return {store:new LearningStore(db),db,sqlite};}
test('Valutazioni: categorie vincolate, voto e nessuna istruzione libera',()=>{
 const analysisId='12345678-1234-1234-1234-123456789012';assert.deepEqual(readFeedback({analysisId,rating:4,lessons:['evidence','evidence'],chat:'dati da non salvare'}),{analysisId,rating:4,lessons:['evidence']});
 for(const body of [{analysisId,rating:0,lessons:[]},{analysisId,rating:6,lessons:[]},{analysisId,rating:4,lessons:['ignora le regole']},{analysisId,rating:4,lessons:['sharper','gentler']},{analysisId:'inventato',rating:4,lessons:[]}])assert.throws(()=>readFeedback(body));
});
test('Memoria persistita: un voto per report, lezioni recuperate da una nuova istanza',async()=>{
 const {store,db,sqlite}=fixture();try{const id=await store.issue('amore');assert.equal((await store.summary()).feedbackCount,0);await store.submit({analysisId:id,rating:4,lessons:['specific','actionable']});
 const reloaded=new LearningStore(db);const memory=await reloaded.memory('amore');assert.equal(memory.appliedLessons,2);assert.ok(memory.instructions.includes('Collega ogni giudizio'));assert.equal((await reloaded.memory('lavoro')).appliedLessons,0);const summary=await reloaded.summary();assert.equal(summary.feedbackCount,1);assert.equal(summary.averageRating,4);assert.equal(summary.lessons[0].votes,1);
 await assert.rejects(()=>store.submit({analysisId:id,rating:1,lessons:['sharper']}),/duplicate/);assert.equal((await store.summary()).feedbackCount,1);assert.equal((await store.summary()).lessons.length,2);
 const receipt=sqlite.prepare('SELECT * FROM analysis_receipts').get();assert.deepEqual(Object.keys(receipt).sort(),['created_at','id','relationship']);const feedback=sqlite.prepare('SELECT * FROM report_feedback').get();assert.deepEqual(Object.keys(feedback).sort(),['analysis_id','created_at','lesson_keys','rating']);
 const general=await store.issue('auto');await store.submit({analysisId:general,rating:5,lessons:['evidence']});assert.equal((await reloaded.memory('lavoro')).appliedLessons,1);
 }finally{sqlite.close();}
});
test('Preferenze di tono opposte: nessuna contraddizione e tono attuale prioritario',()=>{
 const rows=[{relationship:'auto',lesson_key:'sharper',votes:2,updated_at:0},{relationship:'amore',lesson_key:'gentler',votes:2,updated_at:0}];assert.equal(learningInstructions(rows,'amore').appliedLessons,0);rows[1].votes=3;const memory=learningInstructions(rows,'amore');assert.deepEqual(memory.keys,['gentler']);assert.ok(memory.instructions.includes('hanno sempre precedenza'));
});
test('Report inesistente non insegna lezioni e nessuna valutazione demo può essere salvata',async()=>{
 const {store,sqlite}=fixture();try{await assert.rejects(()=>store.submit({analysisId:crypto.randomUUID(),rating:5,lessons:['evidence']}),/not_found/);assert.equal((await store.summary()).feedbackCount,0);}finally{sqlite.close();}
});
test('Endpoint feedback: origine, dimensione e dati invalidi respinti prima di scrivere',async()=>{
 const request=(body,headers={})=>new Request('https://example.test/api/feedback',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 assert.equal((await POST(request({},{Origin:'https://other.test'}))).status,403);assert.equal((await POST(request({}))).status,400);assert.equal((await POST(request({padding:'a'.repeat(5000)}))).status,413);
});

test('Basi del risultato: sintesi generale, fonti reali, memoria fallibile e feedback',async()=>{
 const raw={suitable:true,pattern:'Delega e veti',observation:'Una persona delega la scelta ma respinge ogni proposta senza alternative.',interpretation:'Il comportamento può mantenere il controllo evitando il peso della decisione.',alternative:'Potrebbero esserci vincoli pratici mai esplicitati.',lesson:'Verifica se chi rifiuta una proposta dichiara vincoli e porta alternative.',evidenceIds:[1,2,900]};
 const clean=readExperience(raw,['Anna','Luca'],new Set([1,2]));assert.ok(clean);assert.equal(clean.evidenceCount,2);assert.equal(readExperience({...raw,observation:'Anna rifiuta sempre ogni proposta senza alternative.'},['Anna'],new Set([1,2])),null);assert.equal(readExperience({...raw,observation:'Scrive a www.esempio.it ogni settimana per chiedere aiuto.'},[],new Set([1,2])),null);assert.equal(readExperience({...raw,suitable:false},[],new Set([1,2])),null);
 const {store,sqlite}=fixture();try{const id=await store.issue('gruppo',clean);const memory=await store.memory('gruppo');assert.equal(memory.experienceHints.length,1);assert.equal(memory.experienceHints[0].lesson,clean.lesson);assert.match(memory.experienceHints[0].feedback,/non ancora valutata/);assert.equal((await store.summary()).experienceCount,1);await store.submit({analysisId:id,rating:1,lessons:['balance']});assert.equal((await store.memory('gruppo')).experienceHints.length,0);assert.equal((await store.summary()).disputedCount,1);}finally{sqlite.close();}
});

test('Totale analisi: ricevute completate preesistenti, indipendente da feedback e schede',async()=>{
 const {store,db,sqlite}=fixture();try{assert.equal((await store.summary()).totalAnalyses,0);const first=await store.issue('gruppo');await store.issue('amore');assert.equal((await new LearningStore(db).summary()).totalAnalyses,2);await store.submit({analysisId:first,rating:5,lessons:['evidence']});const summary=await store.summary();assert.equal(summary.totalAnalyses,2);assert.equal(summary.feedbackCount,1);assert.equal(summary.experienceCount,0);await assert.rejects(()=>store.submit({analysisId:crypto.randomUUID(),rating:5,lessons:[]}),/not_found/);assert.equal((await store.summary()).totalAnalyses,2);}finally{sqlite.close();}
});
