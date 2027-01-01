import {readJsonObject,JsonBodyError} from '../../../lib/http';
import {readFeedback} from '../../../lib/learning';
import {getLearningStore} from '../../../lib/learning-store';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 const reply=(error:string,status:number)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
 if(request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return reply('Origine non consentita.',403);
 if(!request.headers.get('content-type')?.includes('application/json'))return reply('Formato non valido.',415);
 let input;try{input=readFeedback(await readJsonObject(request));}catch(error){return reply(error instanceof Error?error.message:'Valutazione non valida.',error instanceof JsonBodyError?error.status:400);}
 try{const store=await getLearningStore();if(!store)return reply('Il servizio di valutazione non è disponibile. Riprova tra poco.',503);const result=await store.submit(input);return Response.json(result,{headers:{'Cache-Control':'no-store'}});}catch(error){if(error instanceof Error&&error.message==='duplicate')return reply('Hai già valutato questo report. Grazie!',409);if(error instanceof Error&&error.message==='not_found')return reply('Non trovo il report da valutare. Genera una nuova analisi.',404);return reply('Non sono riuscito a salvare la valutazione. Riprova.',503);}
}
