import {BETA_UPLOAD_LIMIT,BETA_CLOSED_MESSAGE,type BetaStatus} from './beta-types';
export const BETA_RESERVATION_MS=10*60*1000;
export class BetaQuotaError extends Error{constructor(message:string,readonly status:number){super(message);}}
export function validRequestId(value:string){return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);}
export class BetaQuota{
 constructor(private db:D1Database,private now=()=>Date.now()){}
 async status():Promise<BetaStatus>{
  const row=await this.db.prepare("SELECT SUM(CASE WHEN state = 'completed' THEN 1 ELSE 0 END) AS completed, SUM(CASE WHEN state = 'reserved' AND expires_at > ? THEN 1 ELSE 0 END) AS processing FROM beta_uploads").bind(this.now()).first<{completed:number|null;processing:number|null}>();
  const completed=Number(row?.completed||0),inProgress=Number(row?.processing||0);return {total:BETA_UPLOAD_LIMIT,remaining:Math.max(0,BETA_UPLOAD_LIMIT-completed-inProgress),completed,inProgress};
 }
 async reserve(requestId:string){
  const now=this.now();
  // D1 batch is transactional; capacity is checked in the INSERT itself, so
  // simultaneous visitors cannot reserve the same final place twice.
  const results=await this.db.batch([
   this.db.prepare("DELETE FROM beta_uploads WHERE state = 'reserved' AND expires_at <= ?").bind(now),
   this.db.prepare("INSERT INTO beta_uploads (request_id, state, created_at, expires_at) SELECT ?, 'reserved', ?, ? WHERE (SELECT COUNT(*) FROM beta_uploads) < ? ON CONFLICT(request_id) DO NOTHING").bind(requestId,now,now+BETA_RESERVATION_MS,BETA_UPLOAD_LIMIT)
  ]);
  if(results[1].meta.changes===1)return;
  const existing=await this.db.prepare('SELECT state FROM beta_uploads WHERE request_id = ?').bind(requestId).first<{state:string}>();
  if(existing)throw new BetaQuotaError(existing.state==='completed'?'Questa richiesta è già stata analizzata e non verrà conteggiata due volte. Per avviare un’altra analisi, ricarica il file.':'Questa richiesta è già in elaborazione. Attendi il report.',409);
  throw new BetaQuotaError(BETA_CLOSED_MESSAGE,410);
 }
 async complete(requestId:string){const result=await this.db.prepare("UPDATE beta_uploads SET state = 'completed' WHERE request_id = ? AND state = 'reserved' AND expires_at > ?").bind(requestId,this.now()).run();if(result.meta.changes!==1)throw new BetaQuotaError('La prenotazione della beta è scaduta. Riprova.',503);}
 async release(requestId:string){await this.db.prepare('DELETE FROM beta_uploads WHERE request_id = ?').bind(requestId).run();}
}
