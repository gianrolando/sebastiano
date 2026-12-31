import type { Metadata } from 'next';
import './globals.css';
import './themes.css';
import {SiteShell} from '../components/site-shell';
export const metadata:Metadata={title:'Sebastiano — Il chiattillo casertano',description:'La tua chat. Il suo parere non richiesto. Un esperimento di ironia casertana.',icons:{icon:'/sebastiano-icon.png'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="it" suppressHydrationWarning><body><SiteShell>{children}</SiteShell></body></html>;}
