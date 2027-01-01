import {editorialPunctuation,quoteText} from '../lib/editorial.ts';
import {reportText} from '../lib/report-text.ts';
import {PUBLICATION_NAME} from '../lib/site.ts';
import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {demoChat,deepDemoReport} from '../lib/demo.ts';
const parseChat=raw=>parseEntries(raw).map(({name,text})=>({name,text}));
const stats=analyzeChat;
import {analyzeChat,parseEntries,median} from '../lib/analytics.ts';
import {enrichReport} from '../lib/report-schema.ts';
import {readContext} from '../lib/report-context.ts';
import {selectSource,MODEL_READING_BUDGET,MAX_UPLOAD_BYTES} from '../lib/source-selection.ts';
import {readUpload} from '../lib/read-upload.ts';
import {zipSync,strToU8} from 'fflate';
import {handleAnalysis} from '../lib/analysis-handler.ts';
import {createTestDb} from './d1-fixture.mjs';
const testDb=createTestDb();const POST=request=>handleAnalysis(request,testDb.db);after(()=>testDb.sqlite.close());
import {readAnalysisResponse} from '../lib/analysis-progress.ts';
test('Android, iPhone, messaggi multilinea e avvisi di sistema',()=>{
 const android='21/12/2026, 19:02 - Anna: Ciao\nseconda riga\n21/12/2026, 19:03 - I messaggi sono crittografati\n21/12/2026, 19:04 - Luca: Ci sono';
 assert.deepEqual(parseChat(android),[{name:'Anna',text:'Ciao\nseconda riga'},{name:'Luca',text:'Ci sono'}]);
 assert.deepEqual(parseChat('\u200e[21/12/26, 19:02:01] Anna: Ciao'),[{name:'Anna',text:'Ciao'}]);
 assert.equal(stats(demoChat).messages,12);assert.deepEqual(stats(demoChat).people,[['Marco',6],['Giulia',3],['Luca',3]]);
});
test('Partecipanti WhatsApp: righe con due punti, citazioni e avvisi non diventano mittenti',()=>{
 for(const format of ['android','iphone']){
  const header=(time,body)=>format==='android'?`21/12/2026, ${time} - ${body}`:`\u200e[21/12/26, ${time}:00] ${body}`;
  const raw=[header('19:00','Anna: Ti mando il programma.'),'Nota: cena alle 20','Luca: questa è una citazione nel messaggio','https://example.test/programma',header('19:01','Luca: Perfetto.'),header('19:02',"Anna ha cambiato l’oggetto in: Cena"),'Titolo: non è un messaggio',header('19:03','Anna: Confermo.'),header('19:04','Ospite: Vengo anch’io.')].join('\n');
  const entries=parseEntries(raw),a=analyzeChat(raw,entries);
  assert.equal(entries.length,4);assert.deepEqual(a.people.map(([name])=>name).sort(),['Anna','Luca','Ospite']);
  assert.equal(entries[0].text,'Ti mando il programma.\nNota: cena alle 20\nLuca: questa è una citazione nel messaggio\nhttps://example.test/programma');
  assert.equal(entries[1].text,'Perfetto.');assert.equal(a.timestamped,4);assert.deepEqual(entries.map(e=>e.id),[1,2,3,4]);
 }
 assert.deepEqual(parseChat('Anna: Nota per la cena\nLuca: Ci sono'),[{name:'Anna',text:'Nota per la cena'},{name:'Luca',text:'Ci sono'}]);
});
test('Metriche: passaggio di mezzanotte, emoji composte, media, link e sessioni',()=>{
 const raw='[01/01/2027, 23:59:00] Anna: Ciao 👨‍👩‍👧‍👦 🇮🇹\n[02/01/2027, 00:01:00] Luca: Vieni? https://example.com\nhttps://second.example/test\n[02/01/2027, 00:03:00] Anna: <Media omitted>\n02/01/2027, 08:04 - Luca: Ci sono';
 const a=analyzeChat(raw);assert.equal(a.messages,4);assert.equal(a.timestamped,4);assert.equal(a.activeDays,2);assert.equal(a.spanDays,2);assert.equal(a.emojis,2);assert.equal(a.links,2);assert.equal(a.questions,1);assert.equal(a.media,1);assert.equal(a.sessions,2);assert.equal(a.replyMedian,2);assert.equal(a.replySamples,2);assert.equal(a.hourly[0].value,2);assert.equal(a.participants.find(p=>p.name==='Anna').words,1);assert.equal(a.participants.find(p=>p.name==='Luca').sessionsStarted,1);
});
test('Date mancanti o invalide non producono tempi inventati',()=>{
 const a=analyzeChat('Anna: Ci sei?\nLuca: Sì\nAnna: Bene\nLuca: Perfetto');assert.equal(a.messages,4);assert.equal(a.timestamped,0);assert.equal(a.replyMedian,null);assert.equal(a.activeDays,0);assert.deepEqual(a.timeline,[]);
 assert.equal(parseEntries('31/02/2027, 18:00 - Anna: impossibile')[0].timestamp,null);
 const unordered=analyzeChat('01/01/2027, 12:00 - Anna: Uno\n01/01/2027, 11:00 - Luca: Due');assert.equal(unordered.outOfOrder,1);assert.equal(unordered.replySamples,0);
 const prototype=analyzeChat('__proto__: Ciao\nLuca: Ciao');assert.equal(prototype.participants[0].name,'__proto__');
 assert.equal(median([0,2,4,8]),3);
});
test('Fonti AI: estratti ricostruiti dall’originale, riferimenti e nomi inesistenti scartati',()=>{
 const normalized=enrichReport({headline:'H',verdict:'V',advice:'A',observations:[{title:'Vera',sourceMessageId:2,comment:'C'},{title:'Finta',sourceMessageId:500,comment:'C'}],awards:[{name:'Premio',recipient:'Sconosciuto',reason:'No'}],themes:[{title:'T',summary:'S',evidenceIds:[2,999]}],profiles:[{name:'Sconosciuto',evidenceIds:[2]}],exchanges:[{title:'E',fromId:1,toId:10,comment:'C',messages:[{name:'Falso',text:'Inventato'}]}]},demoChat);
 assert.equal(normalized.observations.length,1);assert.equal(normalized.observations[0].quote,'Per me è indifferente.');assert.equal(normalized.awards.length,0);assert.equal(normalized.profiles.length,0);assert.deepEqual(normalized.themes[0].evidenceIds,[2]);assert.equal(normalized.exchanges[0].messages.length,6);assert.equal(normalized.exchanges[0].messages[0].text,'Ragazzi stasera dove andiamo?');
});
test('API: consenso, limiti, credito, rate limit e statistiche calcolate',async()=>{
 const oldKey=process.env.OPENAI_API_KEY,oldFetch=globalThis.fetch;delete process.env.OPENAI_API_KEY;
 const req=(body,headers={})=>new Request('https://example.test/api/analyze',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 try{
 assert.equal((await POST(req({chat:demoChat,tone:'pungente',consent:false}))).status,400);for(const malformed of [null,[],true,42,'test'])assert.equal((await POST(req(malformed))).status,400);
 assert.equal((await POST(req({chat:demoChat,tone:'pungente',consent:true}))).status,503);
 assert.equal((await POST(req({chat:demoChat,tone:'pungente',consent:true},{Origin:'https://other.test'}))).status,403);
 assert.equal((await POST(req({chat:'a'.repeat(MAX_UPLOAD_BYTES+1),tone:'pungente',consent:true}))).status,413);
 process.env.OPENAI_API_KEY='test-placeholder';let call;
 globalThis.fetch=async(url,options)=>{call=JSON.parse(options.body);return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({...deepDemoReport,observations:[{title:'Vera',sourceMessageId:2,comment:'Commento'},{title:'Inventata',sourceMessageId:900,comment:'Da scartare'}]})}]}]});};
 const result=await POST(req({chat:demoChat,tone:'pungente',consent:true}));assert.equal(result.status,200);const data=await result.json();assert.equal(data.report.observations.length,1);assert.equal(data.analytics.messages,12);assert.equal('learning' in data,false);assert.equal('culturalConsent' in JSON.parse(call.input),false);assert.match(call.instructions,/Per ogni analisi completata proponi/);assert.equal(call.store,false);assert.equal(call.reasoning.effort,'none');assert.equal(JSON.parse(call.input).computedStatistics.messages,12);assert.ok(call.instructions.includes('voti sono opinioni'));
 const longChat=Array.from({length:2000},(_,i)=>`Anna: Messaggio ${i} con contesto sufficiente e una proposta concreta per uscire questa sera.\nLuca: Ci sono, organizziamoci.`).join('\n');const longResult=await POST(req({chat:longChat,tone:'pungente',consent:true}));assert.equal(longResult.status,200);const longData=await longResult.json();assert.equal(longData.analytics.messages,4000);assert.equal(longData.coverage.sampled,true);assert.ok(JSON.parse(call.input).messages.length<4000);
 let releaseAi;const phases=[];let phaseReady;const waiting=new Promise(resolve=>{phaseReady=resolve;});
 globalThis.fetch=()=>new Promise(resolve=>{releaseAi=()=>resolve(Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(deepDemoReport)}]}]}));});
 const streamed=await POST(req({chat:demoChat,tone:'pungente',consent:true},{Accept:'application/x-ndjson'}));assert.match(streamed.headers.get('content-type'),/ndjson/);
 let completed=false;const pending=readAnalysisResponse(streamed,p=>{phases.push(p.step);if(p.step===2)phaseReady();}).then(value=>{completed=true;return value;});
 await waiting;assert.equal(completed,false);assert.deepEqual(phases,[1,2]);releaseAi();const streamedData=await pending;assert.equal(streamedData.analytics.messages,12);assert.deepEqual(phases,[1,2,3,4]);
 globalThis.fetch=async()=>Response.json({status:'incomplete',output:[]});assert.equal((await POST(req({chat:demoChat,tone:'pungente',consent:true}))).status,502);
 globalThis.fetch=async()=>Response.json({error:{code:'credit_balance_exhausted',type:'insufficient_quota'}},{status:429});assert.equal((await POST(req({chat:demoChat,tone:'pungente',consent:true}))).status,402);
 const failedPhases=[];await assert.rejects(()=>POST(req({chat:demoChat,tone:'pungente',consent:true},{Accept:'application/x-ndjson'})).then(response=>readAnalysisResponse(response,p=>failedPhases.push(p.step))),/credito API/);assert.deepEqual(failedPhases,[1,2]);
 globalThis.fetch=async()=>Response.json({error:{code:'rate_limit_exceeded'}},{status:429});assert.equal((await POST(req({chat:demoChat,tone:'pungente',consent:true}))).status,429);
 }finally{if(oldKey===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=oldKey;globalThis.fetch=oldFetch;}
});
test('Avanzamento: frame divisi tra blocchi UTF-8, risposte JSON e interruzioni',async()=>{
 const payload={report:'Testo con accenti e 🌶️'},events=[{type:'progress',step:2,message:'È in corso 🌶️'},{type:'result',data:payload}];const bytes=new TextEncoder().encode(events.map(e=>JSON.stringify(e)).join('\n'));
 const stream=new ReadableStream({start(controller){for(let i=0;i<bytes.length;i+=3)controller.enqueue(bytes.slice(i,i+3));controller.close();}}),phases=[];
 assert.deepEqual(await readAnalysisResponse(new Response(stream,{headers:{'Content-Type':'application/x-ndjson'}}),p=>phases.push(p)),payload);assert.equal(phases[0].message,'È in corso 🌶️');
 assert.deepEqual(await readAnalysisResponse(Response.json(payload),()=>{}),payload);
 await assert.rejects(()=>readAnalysisResponse(new Response('{"type":"progress","step":1,"message":"In corso"}',{headers:{'Content-Type':'application/x-ndjson'}}),()=>{}),/interrotto/);
 await assert.rejects(()=>readAnalysisResponse(Response.json({error:'Servizio non disponibile.'},{status:503}),()=>{}),/Servizio non disponibile/);
});

