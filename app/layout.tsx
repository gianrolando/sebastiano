import type { Metadata } from 'next';
import './globals.css';
import './themes.css';
import {SiteShell} from '../components/site-shell';
export const metadata:Metadata={title:'Sebastiano — Il chiattillo casertano',description:'La tua chat. Il suo parere non richiesto. Un esperimento di ironia casertana.',icons:{icon:[{url:'/sebastiano-favicon.png',sizes:'64x64',type:'image/png'},{url:'/favicon.ico',sizes:'16x16 32x32 48x48 64x64',type:'image/x-icon'}],shortcut:'/favicon.ico',apple:{url:'/sebastiano-logo.png',sizes:'256x256',type:'image/png'}}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="it" suppressHydrationWarning><head><script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KND768L4"/><script id="google-tag-init" dangerouslySetInnerHTML={{__html:"window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date());"}}/></head><body><SiteShell>{children}</SiteShell></body></html>;}
