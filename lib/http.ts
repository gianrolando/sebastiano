export class JsonBodyError extends Error{constructor(message:string,readonly status:number){super(message);}}
/** Decode incrementally without a second full-size byte buffer. */
export async function readJsonObject(request:Request,maxBytes=4096):Promise<Record<string,unknown>>{
 const reader=request.body?.getReader();if(!reader)throw new JsonBodyError('Richiesta vuota.',400);
 const decoder=new TextDecoder(),chunks:string[]=[];let bytes=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>maxBytes){await reader.cancel();throw new JsonBodyError('Richiesta troppo grande.',413);}chunks.push(decoder.decode(value,{stream:true}));}chunks.push(decoder.decode());}finally{reader.releaseLock();}
 let value:unknown;try{value=JSON.parse(chunks.join(''));}catch{throw new JsonBodyError('Richiesta JSON non valida.',400);}
 if(value===null||typeof value!=='object'||Array.isArray(value))throw new JsonBodyError('La richiesta deve essere un oggetto JSON.',400);
 return value as Record<string,unknown>;
}