test('Contesto: prospettiva del lettore e tipo di rapporto devono essere validi',()=>{
 assert.deepEqual(readContext(undefined,['Anna']),{relationship:'auto',readerName:'',question:''});
 assert.equal(readContext({relationship:'lavoro',readerName:'Anna',question:' Chi delega? '},['Anna']).question,'Chi delega?');
 assert.throws(()=>readContext({relationship:'amore',readerName:'Inventato'},['Anna']));
 assert.throws(()=>readContext({relationship:'invalid'},['Anna']));
 assert.throws(()=>readContext({question:'a'.repeat(501)},['Anna']));
});
test('Nuove sezioni: periodi derivati dalle fonti e giudizio finale preservato',()=>{
 const report=enrichReport({headline:'H',verdict:'V',advice:'A',observations:[],awards:[],finalVerdict:'Verdetto pungente.',closingLine:'La stoccata.',spokenLines:['Una proposta.'],evolution:[{title:'La svolta',analysis:'Lettura',period:'2099 inventato',evidenceIds:[1,12]}],ambiguities:[{title:'Ambiguo',preferredReading:'A',alternativeReading:'B',whatToClarify:'C',evidenceIds:[2,999]}],signals:[{kind:'positive',title:'Vero',analysis:'A',evidenceIds:[3]},{kind:'friction',title:'Inventato',analysis:'B',evidenceIds:[999]}]},demoChat);
 assert.equal(report.finalVerdict,'Verdetto pungente.');assert.equal(report.closingLine,'La stoccata.');assert.equal(report.evolution[0].period,'21/12/2026');assert.deepEqual(report.ambiguities[0].evidenceIds,[2]);assert.equal(report.signals.length,1);
});


