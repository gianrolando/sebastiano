import {entryLabel,type Entry} from './analytics';
// Upload safety is independent of the model's reading budget; never ask for manual character cuts.
export const MAX_UPLOAD_BYTES=8*1024*1024;
export const MAX_REQUEST_BYTES=MAX_UPLOAD_BYTES*2+4096;
export const MODEL_READING_BUDGET=60000;
export type SourceCoverage={totalMessages:number;selectedMessages:number;abbreviatedMessages:number;sampled:boolean;windows:{fromId:number;toId:number}[];method:string};
export const coverageText=(c:SourceCoverage)=>c.sampled?`Statistiche sull’intero file (${c.totalMessages.toLocaleString('it-IT')} messaggi). Lettura AI di ${c.selectedMessages.toLocaleString('it-IT')} messaggi in ${c.windows.length} sequenze distribuite nell’esportazione, con attenzione anche alla parte finale. La selezione è automatica e non garantisce di includere ogni passaggio importante.${c.abbreviatedMessages?' Alcuni messaggi molto lunghi sono abbreviati nella lettura AI.':''}`:`Lettura AI di tutti i ${c.totalMessages.toLocaleString('it-IT')} messaggi riconosciuti.${c.abbreviatedMessages?' Alcuni messaggi molto lunghi sono abbreviati nella lettura AI.':''}`;
export function selectSource(entries:Entry[],readerName='',budget=MODEL_READING_BUDGET){
 const messages=entries.map(e=>({id:e.id,name:e.name,text:e.text.length>4000?e.text.slice(0,4000)+' […]':e.text,date:e.date,recordedTime:entryLabel(e),abbreviated:e.text.length>4000}));
 const costs=messages.map(m=>JSON.stringify(m).length+1);let used=2;const selected=new Set<number>();
 function add(index:number){if(index<0||index>=entries.length||selected.has(index))return;const cost=costs[index];if(used+cost<=budget){selected.add(index);used+=cost;}}
 const total=costs.reduce((a,b)=>a+b,2);
 if(total>budget){const maxCost=Math.floor(budget*.76/24);for(let i=0;i<messages.length;i++){while(costs[i]>maxCost&&messages[i].text.length>80){messages[i].text=messages[i].text.slice(0,Math.floor(messages[i].text.length*.7))+' […]';messages[i].abbreviated=true;costs[i]=JSON.stringify(messages[i]).length+1;}}}
 if(total<=budget)messages.forEach((_,i)=>add(i));else{
  // Deterministic, content-neutral windows across file order, plus recent messages.
  // Reserve most capacity for uniform coverage; don't select by romance keywords or conclusions.
  const chronologicalBudget=Math.floor(budget*.76),perWindow=Math.max(500,Math.floor(chronologicalBudget/24));
  for(let bin=0;bin<24;bin++){const start=Math.floor(bin*entries.length/24),end=Math.floor((bin+1)*entries.length/24);let local=0;for(let i=start;i<end;i++){if(local+costs[i]>perWindow&&local>0)break;if(costs[i]>perWindow&&local===0){add(i);break;}add(i);local+=costs[i];}}
  const target=budget*.92;for(let i=entries.length-1;i>=0&&used<target;i--)add(i);
  if(readerName){const mine=entries.map((e,i)=>e.name===readerName?i:-1).filter(i=>i>=0);for(let bin=0;bin<8;bin++){const index=mine[Math.floor(bin*mine.length/8)];if(index!==undefined)for(let k=Math.max(0,index-1);k<=index+1;k++)add(k);}}
  // Fill spare capacity around existing windows to preserve context.
  for(const index of [...selected])for(let k=index+1;k<=index+5;k++)add(k);
 }
 const ids=[...selected].sort((a,b)=>a-b),windows:{fromId:number;toId:number}[]=[];
 for(const i of ids){const last=windows.at(-1),id=entries[i].id;if(last&&last.toId===id-1)last.toId=id;else windows.push({fromId:id,toId:id});}
 const picked=ids.map(i=>messages[i]);const coverage:SourceCoverage={totalMessages:entries.length,selectedMessages:picked.length,abbreviatedMessages:picked.filter(m=>m.abbreviated).length,sampled:picked.length<entries.length,windows,method:'Sequenze distribuite per posizione nell’esportazione, parte finale e contesto del lettore; nessuna selezione per sentimenti o parole chiave.'};
 return {messages:picked,coverage,selectedIds:new Set(picked.map(m=>m.id))};
}
