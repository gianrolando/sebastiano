import {quoteText} from './editorial';
import {pdfReferenceIds,pdfSectionIcons,type PdfEmojiImages} from './pdf-emoji';
import {wrapPdfText,type PdfLine} from './pdf-inline';
import {jsPDF} from 'jspdf';
import {dateLabel,timeLabel,entryLabel,methods} from './analytics';
import type {ReportDocument} from './report-text';
import {coverageText} from './source-selection';
import {SITE_URL,PUBLICATION_NAME} from './site';
export type PdfArtwork={portraitDataUrl:string};
const blue:[number,number,number]=[34,99,78],ink:[number,number,number]=[25,57,47],muted:[number,number,number]=[88,105,95],paper:[number,number,number]=[240,243,232],lime:[number,number,number]=[210,237,153];
// Text stays selectable; emoji glyphs are embedded as compact PNG images.
const clean=(value:unknown)=>String(value??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
export function buildReportPdf(data:ReportDocument,fontBase64:string,artwork?:PdfArtwork,emojiImages:PdfEmojiImages={}){
 const {report:r,analytics:a,entries,isDemo,tone,generatedAt}=data;
 const doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true});
 doc.addFileToVFS('DejaVuSans.ttf',fontBase64);doc.addFont('DejaVuSans.ttf','Report','normal');doc.setFont('Report','normal');
 doc.setProperties({title:PUBLICATION_NAME+' — '+r.headline,subject:'Analisi della conversazione',author:'Sebastiano il chiattillo casertano',creator:'Pubblicazione di '+SITE_URL});
 const M=16,W=178,BOTTOM=278;let y=31,headingCount=0;
 const entryById=new Map(entries.map(entry=>[entry.id,entry])),shown=new Set<number>(),emojiAliases=new Map<string,string>(),widthCache=new Map<string,number>();
 const colors:[number,number,number][]=[[34,99,78],[206,48,73],[150,54,99],[104,84,160],[136,98,0],[183,82,29]];
 const soft:[number,number,number][]=[[228,242,209],[255,233,232],[250,227,238],[238,231,250],[255,241,179],[255,234,214]];
 function font(size:number,color=ink){doc.setFont('Report','normal');doc.setFontSize(size);doc.setTextColor(...color);}
 function header(){if(artwork)doc.addImage(artwork.portraitDataUrl,'JPEG',M,6,12,12, 'sebastiano-portrait');font(10,blue);doc.text(PUBLICATION_NAME,artwork?M+16:M,13);font(7.5,muted);doc.text('IL CHIATTILLO CASERTANO',194,13,{align:'right'});doc.setDrawColor(...colors[1]);doc.setLineWidth(.7);doc.line(M,21,194,21);}
 function nextPage(){doc.addPage();header();y=31;}
 function space(height:number){if(y+height>BOTTOM){nextPage();return true;}return false;}
 function lines(text:string,size:number,width:number){font(size);const em=size*25.4/72;return wrapPdfText(clean(text),width,char=>{const key=size+':'+char;let value=widthCache.get(key);if(value===undefined){value=doc.getTextWidth(char);widthCache.set(key,value);}return value;},em*1.12);}
 function paint(line:PdfLine,x:number,baseline:number,size:number,color=ink){font(size,color);const em=size*25.4/72;for(const run of line){if(run.emoji){const image=emojiImages[run.text];if(!image)throw Error('Immagine emoji non disponibile.');if(!emojiAliases.has(run.text))emojiAliases.set(run.text,'emoji-'+emojiAliases.size);doc.addImage(image,'PNG',x+em*.06,baseline-em*.83,em,em,emojiAliases.get(run.text),'FAST');}else doc.text(run.text,x,baseline);x+=run.width;}}
 function paragraph(text:string,size=10,color=ink,indent=0,width=W-indent,stripe=false){for(const line of lines(text,size,width)){space(size*.48);if(stripe){doc.setDrawColor(...colors[0]);doc.setLineWidth(.65);doc.line(M+2,y-size*.34,M+2,y+size*.14);}paint(line,M+indent,y,size,color);y+=size*.48;}y+=2;}
 function heading(text:string){const index=headingCount++%colors.length,icon=pdfSectionIcons[text];const wrapped=lines((icon?icon+'  ':'')+text,14,W-12);const height=wrapped.length*6.8+9;space(height+8);y+=4;doc.setFillColor(...soft[index]);doc.rect(M,y-4,W,height,'F');doc.setFillColor(...colors[index]);doc.rect(M,y-4,2,height,'F');wrapped.forEach((line,i)=>paint(line,M+6,y+3+i*6.8,14,colors[index]));y+=height+5;}
 function subsection(text:string){space(15);y+=2;paragraph(text,12,ink);}
 function references(ids:number[]){const sources=[...new Set(ids)].sort((a,b)=>a-b).map(id=>entryById.get(id)).filter((entry):entry is typeof entries[number]=>!!entry);if(!sources.length)return;space(20);paragraph('Messaggi di riferimento · testo originale',8.5,blue);for(const source of sources)message(source.id,source.name,source.text,entryLabel(source));}
 function barChart(title:string,items:{label:string;value:number}[],note:string){space(35+Math.max(1,items.length)*10);heading(title);paragraph(note,8.5,muted);if(!items.length){paragraph('Nessun dato disponibile.',9,muted);return;}const max=Math.max(1,...items.map(i=>i.value));for(const [index,item] of items.entries()){space(11);const label=lines(item.label,8.5,49).slice(0,2);label.forEach((line,i)=>paint(line,M,y+i*4.3,8.5));doc.setFillColor(...paper);doc.rect(M+53,y-3,104,4,'F');doc.setFillColor(...colors[index%colors.length]);doc.rect(M+53,y-3,item.value/max*104,4,'F');font(9);doc.text(String(item.value),194,y,{align:'right'});y+=10;}y+=2;}
 function columnChart(title:string,items:{label:string;value:number}[],note:string){space(100);heading(title);paragraph(note,8.5,muted);if(!items.some(i=>i.value)){paragraph('Nessun orario o data utilizzabile.',9,muted);return;}space(62);const max=Math.max(1,...items.map(i=>i.value)),left=M+9,chartWidth=W-12,top=y+3,height=40,base=top+height,bw=chartWidth/items.length,step=Math.max(1,Math.ceil(items.length/6));
 for(const fraction of [0,.5,1]){const yy=base-height*fraction;doc.setDrawColor(225,228,238);doc.setLineWidth(.15);doc.line(left,yy,194,yy);font(7,muted);doc.text(new Intl.NumberFormat('it-IT',{maximumFractionDigits:1}).format(max*fraction),left-2,yy+1,{align:'right'});}
 items.forEach((item,i)=>{doc.setFillColor(...colors[1]);doc.rect(left+i*bw+bw*.12,base-item.value/max*height,bw*.76,item.value/max*height,'F');if(i%step===0||i===items.length-1){font(7,muted);doc.text(clean(item.label),left+i*bw+bw/2,base+5,{align:'center'});}});y=base+12;

 }
 function dataGrid(title:string,items:{label:string;value:number}[],columns=3){
  if(!items.length)return;space(30);subsection(title);const gap=4,cellWidth=(W-gap*(columns-1))/columns;
  const gridHeader=()=>{space(12);for(let col=0;col<columns;col++){const x=M+col*(cellWidth+gap);doc.setFillColor(...colors[0]);doc.rect(x,y-3,cellWidth,8,'F');font(8,[255,255,255]);doc.text('Periodo',x+2,y+1);doc.text('Messaggi',x+cellWidth-2,y+1,{align:'right'});}y+=10;};
  gridHeader();for(let start=0;start<items.length;start+=columns){if(space(9)){paragraph(title+' · continua',9,blue);gridHeader();}for(let col=0;col<columns;col++){const item=items[start+col];if(!item)continue;const x=M+col*(cellWidth+gap);doc.setFillColor(...soft[(start/columns)%2===0?0:3]);doc.rect(x,y-3,cellWidth,8,'F');font(8.5,ink);doc.text(item.label,x+2,y+1);font(9,blue);doc.text(new Intl.NumberFormat('it-IT').format(item.value),x+cellWidth-2,y+1,{align:'right'});}y+=9;}y+=5;
 }
 function table(){heading('Tutti al tavolo — dati per partecipante');const widths=[42,19,19,24,25,25,24],labels=['Partecipante','Messaggi','Quota %','Parole','Parole/msg','Domande','Emoji'];
 function row(values:string[],isHeader=false,rowIndex=0){const size=isHeader?8:8.5,rows=values.map((v,i)=>lines(v,size,widths[i]-4));const height=Math.max(...rows.map(r=>r.length))*4.3+4;if(space(height+1)&&!isHeader)row(labels,true);doc.setFillColor(...(isHeader?colors[0]:soft[rowIndex%soft.length]));doc.rect(M,y-3,W,height,'F');let x=M;rows.forEach((wrapped,i)=>{wrapped.forEach((line,j)=>paint(line,x+2,y+j*4.3,size,isHeader?[255,255,255]:ink));x+=widths[i];});doc.setDrawColor(225,228,238);doc.line(M,y+height-4,194,y+height-4);y+=height;}
 row(labels,true);for(const [rowIndex,p] of a.participants.entries()){row([p.name,String(p.messages),String(p.share),String(p.words),String(p.avgWords),String(p.questions),String(p.emojis)],false,rowIndex);paragraph(`Link: ${p.links} · Multimedia: ${p.media} · Aperture: ${a.timestamped?p.sessionsStarted:'n.d.'} · Intervallo mediano: ${timeLabel(p.replyMedian)} (${p.replySamples} campioni)`,8,muted,2,W-4);}
 }
 function message(id:number,name:string,text:string,when:string){shown.add(id);space(20);paragraph(`#${id} · ${name} · ${when}`,8.5,blue,5,W-10);paragraph(text,9,ink,5,W-10,true);y+=2;}
 // Illustrated editorial cover. Body remains vector text and charts.
 doc.setFillColor(56,33,62);doc.rect(0,0,210,29,'F');font(15,[255,253,249]);doc.text(PUBLICATION_NAME,M,13);font(8,[210,237,153]);doc.text('IL DOSSIER DEL CHIATTILLO CASERTANO',M,21);doc.setFillColor(...colors[1]);doc.rect(0,29,210,3,'F');
 doc.setFillColor(...soft[0]);doc.rect(M,41,178,88,'F');
 if(artwork)doc.addImage(artwork.portraitDataUrl,'JPEG',M,41,88,88,'sebastiano-portrait');
 font(10,colors[1]);doc.text(isDemo?'DEMO / CHAT INVENTATA':'IL DOSSIER DELLA CHAT',artwork?111:M+7,53);
 font(24,ink);doc.text(['Il parere','non richiesto.'],artwork?111:M+7,70,{lineHeightFactor:1.15});
 font(9,muted);doc.text(['Messaggi, dinamiche e prove.','Con un certo sopracciglio.'],artwork?111:M+7,105,{lineHeightFactor:1.7});
 y=146;paragraph(r.headline,24);y+=4;
 paragraph('Una pubblicazione del sito',9,muted);font(12,blue);doc.textWithLink('Sebastiano · il chiattillo casertano',M,y,{url:SITE_URL});y+=9;
 const linkLines=doc.splitTextToSize(SITE_URL, W) as string[];font(8,muted);doc.text(linkLines,M,y);y+=linkLines.length*4+10;
 paragraph(`${a.messages} messaggi · ${a.participants.length} partecipanti · ${dateLabel(a.firstDate)} — ${dateLabel(a.lastDate)}`,9,muted);
 paragraph(`Generato: ${new Date(generatedAt).toLocaleString('it-IT',{timeZone:'Europe/Rome'})} · Tono: ${isDemo?'esempio fisso':tone}`,8.5,muted);
 doc.setFillColor(...colors[1]);doc.rect(M,252,W,20,'F');font(11,[255,255,255]);doc.text('Fatto con garbo. Giudicato con riserva.',M+6,264);
 nextPage();if(data.coverage){paragraph('Copertura della lettura',10,blue);paragraph(coverageText(data.coverage),9,muted);y+=4;}paragraph(isDemo?'DEMO · CHAT INVENTATA':'LA COSA SCOMODA',9,colors[1]);y+=3;paragraph(r.verdict,12);paragraph('Dati calcolati sul testo; commenti e voti sono interpretazioni ironiche dell’AI.',8.5,muted);
 if(data.context?.readerName)paragraph('Lettura per: '+data.context.readerName,9,colors[2]);if(data.context?.question)paragraph('La domanda: '+data.context.question,9,muted);
 if(r.evolution?.length){heading('Come cambia la conversazione');for(const e of r.evolution){subsection((e.period?e.period+' · ':'')+e.title);paragraph(e.analysis);references(e.evidenceIds);}}
 if(r.ambiguities?.length){heading('Le ambiguità, senza alibi');for(const e of r.ambiguities){subsection(e.title);paragraph('La lettura più convincente: '+e.preferredReading,10,colors[0]);paragraph('L’alternativa possibile: '+e.alternativeReading);paragraph('Da chiarire: '+e.whatToClarify,10,colors[1]);references(e.evidenceIds);}}
 if(r.signals?.length){heading('Cosa regge e cosa scricchiola');for(const e of r.signals){subsection((e.kind==='positive'?'Punto di forza · ':'Attrito · ')+e.title);paragraph(e.analysis);references(e.evidenceIds);}}
 heading('La chat in numeri');const metrics=[['Messaggi',a.messages],['Partecipanti',a.participants.length],['Parole',a.words],['Domande',a.questions],['Emoji',a.emojis],['Link',a.links],['Giorni attivi',a.timestamped?a.activeDays:'n.d.'],['Intervallo mediano',timeLabel(a.replyMedian)]];
 for(let row=0;row<2;row++){space(25);for(let col=0;col<4;col++){const [label,value]=metrics[row*4+col],x=M+col*45;doc.setFillColor(...soft[(row*4+col)%soft.length]);doc.rect(x,y-3,42,21,'F');font(14,colors[(row*4+col)%colors.length]);doc.text(clean(value),x+3,y+5);font(7.5,muted);doc.text(String(label),x+3,y+12);}y+=25;}
 paragraph(`Periodo: ${dateLabel(a.firstDate)} — ${dateLabel(a.lastDate)}. Date leggibili: ${a.timestamped}/${a.messages} messaggi. ${a.sessions} sessioni osservate; ${a.replySamples} intervalli utili. ${a.media} segnaposto multimediali.`,9,muted);
 if(a.outOfOrder)paragraph(`${a.outOfOrder} inversioni cronologiche: gli intervalli negativi sono esclusi.`,8.5,muted);
 table();barChart('Chi occupa il salotto',a.participants.slice(0,10).map(p=>({label:p.name,value:p.messages})),'Numero di messaggi; fino ai primi 10 partecipanti. Tutti sono presenti nella tabella.');
 columnChart('A che ora si scrive',a.hourly.map(h=>({label:h.label.slice(0,2),value:h.value})),'Fasce orarie 00–23. Sono inclusi soltanto i messaggi con orario leggibile.');
 dataGrid('Dettaglio per fascia oraria',a.hourly,4);
 const yearly=a.timelineUnit==='mese'&&a.timeline.length>36,yearTotals=new Map<string,number>();if(yearly)for(const item of a.timeline)yearTotals.set(item.label.slice(0,4),(yearTotals.get(item.label.slice(0,4))||0)+item.value);
 columnChart('Il ritmo della conversazione',yearly?Array.from(yearTotals,([label,value])=>({label,value})):a.timeline.map(t=>({label:dateLabel(t.label),value:t.value})),yearly?'Vista per anno dei messaggi presenti nel file. Tutti i valori mensili seguono nella tabella.':`Messaggi per ${a.timelineUnit}; periodi presenti nell’estratto, senza riempire i periodi assenti.`);
 dataGrid('Dettaglio dei messaggi per '+a.timelineUnit,a.timeline.map(t=>({label:dateLabel(t.label),value:t.value})));
 barChart('Le parole che ritornano',a.keywords.slice(0,8),'Occorrenze testuali, escluse parole comuni, nomi, link e segnaposto multimediali.');
 heading('I temi della conversazione — lettura AI');for(const t of r.themes||[]){subsection(t.title);paragraph(t.summary);references(t.evidenceIds);}
 heading('I partecipanti — valutazioni soggettive');paragraph('I voti non misurano il carattere: sono opinioni di Sebastiano sul comportamento testuale. Sono considerate fino a 6 schede principali.',8.5,muted);
 for(const p of r.profiles||[]){subsection(p.name+' · '+p.role);paragraph(p.assessment);for(const rating of p.ratings){space(15);font(9,blue);doc.text(`${rating.label}: ${rating.score}/10`,M,y);doc.setFillColor(...paper);doc.rect(M+70,y-3,70,3,'F');doc.setFillColor(...colors[rating.label==='Chiarezza'?0:rating.label==='Collaborazione'?4:2]);doc.rect(M+70,y-3,rating.score/10*70,3,'F');y+=5;paragraph(rating.reason,9,muted);}references(p.evidenceIds);}
 heading('Le osservazioni di Sebastiano');for(const o of r.observations){subsection(o.title);paragraph(`${o.sourceMessageId?'#'+o.sourceMessageId+' · ':''}${quoteText(o.quote)}`,10,blue,3,W-6);paragraph(o.comment);if(o.sourceMessageId)references([o.sourceMessageId]);}
 heading('Scambi originali dalla chat');for(const e of r.exchanges||[]){subsection(e.title);for(const m of e.messages){const original=entryById.get(m.id);message(m.id,original?.name||m.name,original?.text??m.text,original?entryLabel(original):m.displayTime);}paragraph('Sebastiano commenta: '+e.comment,10,muted);}
 heading('I premi non richiesti');for(const award of r.awards){subsection(award.name+' · '+award.recipient);paragraph(award.reason);}
 heading('Consigli pratici');(r.recommendations||[]).forEach((text,i)=>paragraph(`${i+1}. ${text}`));subsection('Al posto tuo, farei così');paragraph(r.advice,11,blue);if(r.spokenLines?.length){subsection('Due frasi da dire a voce');paragraph('Proposte nuove di Sebastiano, non citazioni della chat.',8.5,muted);for(const line of r.spokenLines)paragraph('«'+line+'»',11,colors[2]);}
 heading('Limiti di questa lettura');for(const limit of r.limitations||[])paragraph('• '+limit,9.5,muted);
 const allIds=pdfReferenceIds(data),appendix=entries.filter(e=>allIds.has(e.id)&&!shown.has(e.id));
 if(appendix.length){heading('Altri messaggi citati nelle valutazioni');for(const e of appendix)message(e.id,e.name,e.text,entryLabel(e));}
 heading('Metodo e note di lettura');for(const method of methods)paragraph('• '+method,8.5,muted);paragraph('Le emoji sono immagini a colori. I messaggi di riferimento sono riportati dal testo caricato; […] segnala eventuali estratti abbreviati nei commenti. I grafici e le tabelle derivano dai dati calcolati, non da immagini generate dall’AI.',8.5,muted);
 nextPage();if(artwork){doc.addImage(artwork.portraitDataUrl,'JPEG',169,28,25,25,'sebastiano-portrait');y=61;}heading('Il verdetto finale di Sebastiano');paragraph(r.finalVerdict||r.advice,11,ink);if(r.closingLine){space(25);y+=5;paragraph(r.closingLine,14,colors[1]);}
 const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);font(8,muted);doc.setDrawColor(225,228,238);doc.line(M,284,194,284);doc.textWithLink('Pubblicazione di Sebastiano · '+(isDemo?'Demo':'Report privato'),M,290,{url:SITE_URL});doc.text(`${i} / ${pages}`,194,290,{align:'right'});}
 return doc;
}
