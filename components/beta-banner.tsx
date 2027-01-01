'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState} from 'react';
import {BETA_UPLOAD_LIMIT,type BetaStatus} from '../lib/beta-types';
type BetaContextValue={quota:BetaStatus|null;unavailable:boolean;refresh:()=>Promise<void>};
const BetaContext=createContext<BetaContextValue>({quota:null,unavailable:false,refresh:async()=>{}});
export const useBetaQuota=()=>useContext(BetaContext);
export function BetaProvider({children}:{children:React.ReactNode}){
 const [quota,setQuota]=useState<BetaStatus|null>(null),[unavailable,setUnavailable]=useState(false),version=useRef(0);
 const refresh=useCallback(async()=>{const current=++version.current;try{const response=await fetch('/api/beta',{cache:'no-store'});if(!response.ok)throw Error('quota');const value=await response.json() as BetaStatus;if(!Number.isInteger(value.remaining)||value.remaining<0||value.remaining>BETA_UPLOAD_LIMIT||value.total!==BETA_UPLOAD_LIMIT)throw Error('quota');if(current===version.current){setQuota(value);setUnavailable(false);}}catch{if(current===version.current){setQuota(null);setUnavailable(true);}}},[]);
 useEffect(()=>{void refresh();const update=()=>{if(document.visibilityState==='visible')void refresh();};const timer=setInterval(update,15000);window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);return()=>{version.current++;clearInterval(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update);};},[refresh]);
 return <BetaContext.Provider value={{quota,unavailable,refresh}}>{children}</BetaContext.Provider>;
}
export function BetaBanner(){
 const {quota,unavailable,refresh}=useBetaQuota(),closed=quota?.remaining===0;
 return <aside className={'beta-banner'+(closed?' beta-closed':'')} aria-label="Beta testing di Sebastiano"><div className="beta-inner"><div className="beta-identity"><img src="/sebastiano-logo.png" width="64" height="64" alt=""/><span className="beta-badge">BETA<br/>TESTING</span></div><div className="beta-copy"><p>{closed?'Il salotto è pieno.':'Sebastiano è in prova.'}<br/>{closed?'Sebastiano si riordina il ciuffo.':'Il sopracciglio no.'}</p><span>{closed?'I posti della beta sono terminati.':`${BETA_UPLOAD_LIMIT} upload di chat disponibili per la beta.`}</span></div><div className="beta-counter"><div><strong>{quota?.remaining.toLocaleString('it-IT')??'…'}</strong><span>UPLOAD RIMASTI</span></div>{quota?<><div className="beta-meter" role="meter" aria-label="Upload disponibili nella beta" aria-valuemin={0} aria-valuemax={quota.total} aria-valuenow={quota.remaining} aria-valuetext={`${quota.remaining} su ${quota.total} upload disponibili`}><i style={{width:quota.remaining/quota.total*100+'%'}}/><span aria-hidden="true"/></div><p>{quota.remaining} su {quota.total} disponibili</p></>:<p>{unavailable?<button type="button" onClick={()=>void refresh()}>Contatore non disponibile · Riprova</button>:'Aggiorno la disponibilità…'}</p>}</div></div></aside>;
}
