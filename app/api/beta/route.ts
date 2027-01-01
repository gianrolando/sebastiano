import {runtimeDb} from '../../../lib/admin-auth';
import {BetaQuota} from '../../../lib/beta-quota';
export const dynamic='force-dynamic';
export async function GET(){try{const db=await runtimeDb();if(!db)throw Error('database');return Response.json(await new BetaQuota(db).status(),{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Il contatore della beta non è disponibile. Riprova tra poco.'},{status:503,headers:{'Cache-Control':'no-store'}});}}