test('Esportazioni lunghe: dati completi, campione distribuito, ID originali e budget',()=>{
 const raw=Array.from({length:5000},(_,i)=>`01/01/2026, 12:00 - ${i%2?'Anna':'Luca'}: Messaggio ${i} con dettagli e contesto ripetuti ${'testo '.repeat(8)}`).join('\n');
 const entries=parseEntries(raw),{messages,coverage,selectedIds}=selectSource(entries,'Anna');
 assert.ok(raw.length>60000);assert.equal(analyzeChat(raw,entries).messages,5000);assert.equal(coverage.totalMessages,5000);assert.equal(coverage.sampled,true);assert.ok(messages.length<entries.length);assert.ok(JSON.stringify(messages).length<=MODEL_READING_BUDGET);assert.equal(messages[0].id,1);assert.equal(messages.at(-1).id,5000);
 for(let bin=0;bin<24;bin++)assert.ok(messages.some(m=>m.id>bin*5000/24&&m.id<=(bin+1)*5000/24));
 assert.deepEqual(selectSource(entries,'Anna').messages,messages);
 const missing=entries.find(e=>!selectedIds.has(e.id));const normalized=enrichReport({headline:'H',verdict:'V',advice:'A',awards:[],observations:[{title:'No',sourceMessageId:missing.id,comment:'No'}],exchanges:[{title:'No',fromId:missing.id,toId:missing.id+1,comment:'No'}]},entries,selectedIds);assert.equal(normalized.observations.length,0);assert.equal(normalized.exchanges.length,0);
 const huge=Array.from({length:250},(_,i)=>({id:i+1,name:'Anna',text:'x'.repeat(10000),timestamp:null,date:null,hour:null}));const picked=selectSource(huge);assert.ok(JSON.stringify(picked.messages).length<=MODEL_READING_BUDGET);assert.ok(picked.coverage.abbreviatedMessages>0);assert.ok(picked.messages.some(m=>m.id>230));
});
test('Caricamento TXT e ZIP: solo testo, niente media e archivio ambiguo respinto',async()=>{
 assert.equal(await readUpload(new File([demoChat],'chat.txt')),demoChat);
 const zip=zipSync({'_chat.txt':strToU8(demoChat),'foto.jpg':new Uint8Array([0,1,2])});assert.equal(await readUpload(new File([zip],'chat.zip')),demoChat);
 await assert.rejects(()=>readUpload(new File([zipSync({'a.txt':strToU8(demoChat),'b.txt':strToU8(demoChat)})],'due.zip')),/più conversazioni/);
 await assert.rejects(()=>readUpload(new File(['errore'],'chat.zip')),/archivio/);
});

test('Testata del dossier e punteggiatura editoriale: le fonti originali restano intatte',()=>{
 assert.equal(editorialPunctuation('Scrive «vediamo.»'), 'Scrive «vediamo».');assert.equal(quoteText('Ciao.'),'«Ciao».');
 const report=enrichReport({headline:'H',verdict:'Dice «vediamo.»',advice:'Parla.',observations:[{title:'T',sourceMessageId:2,comment:'Dice «vediamo.»'}],awards:[]},demoChat);
 assert.equal(report.verdict,'Dice «vediamo».');assert.equal(report.observations[0].quote,'Per me è indifferente.');
 assert.ok(reportText({report,analytics:stats(demoChat),entries:parseEntries(demoChat),isDemo:true,tone:'pungente',generatedAt:'2027-01-01'}).startsWith(PUBLICATION_NAME));
});
