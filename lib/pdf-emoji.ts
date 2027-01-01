import type {ReportDocument} from './report-text';

export type PdfEmojiImages=Record<string,string>;
export const pdfSectionIcons:Record<string,string>={
 'Come cambia la conversazione':'🧵','Le ambiguità, senza alibi':'🔎','Cosa regge e cosa scricchiola':'🚩',
 'La chat in numeri':'📊','Tutti al tavolo — dati per partecipante':'💬','Chi occupa il salotto':'🗣️',
 'A che ora si scrive':'🕒','Il ritmo della conversazione':'📅','Le parole che ritornano':'💭',
 'I temi della conversazione — lettura AI':'🧶','I partecipanti — valutazioni soggettive':'🕶️',
 'Le osservazioni di Sebastiano':'👀','Scambi originali dalla chat':'💬','I premi non richiesti':'🏆',
 'Consigli pratici':'☕','Limiti di questa lettura':'📌','Metodo e note di lettura':'📐',
 'Il verdetto finale di Sebastiano':'🌶️'
};
const segmenter=new Intl.Segmenter('it',{granularity:'grapheme'});
const emojiPattern=/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;
export function pdfGraphemes(text:string){return Array.from(segmenter.segment(text),s=>({text:s.segment,emoji:emojiPattern.test(s.segment)}));}
export function pdfReferenceIds({report:r}:ReportDocument){return new Set([
 ...(r.themes||[]).flatMap(x=>x.evidenceIds),...(r.profiles||[]).flatMap(x=>x.evidenceIds),
 ...(r.evolution||[]).flatMap(x=>x.evidenceIds),...(r.ambiguities||[]).flatMap(x=>x.evidenceIds),
 ...(r.signals||[]).flatMap(x=>x.evidenceIds),...r.observations.flatMap(x=>x.sourceMessageId===undefined?[]:[x.sourceMessageId]),
 ...(r.exchanges||[]).flatMap(x=>x.messages.map(m=>m.id))
 ]);}
export function collectPdfEmojis(data:ReportDocument){
 const values:string[]=[];function visit(value:unknown){if(typeof value==='string')values.push(value);else if(Array.isArray(value))value.forEach(visit);else if(value&&typeof value==='object')Object.values(value).forEach(visit);}
 visit(data.report);visit(data.analytics);visit(data.context);visit(pdfSectionIcons);
 const ids=pdfReferenceIds(data);for(const entry of data.entries)if(ids.has(entry.id)){values.push(entry.name,entry.text);}
 return [...new Set(values.flatMap(value=>pdfGraphemes(value).filter(g=>g.emoji).map(g=>g.text)))];
}
// Render only the used glyphs, locally at download time. No chat text or emoji
// requests go to a CDN; compound sequences remain one image.
export async function renderPdfEmojiImages(data:ReportDocument):Promise<PdfEmojiImages>{
 await document.fonts.ready;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Impossibile preparare le emoji del PDF.');
 ctx.font='76px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const images:PdfEmojiImages={};for(const emoji of collectPdfEmojis(data)){ctx.clearRect(0,0,96,96);ctx.fillText(emoji,48,50);images[emoji]=canvas.toDataURL('image/png');}
 return images;
}
