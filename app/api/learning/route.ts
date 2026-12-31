import {getLearningStore} from '../../../lib/learning-store';
import {authorizedAdmin,runtimeDb,privateHeaders} from '../../../lib/admin-auth';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{if(!await authorizedAdmin(request,await runtimeDb()))return Response.json({error:'Accesso riservato.'},{status:401,headers:privateHeaders});const store=await getLearningStore();if(!store)throw Error('unavailable');return Response.json(await store.summary(),{headers:privateHeaders});}catch{return Response.json({error:'Archivio non disponibile.'},{status:503,headers:privateHeaders});}}
