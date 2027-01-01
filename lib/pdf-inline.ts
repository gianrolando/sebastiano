import {pdfGraphemes} from './pdf-emoji';
export type PdfRun={text:string;emoji:boolean;width:number};
export type PdfLine=PdfRun[];
export function wrapPdfText(text:string,width:number,measure:(text:string)=>number,emojiWidth:number):PdfLine[]{
 const lines:PdfLine[]=[];let line:PdfLine=[],used=0;
 const push=()=>{while(line.length&&/^\s+$/.test(line.at(-1)!.text)){used-=line.pop()!.width;}lines.push(line);line=[];used=0;};
 const tokens=text.replace(/\r\n?/g,'\n').match(/\n|[^\S\n]+|[^\s]+/gu)||[];
 for(const token of tokens){
  if(token==='\n'){push();continue;}
  const graphemes=pdfGraphemes(token),runs=graphemes.map(g=>({...g,width:g.emoji?emojiWidth:measure(g.text)}));
  const total=runs.reduce((n,r)=>n+r.width,0),whitespace=/^\s+$/.test(token);
  if(whitespace&&!line.length)continue;
  if(used+total>width&&line.length)push();
  if(whitespace&&!line.length)continue;
  for(const run of runs){if(used+run.width>width&&line.length)push();line.push(run);used+=run.width;}
 }
 if(line.length||!lines.length)push();
 return lines.map(runs=>{const merged:PdfLine=[];for(const run of runs){const previous=merged.at(-1);if(previous&&!previous.emoji&&!run.emoji){previous.text+=run.text;previous.width+=run.width;}else merged.push({...run});}return merged;});
}
