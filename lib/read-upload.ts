import {unzipSync,strFromU8} from 'fflate';
import {MAX_UPLOAD_BYTES} from './source-selection';
export async function readUpload(file:File){
 if(!/\.(txt|zip)$/i.test(file.name))throw Error('Scegli il file TXT o ZIP esportato da WhatsApp, senza media.');
 if(file.size>MAX_UPLOAD_BYTES)throw Error('Non riesco a elaborare questo file in una sola sessione. Esporta la chat senza media e riprova.');
 if(/\.txt$/i.test(file.name))return file.text();
 let total=0;let files:Record<string,Uint8Array>;
 try{files=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:entry=>{if(!/\.txt$/i.test(entry.name)||entry.name.startsWith('__MACOSX/'))return false;total+=entry.originalSize;if(total>MAX_UPLOAD_BYTES)throw Error('oversize');return true;}});}catch{throw Error('Non riesco ad aprire questo archivio. Esporta senza media oppure carica il file TXT che contiene.');}
 const names=Object.keys(files).sort((a,b)=>(a.endsWith('_chat.txt')?-1:0)-(b.endsWith('_chat.txt')?-1:0));
 if(names.length!==1)throw Error(names.length?'Questo ZIP contiene più conversazioni. Estrai e carica il solo file TXT da analizzare.':'Non trovo il testo della chat nello ZIP. Esporta da WhatsApp senza media.');
 return strFromU8(files[names[0]]);
}
