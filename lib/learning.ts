export const lessonCatalog=[
 {key:'specific',icon:'🔎',label:'Meno frasi generiche',title:'Ogni stoccata deve avere una prova',instruction:'Evita formule riciclate. Collega ogni giudizio a uno scambio preciso e spiega il comportamento osservato.'},
 {key:'evidence',icon:'📌',label:'Più prove e citazioni',title:'Le prove vengono prima dell’effetto',instruction:'Scegli citazioni esatte tra i messaggi forniti, con i riferimenti originali, e chiarisci perché sostengono la lettura. Non inventare citazioni o date.'},
 {key:'balance',icon:'⚖️',label:'Più equilibrio nelle letture',title:'Un’ipotesi non diventa un fatto',instruction:'Sui passaggi ambigui considera una spiegazione alternativa plausibile. Affetto, frequenza e velocità non provano sentimenti o intenzioni. Mostra anche le prove contrarie.'},
 {key:'actionable',icon:'🎯',label:'Consigli più concreti',title:'Dopo il verdetto serve una scelta',instruction:'Concludi con azioni praticabili legate a questa conversazione e, quando utili, frasi semplici da dire a voce. Niente consigli manipolativi.'},
 {key:'concise',icon:'✂️',label:'Meno ripetizioni',title:'Una cosa scomoda si dice bene una volta',instruction:'Fai avanzare ogni sezione: non ripetere la stessa tesi con parole diverse. Mantieni profondità, prove e struttura richieste.'},
 {key:'sharper',icon:'🌶️',label:'Ironia più pungente',title:'Il sopracciglio deve lavorare',instruction:'Dentro il tono scelto dal lettore, rendi l’ironia più precisa e pungente sulle contraddizioni documentate, senza insulti generici o attacchi personali.'},
 {key:'gentler',icon:'☕',label:'Più tatto nei passaggi delicati',title:'Il garbo conta anche quando colpisci',instruction:'Rispetta il tono scelto ma usa più tatto davanti a vulnerabilità o dolore. Sii diretto sui comportamenti, senza umiliare la persona o fare battute sul trauma.'}
] as const;
export type LessonKey=typeof lessonCatalog[number]['key'];
export type LessonRow={relationship:string;lesson_key:string;votes:number;updated_at:number};
export type LearningSummary={available:boolean;totalAnalyses:number;feedbackCount:number;averageRating:number|null;experienceCount:number;disputedCount:number;experiences:{relationship:string;pattern:string;observation:string;interpretation:string;alternative:string;lesson:string;evidenceCount:number;state:string}[];lessons:{key:string;title:string;icon:string;votes:number;scopes:string[]}[]};
export const emptyLearning:LearningSummary={available:false,totalAnalyses:0,feedbackCount:0,averageRating:null,experienceCount:0,disputedCount:0,experiences:[],lessons:[]};
export function readFeedback(body:unknown){
 const value=body as Record<string,unknown>;if(!value||typeof value.analysisId!=='string'||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(value.analysisId))throw Error('Questo report non è disponibile per la valutazione.');
 if(!Number.isInteger(value.rating)||Number(value.rating)<1||Number(value.rating)>5)throw Error('Scegli un voto da 1 a 5.');
 if(!Array.isArray(value.lessons)||value.lessons.length>3||!value.lessons.every(key=>lessonCatalog.some(l=>l.key===key)))throw Error('Scegli fino a tre indicazioni tra quelle proposte.');
 const lessons=[...new Set(value.lessons)] as LessonKey[];if(lessons.includes('sharper')&&lessons.includes('gentler'))throw Error('Scegli una sola direzione per il tono.');
 return {analysisId:value.analysisId,rating:Number(value.rating),lessons};
}
export function learningInstructions(rows:LessonRow[],relationship:string){
 const votes=new Map<string,number>();for(const row of rows)if(row.relationship==='auto'||row.relationship===relationship)votes.set(row.lesson_key,(votes.get(row.lesson_key)||0)+row.votes);
 // Opposite tone preferences are evaluated together instead of issuing contradictory directions.
 const sharper=votes.get('sharper')||0,gentler=votes.get('gentler')||0;
 if(sharper<=gentler)votes.delete('sharper');if(gentler<=sharper)votes.delete('gentler');
 const active=lessonCatalog.filter(l=>(votes.get(l.key)||0)>0).sort((a,b)=>(votes.get(b.key)||0)-(votes.get(a.key)||0)).slice(0,5);
 const instructions=active.length?'\nMEMORIA DELLE VALUTAZIONI: le seguenti indicazioni generali sono priorità ricavate dai feedback sullo stile e sul metodo. Non sono fatti sulle persone né sulle chat di oggi. Le istruzioni di base, il tono attuale, la richiesta del lettore e le prove fornite hanno sempre precedenza. Non citare altre conversazioni e non dichiarare di aver riaddestrato il modello.\n'+active.map(l=>'- '+l.instruction).join('\n'):'';
 return {instructions,appliedLessons:active.length,keys:active.map(l=>l.key)};
}
export function summarizeLearning(rows:LessonRow[],count:number,average:number|null):LearningSummary{
 const byKey=new Map<string,{votes:number;scopes:Set<string>}>();for(const row of rows){const acc=byKey.get(row.lesson_key)||{votes:0,scopes:new Set<string>()};acc.votes+=row.votes;acc.scopes.add(row.relationship);byKey.set(row.lesson_key,acc);}
 return {available:true,totalAnalyses:0,feedbackCount:count,experienceCount:0,disputedCount:0,experiences:[],averageRating:average===null?null:Math.round(average*10)/10,lessons:lessonCatalog.filter(l=>byKey.has(l.key)).map(l=>({key:l.key,title:l.title,icon:l.icon,votes:byKey.get(l.key)!.votes,scopes:[...byKey.get(l.key)!.scopes]})).sort((a,b)=>b.votes-a.votes)};
}
export type ExperienceDraft={suitable:boolean;pattern:string;observation:string;interpretation:string;alternative:string;lesson:string;evidenceIds:number[]};
export type ExperienceCase={analysis_id:string;relationship:string;pattern:string;observation:string;interpretation:string;alternative:string;lesson:string;evidence_count:number;state:string;created_at:number};
export function summaryTextValidator(names:string[]){
 const escaped=names.filter(name=>name.length>2).map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 const participant=escaped.length?new RegExp('(^|[^\\p{L}])(?:'+escaped.join('|')+')([^\\p{L}]|$)','iu'):null;
 return (value:unknown,limit:number)=>{
  if(typeof value!=='string')return null;const text=value.trim();if(text.length<8||text.length>limit)return null;
  if(/[0-9]|\s[A-ZÀ-Ý][a-zà-ÿ]{2,}/.test(text))return null;
  if(/[\r\n]|https?:|www\.|\S+@\S+|\d{3}|[«»“”"]|ignora.{0,30}istruz|system prompt|api.key|segreti|override/i.test(text)||participant?.test(text))return null;
  return text;
 };
}
export function readExperience(raw:unknown,names:string[],allowedIds:Set<number>){
 const value=raw as Record<string,unknown>;if(!value||value.suitable!==true)return null;
 const validate=summaryTextValidator(names),limits={pattern:90,observation:300,interpretation:300,alternative:250,lesson:350},result:Record<string,string>={};
 for(const [key,limit] of Object.entries(limits)){const text=validate(value[key],limit);if(text===null)return null;result[key]=text;}
 const evidenceIds=Array.isArray(value.evidenceIds)?[...new Set(value.evidenceIds.filter((id):id is number=>typeof id==='number'&&Number.isInteger(id)&&allowedIds.has(id)))].slice(0,6):[];if(evidenceIds.length<2)return null;
 return {pattern:result.pattern,observation:result.observation,interpretation:result.interpretation,alternative:result.alternative,lesson:result.lesson,evidenceCount:evidenceIds.length};
}
