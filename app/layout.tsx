import type { Metadata } from 'next';
import './globals.css';
import 'vanilla-cookieconsent/dist/cookieconsent.css';
import './themes.css';
import './privacy.css';
import {SiteShell} from '../components/site-shell';
export const metadata:Metadata={metadataBase:new URL('https://dilloasebastiano.it'),title:'Dillo a Sebastiano — Il chiattillo casertano',description:'Carica la tua chat WhatsApp e ascolta il consiglio di Sebastiano. La chat è tua. Il giudizio è suo.',openGraph:{url:'https://dilloasebastiano.it/',type:'website',locale:'it_IT',siteName:'Dillo a Sebastiano',title:'Dillo a Sebastiano',description:'Carica la tua chat WhatsApp e ascolta il consiglio di Sebastiano. La chat è tua. Il giudizio è suo.',images:[{url:'https://dilloasebastiano.it/sebastiano-social.jpg',width:1200,height:630,type:'image/jpeg',alt:'Dillo a Sebastiano. La chat è tua. Il giudizio è suo. Sebastiano davanti alla Reggia di Caserta.'}]},twitter:{card:'summary_large_image',title:'Dillo a Sebastiano',description:'La chat è tua. Il giudizio è suo. Carica la tua chat WhatsApp e ascolta il consiglio.',images:['https://dilloasebastiano.it/sebastiano-social.jpg']},icons:{icon:[{url:'/sebastiano-favicon.png',sizes:'64x64',type:'image/png'},{url:'/favicon.ico',sizes:'16x16 32x32 48x48 64x64',type:'image/x-icon'}],shortcut:'/favicon.ico',apple:{url:'/sebastiano-logo.png',sizes:'256x256',type:'image/png'}}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="it" suppressHydrationWarning><body><SiteShell>{children}</SiteShell></body></html>;}
