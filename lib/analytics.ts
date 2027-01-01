export type Entry={id:number;name:string;text:string;timestamp:number|null;date:string|null;hour:number|null};
const prefix=/^\[?(\d{1,4}[/.\-]\d{1,2}[/.\-]\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AP]M))?\]?\s*(?:[-–]\s*)?(.*)$/i;
function timeParts(date:string,hour:string,minute:string,second?:string,ampm?:string){
 const rawParts=date.split(/[/.\-]/),parts=rawParts.map(Number);let year:number,month:number,day:number;
 if(rawParts[0].length===4)[year,month,day]=parts;else [day,month,year]=parts;
 if(year<100)year+=year<70?2000:1900;
 let h=Number(hour);const m=Number(minute),s=Number(second||0);
 if(ampm){if(h<1||h>12)return null;h=h%12+(ampm.toUpperCase()==='PM'?12:0);}
 if(h>23||m>59||s>59)return null;
 const timestamp=Date.UTC(year,month-1,day,h,m,s),d=new Date(timestamp);
 if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)return null;
 return {timestamp,date:`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`,hour:h};
}
export function parseEntries(raw:string):Entry[]{
 const entries:Entry[]=[],lines=raw.split(/\r?\n/);let continuation=false;
 // In an export, only timestamped headers identify senders. A colon inside a
 // multiline message (e.g. "Nota:" or a quoted "Nome:") belongs to its text.
 const datedExport=lines.some(line=>prefix.test(line.replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g,'')));
 for(const source of lines){
  const line=source.replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g,'');const dated=line.match(prefix);
  const content=dated?dated[6]:datedExport?null:line;
  const speaker=content&&!/^https?:\/\//i.test(content)?content.match(/^([^:\n]{1,80}):\s?(.*)$/):null;
  const notice=speaker&&dated&&/(?:\s(?:ha|have|has)\s+(?:cambiato|modificato|creato|aggiunto|rimosso|abbandonato|lasciato|attivato|disattivato|eliminato|changed|created|added|removed|left)|\s(?:changed|created|added|removed|left)|^Hai\s+(?:cambiato|modificato|creato|aggiunto|rimosso|attivato|disattivato))\b/i.test(speaker[1]);
  if(speaker&&!notice){const timing=dated?timeParts(dated[1],dated[2],dated[3],dated[4],dated[5]):null;entries.push({id:entries.length+1,name:speaker[1].trim(),text:speaker[2],timestamp:timing?.timestamp??null,date:timing?.date??null,hour:timing?.hour??null});continuation=true;}
  else if(dated||/^\[?\d{1,4}[/.\-]\d{1,2}[/.\-]\d{1,4}/.test(line)){continuation=false;}
  else if(continuation&&entries.length&&line.trim())entries[entries.length-1].text+='\n'+line;
 }
 return entries;
}
const mediaPattern=/^(?:<\s*(?:media omitted|media omessi|allegato omesso|multimedia omesso)\s*>|(?:immagine|video|audio|sticker|documento|image|photo|gif|video note|voice message) (?:omess[oa]|omitted)|.*\((?:file allegato|file attached)\))$/i;
const linksPattern=/https?:\/\/[^\s<>]+/g;
const tokenize=(text:string)=>text.replace(linksPattern,' ').replace(/\S+@\S+\.\S+/g,' ').toLocaleLowerCase('it-IT').match(/\p{L}+(?:['’]\p{L}+)*/gu)||[];
const segmenter=new Intl.Segmenter('it',{granularity:'grapheme'});
const emojiPattern=/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;
const emojiCount=(text:string)=>{if(!emojiPattern.test(text))return 0;let count=0;for(const s of segmenter.segment(text))if(emojiPattern.test(s.segment))count++;return count;};
const stop=new Set(`non una uno un per con del della delle degli dello dei alla alle agli allo sul sulla sulle sono sei siamo siete hanno hai che chi cosa come dove quando perché perché anche solo tutto tutti tutte questa questo questi queste quello quella quelli quelle così più meno molto poco posso puoi deve devo allora dai cioè certo grazie ciao bene va ok ma e o il lo la le gli i a da di in su tra fra si sì no io tu lui lei noi voi loro mi ti ci vi si me te se ne ce ve ho ha è era ero eri essere fare fatto faccio facciamo facciamo poi già ancora sempre mai proprio invece quindi però qui qua lì li là sto sta stai stiamo stanno oggi ieri domani adesso dopo prima l'ho d'accordo`.split(' '));
export const median=(values:number[])=>{if(!values.length)return null;const a=[...values].sort((a,b)=>a-b),mid=Math.floor(a.length/2);return Math.round((a.length%2?a[mid]:(a[mid-1]+a[mid])/2)*10)/10;};
export type PersonMetrics={name:string;messages:number;share:number;words:number;avgWords:number;questions:number;emojis:number;links:number;media:number;sessionsStarted:number;replyMedian:number|null;replySamples:number};
export type Analytics={messages:number;people:[string,number][];participants:PersonMetrics[];words:number;characters:number;questions:number;emojis:number;links:number;media:number;timestamped:number;activeDays:number;spanDays:number|null;firstDate:string|null;lastDate:string|null;hourly:{label:string;value:number}[];weekday:{label:string;value:number}[];timeline:{label:string;value:number}[];timelineUnit:'giorno'|'mese';keywords:{label:string;value:number}[];sessions:number;replyMedian:number|null;replySamples:number;outOfOrder:number;unparsedLines:number};
export function analyzeChat(raw:string,parsedEntries?:Entry[]):Analytics{
 const entries=parsedEntries||parseEntries(raw),map=new Map<string,PersonMetrics>(),replyTimes=new Map<string,number[]>(),allReplies:number[]=[],dates=new Map<string,number>(),keywords=new Map<string,number>();
 const hourly=Array.from({length:24},(_,h)=>({label:String(h).padStart(2,'0')+':00',value:0}));
 const weekday=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].map(label=>({label,value:0}));
 const names=new Set([...new Set(entries.map(e=>e.name))].flatMap(tokenize));let words=0,questions=0,emojis=0,links=0,media=0,characters=0,timestamped=0,sessions=0,outOfOrder=0;let previousDated:Entry|null=null;
 for(let i=0;i<entries.length;i++){
  const entry=entries[i];if(!map.has(entry.name))map.set(entry.name,{name:entry.name,messages:0,share:0,words:0,avgWords:0,questions:0,emojis:0,links:0,media:0,sessionsStarted:0,replyMedian:null,replySamples:0});
  const person=map.get(entry.name)!;person.messages++;characters+=entry.text.length;
  const isMedia=mediaPattern.test(entry.text.trim());const terms=isMedia?[]:tokenize(entry.text);const nEmoji=isMedia?0:emojiCount(entry.text),nLinks=(entry.text.match(linksPattern)||[]).length,question=!isMedia&&entry.text.includes('?')?1:0;
  person.words+=terms.length;person.questions+=question;person.emojis+=nEmoji;person.links+=nLinks;person.media+=isMedia?1:0;
  words+=terms.length;questions+=question;emojis+=nEmoji;links+=nLinks;media+=isMedia?1:0;
  for(const term of terms)if(term.length>=3&&!stop.has(term)&&!names.has(term))keywords.set(term,(keywords.get(term)||0)+1);
  if(entry.timestamp!==null&&entry.date!==null&&entry.hour!==null){
   timestamped++;hourly[entry.hour].value++;weekday[(new Date(entry.timestamp).getUTCDay()+6)%7].value++;dates.set(entry.date,(dates.get(entry.date)||0)+1);
   const gap=previousDated?entry.timestamp-previousDated.timestamp!:null;
   if(gap!==null&&gap<0)outOfOrder++;
   if(previousDated===null||(gap!==null&&gap>=6*3600000)){sessions++;person.sessionsStarted++;}
   const previous=entries[i-1];if(previous?.timestamp!==null&&previous?.timestamp!==undefined&&previous.name!==entry.name){const minutes=(entry.timestamp-previous.timestamp)/60000;if(minutes>=0&&minutes<360){const values=replyTimes.get(entry.name)||[];values.push(minutes);replyTimes.set(entry.name,values);allReplies.push(minutes);}}
   previousDated=entry;
  }
 }
 const participants=Array.from(map.values()).sort((a,b)=>b.messages-a.messages||a.name.localeCompare(b.name,'it'));
 for(const person of participants){person.share=entries.length?Math.round(person.messages/entries.length*1000)/10:0;person.avgWords=Math.round(person.words/person.messages*10)/10;person.replySamples=replyTimes.get(person.name)?.length||0;person.replyMedian=median(replyTimes.get(person.name)||[]);}
 const sortedDates=Array.from(dates.keys()).sort();const firstDate=sortedDates[0]||null,lastDate=sortedDates.at(-1)||null;const spanDays=firstDate&&lastDate?Math.round((Date.parse(lastDate)-Date.parse(firstDate))/86400000)+1:null;
 const timelineUnit=sortedDates.length>31?'mese':'giorno';const timelineMap=new Map<string,number>();for(const date of sortedDates){const label=timelineUnit==='mese'?date.slice(0,7):date;timelineMap.set(label,(timelineMap.get(label)||0)+dates.get(date)!);}
 // Only lines before the first recognized message or independent notifications are unassigned.
 const lines=raw.split(/\r?\n/).filter(l=>l.trim()).length;const assigned=entries.reduce((n,e)=>n+1+(e.text.match(/\n/g)||[]).length,0);
 return {messages:entries.length,people:participants.map(p=>[p.name,p.messages]),participants,words,characters,questions,emojis,links,media,timestamped,activeDays:dates.size,spanDays,firstDate,lastDate,hourly,weekday,timeline:Array.from(timelineMap,([label,value])=>({label,value})),timelineUnit,keywords:Array.from(keywords,([label,value])=>({label,value})).sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label,'it')).slice(0,12),sessions,replyMedian:median(allReplies),replySamples:allReplies.length,outOfOrder,unparsedLines:Math.max(0,lines-assigned)};
}
export function dateLabel(iso:string|null){if(!iso)return 'Non disponibile';return iso.length===7?iso.slice(5,7)+'/'+iso.slice(0,4):iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4);}
const numberFormatter=new Intl.NumberFormat('it-IT',{maximumFractionDigits:1});
export function timeLabel(minutes:number|null){if(minutes===null)return 'n.d.';if(minutes<1)return '< 1 min';return numberFormatter.format(minutes)+' min';}
export function entryLabel(entry:Entry){return entry.timestamp===null?'Orario non disponibile':`${dateLabel(entry.date)} ${new Date(entry.timestamp).toISOString().slice(11,16)}`;}
export const methods=[
 'Analisi limitata ai messaggi caricati: un estratto non rappresenta necessariamente l’intera relazione.',
 'Date italiane giorno/mese/anno o ISO anno-mese-giorno. Gli orari sono quelli scritti nella chat, senza conversioni di fuso; formati ambigui possono richiedere verifica.',
 'Intervalli: mediana tra messaggi consecutivi di persone diverse, in ordine cronologico e distanti meno di 6 ore. Non sono tempi di lettura o risposte certe a un messaggio.',
 'Sessioni osservate: prima occorrenza datata e ripartenze dopo almeno 6 ore di pausa. Il primo messaggio dell’estratto conta come apertura.',
 'Parole: sequenze alfabetiche nel testo, esclusi URL, email e segnaposto multimediali riconosciuti. Termini ricorrenti: escluse parole comuni e nomi dei partecipanti; non è un’analisi del sentimento.',
 'Domande: messaggi contenenti almeno un punto interrogativo. Emoji: gruppi grafici Unicode; link: indirizzi http/https. Le medie di parole includono anche i messaggi multimediali nel denominatore.',
 'Grafici temporali basati solo sui messaggi con data leggibile. I grafici per data mostrano i giorni o mesi presenti, senza riempire i periodi assenti. I messaggi di sistema non vengono attribuiti a un partecipante.',
 'Voti, ruoli e commenti di Sebastiano sono interpretazioni dell’AI, non misure oggettive, diagnosi o certezze sulle intenzioni delle persone.'
];
