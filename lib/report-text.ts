import {PUBLICATION_NAME} from './site';
import {quoteText} from './editorial';
import {dateLabel,timeLabel,methods,type Analytics,type Entry} from './analytics';
import type {Report} from './report-types';
import {coverageText,type SourceCoverage} from './source-selection';
import type {ReportContext} from './report-context';
export type ReportDocument={report:Report;analytics:Analytics;entries:Entry[];isDemo:boolean;generatedAt:string;tone:string;context?:ReportContext;coverage?:SourceCoverage;analysisId?:string|null};
export function reportText({report:r,analytics:a,isDemo,tone,coverage}:ReportDocument){
 return [PUBLICATION_NAME,`SEBASTIANO — IL CHIATTILLO CASERTANO`,isDemo?'DEMO · CHAT INVENTATA':`REPORT AI · tono ${tone}`,r.headline,coverage?coverageText(coverage):'',r.verdict,
 'DATI CALCOLATI',`Messaggi: ${a.messages} · Partecipanti: ${a.participants.length} · Parole: ${a.words} · Domande: ${a.questions} · Emoji: ${a.emojis} · Link: ${a.links} · Multimedia: ${a.media}`,`Periodo: ${dateLabel(a.firstDate)} — ${dateLabel(a.lastDate)} · Messaggi datati: ${a.timestamped}/${a.messages} · Giorni attivi: ${a.activeDays} · Intervallo mediano: ${timeLabel(a.replyMedian)} (${a.replySamples} campioni)`,
 ...a.participants.map(p=>`${p.name}: ${p.messages} messaggi (${p.share}%), ${p.words} parole, ${p.avgWords} parole/msg, ${p.questions} domande, ${p.emojis} emoji, ${p.links} link, ${p.sessionsStarted} aperture, intervallo mediano ${timeLabel(p.replyMedian)} (${p.replySamples} campioni)`),
 'GRAFICI: DATI DI ORIGINE',`Messaggi per fascia oraria: ${a.hourly.map(h=>`${h.label}=${h.value}`).join('; ')}`,`Andamento per ${a.timelineUnit}: ${a.timeline.map(t=>`${dateLabel(t.label)}=${t.value}`).join('; ')||'non disponibile'}`,`Termini ricorrenti: ${a.keywords.map(k=>`${k.label}=${k.value}`).join('; ')||'non disponibili'}`,
 'COME CAMBIA LA CONVERSAZIONE',...(r.evolution||[]).map(e=>`${e.period||''} · ${e.title}\n${e.analysis}\nRiferimenti: ${e.evidenceIds.join(', ')}`),'TEMI DELLA CONVERSAZIONE',...(r.themes||[]).map(t=>`${t.title}\n${t.summary}\nMessaggi di riferimento: ${t.evidenceIds.join(', ')}`),
 'LE AMBIGUITÀ',...(r.ambiguities||[]).map(e=>`${e.title}\nLettura più convincente: ${e.preferredReading}\nAlternativa: ${e.alternativeReading}\nDa chiarire: ${e.whatToClarify}\nRiferimenti: ${e.evidenceIds.join(', ')}`),'COSA REGGE E COSA SCRICCHIOLA',...(r.signals||[]).map(e=>`${e.kind==='positive'?'Punto di forza':'Attrito'} · ${e.title}\n${e.analysis}\nRiferimenti: ${e.evidenceIds.join(', ')}`),'VALUTAZIONI DI SEBASTIANO · INTERPRETAZIONI AI',...(r.profiles||[]).map(p=>`${p.name} · ${p.role}\n${p.assessment}\n${p.ratings.map(v=>`${v.label}: ${v.score}/10 — ${v.reason}`).join('\n')}\nMessaggi di riferimento: ${p.evidenceIds.join(', ')}`),
 'OSSERVAZIONI',...r.observations.map(o=>`${o.title}\n${o.sourceMessageId?'Messaggio #'+o.sourceMessageId+'\n':''}${quoteText(o.quote)}\n${o.comment}`),
 'SCAMBI DALLA CHAT',...(r.exchanges||[]).map(e=>`${e.title}\n${e.messages.map(m=>`#${m.id} · ${m.name} · ${m.displayTime}\n${m.text}`).join('\n\n')}\nLettura di Sebastiano: ${e.comment}`),
 'PREMI NON RICHIESTI',...r.awards.map(a=>`${a.name}: ${a.recipient}\n${a.reason}`),
 'CONSIGLI PRATICI',...(r.recommendations||[]),'IL CONSIGLIO NON RICHIESTO',r.advice,'DUE FRASI DA DIRE A VOCE',...(r.spokenLines||[]),'LIMITI DI QUESTA LETTURA',...(r.limitations||[]),'COME LEGGERE I DATI',...methods,'IL VERDETTO FINALE',r.finalVerdict||r.advice,r.closingLine||''].join('\n\n');
}
