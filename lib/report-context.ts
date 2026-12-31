export const relationshipKinds=[{value:'auto',label:'🕶️ Decida Sebastiano'},{value:'amore',label:'💘 Coppia, flirt e quasi'},{value:'amicizia',label:'🍕 Amicizia'},{value:'famiglia',label:'🏠 Famiglia'},{value:'lavoro',label:'💼 Lavoro e colleghi'},{value:'gruppo',label:'🍹 Gruppo e organizzazione'}] as const;
export type ReportContext={relationship:string;readerName:string;question:string};
export const defaultContext:ReportContext={relationship:'auto',readerName:'',question:''};
export function readContext(value:unknown,names:string[]):ReportContext{
 if(value===undefined||value===null)return {...defaultContext};
 if(typeof value!=='object'||Array.isArray(value))throw Error('Contesto non valido.');
 const input=value as Record<string,unknown>,relationship=input.relationship??'auto',readerName=input.readerName??'',question=input.question??'';
 if(typeof relationship!=='string'||!relationshipKinds.some(k=>k.value===relationship))throw Error('Tipo di conversazione non valido.');
 if(typeof readerName!=='string'||(readerName!==''&&!names.includes(readerName)))throw Error('Scegli un partecipante effettivamente presente nella chat.');
 if(typeof question!=='string'||question.length>500)throw Error('La domanda per Sebastiano deve contenere al massimo 500 caratteri.');
 return {relationship,readerName,question:question.trim()};
}
