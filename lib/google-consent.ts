export const GOOGLE_TAG_ID='GTM-KND768L4';
type ConsentWindow=Window & {dataLayer?:unknown[];gtag?:(...args:unknown[])=>void};
/** Basic consent mode: even Google's script is absent until Analytics is accepted. */
export function applyAnalyticsConsent(accepted:boolean,win:ConsentWindow=window as ConsentWindow,doc:Document=document){
 const loaded=doc.getElementById('sebastiano-google-tag');
 if(!accepted&&!loaded)return;
 win.dataLayer=win.dataLayer||[];
 win.gtag=win.gtag||function(){win.dataLayer!.push(arguments);};
 const consent={analytics_storage:accepted?'granted':'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
 win.gtag('consent',loaded?'update':'default',consent);
 if(!accepted){
  // Google has already executed; revoke immediately, clear identifiers, then unload it.
  loaded?.remove();
  return;
 }
 if(loaded)return;
 win.gtag('set','allow_google_signals',false);
 win.gtag('set','allow_ad_personalization_signals',false);
 win.gtag('js',new Date());
 const script=doc.createElement('script');script.id='sebastiano-google-tag';script.async=true;script.src=`https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`;doc.head.appendChild(script);
}
export function clearAnalyticsCookies(doc:Document=document,hostname=location.hostname){
 const domains=['',hostname,...hostname.split('.').map((_,i,a)=>a.slice(i).join('.')).filter(d=>d.includes('.'))];
 const names=doc.cookie.split(';').map(s=>s.trim().split('=')[0]).filter(n=>/^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/.test(n));
 for(const name of names)for(const domain of new Set(domains))for(const prefix of domain?['','.' ]:[''])doc.cookie=`${name}=; Max-Age=0; Path=/; SameSite=Lax${domain?`; Domain=${prefix}${domain}`:''}`;
}
