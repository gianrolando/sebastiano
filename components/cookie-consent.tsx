'use client';
import {useEffect} from 'react';
import * as CookieConsent from 'vanilla-cookieconsent';
import {applyAnalyticsConsent,clearAnalyticsCookies} from '../lib/google-consent';
let started=false;
export function CookieBanner(){
 useEffect(()=>{
  if(started)return;started=true;
  const sync=()=>{const accepted=CookieConsent.acceptedCategory('analytics');applyAnalyticsConsent(accepted);if(!accepted)clearAnalyticsCookies();};
  void CookieConsent.run({
   mode:'opt-in',revision:1,autoShow:true,
   cookie:{name:'cc_cookie',domain:(location.hostname==='dilloasebastiano.it'||location.hostname==='www.dilloasebastiano.it')?'dilloasebastiano.it':'',path:'/',sameSite:'Lax',secure:true,expiresAfterDays:183},
   guiOptions:{consentModal:{layout:'box',position:'bottom left',equalWeightButtons:true,flipButtons:false},preferencesModal:{layout:'box',equalWeightButtons:true}},
   onConsent:sync,
   onChange:({changedCategories})=>{sync();if(changedCategories.includes('analytics')&&!CookieConsent.acceptedCategory('analytics'))location.reload();},
   categories:{necessary:{enabled:true,readOnly:true},analytics:{enabled:false,autoClear:{cookies:[{name:/^_ga/},{name:'_gid'},{name:/^_gat/}]}}},
   language:{default:'it',translations:{it:{
    consentModal:{title:'Due parole sui cookie.',description:'I cookie tecnici fanno funzionare il salotto. Con il tuo consenso usiamo anche Google Analytics per capire come viene visitato il sito. Puoi rifiutare e caricare ugualmente la tua chat.',acceptAllBtn:'Accetta tutti',acceptNecessaryBtn:'Rifiuta non necessari',showPreferencesBtn:'Personalizza',footer:'<a href="/privacy-policy">Privacy policy</a><a href="/cookie-policy">Cookie policy</a>'},
    preferencesModal:{title:'Il sopracciglio è suo. La scelta è tua.',acceptAllBtn:'Accetta tutti',acceptNecessaryBtn:'Rifiuta non necessari',savePreferencesBtn:'Salva le preferenze',closeIconLabel:'Chiudi preferenze',sections:[
     {title:'Scegli quali cookie usare',description:'La scelta vale per 183 giorni. Puoi modificarla dal link “Preferenze cookie” in fondo a ogni pagina. Il consenso ai cookie è separato dalla conferma di invio della chat all’AI.'},
     {title:'Tecnici · sempre attivi',description:'Memorizzano la scelta sui cookie e il tema e proteggono l’accesso all’amministrazione. Non richiedono il consenso.',linkedCategory:'necessary'},
     {title:'Statistiche · Google Analytics',description:'Misurano visite, pagine e interazioni tramite Google Tag Manager. Il tag Google si carica soltanto se accetti questa categoria. Non usiamo categorie pubblicitarie. Se revochi il consenso, la pagina viene ricaricata: salva prima il report eventualmente aperto.',linkedCategory:'analytics'},
     {title:'Chi se ne occupa',description:'Università Popolare per lo Sport e il Terzo Settore a.s.d. a.p.s., via Vincenzo Gemito n.105, Caserta. <a href="mailto:sebastiano@dilloasebastiano.it">sebastiano@dilloasebastiano.it</a>. Leggi la <a href="/cookie-policy">Cookie policy</a> e la <a href="/privacy-policy">Privacy policy</a>.'}
    ]}
   }}}
  }).catch(()=>{started=false;});
 },[]);return null;
}
export function CookiePreferences(){return <button type="button" className="cookie-preferences" onClick={()=>CookieConsent.showPreferences()}>Preferenze cookie</button>}
