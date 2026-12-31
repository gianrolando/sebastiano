import {runtimeDb,sessionAction,privateHeaders} from '../../../../lib/admin-auth';
export const dynamic='force-dynamic';
async function handle(request:Request){try{return await sessionAction(request,await runtimeDb());}catch{return Response.json({error:'Accesso temporaneamente non disponibile.'},{status:503,headers:privateHeaders});}}
export const GET=handle;export const POST=handle;
