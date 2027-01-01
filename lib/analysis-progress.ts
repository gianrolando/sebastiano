export type AnalysisProgress={step:number;message:string};
export const ANALYSIS_STEPS=4;
export async function readAnalysisResponse<T>(response:Response,onProgress:(progress:AnalysisProgress)=>void):Promise<T>{
 if(!response.ok){const data=await response.json().catch(()=>null) as {error?:string}|null;throw Error(data?.error||'Il servizio non è disponibile.');}
 if(!response.headers.get('content-type')?.includes('application/x-ndjson'))return response.json() as Promise<T>;
 if(!response.body)throw Error('La risposta del servizio è vuota.');
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',result:T|undefined,complete=false;
 function frame(line:string){if(!line.trim())return;const event=JSON.parse(line);if(event.type==='error')throw Error(event.error||'Il servizio non è disponibile.');if(event.type==='progress'&&Number.isInteger(event.step)&&event.step>=0&&event.step<=ANALYSIS_STEPS&&typeof event.message==='string')onProgress({step:event.step,message:event.message});if(event.type==='result'){result=event.data as T;complete=true;}}
 try{while(true){const {done,value}=await reader.read();buffer+=done?decoder.decode():decoder.decode(value,{stream:true});let end;while((end=buffer.indexOf('\n'))!==-1){frame(buffer.slice(0,end));buffer=buffer.slice(end+1);}if(done)break;}frame(buffer);if(!complete)throw Error('Il collegamento si è interrotto prima del report. Riprova.');return result as T;}finally{reader.releaseLock();}
}
