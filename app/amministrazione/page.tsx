import {requireChatGPTUser} from '../chatgpt-auth';
import AdminPanel from '../../components/admin-panel';
export const dynamic='force-dynamic';
export const metadata={title:'Area tecnica — Sebastiano',robots:{index:false,follow:false}};
export default async function AdministrationPage(){const user=await requireChatGPTUser('/amministrazione');const allowed=(process.env.ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase());if(!allowed.includes(user.email.trim().toLowerCase()))return <main className="admin-page"><section><h1>Accesso riservato</h1><p>Questo account non è autorizzato all’amministrazione.</p></section></main>;return <AdminPanel/>;}
