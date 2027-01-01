import {readJsonObject,JsonBodyError} from './http';
const encoder=new TextEncoder();
const hex=(bytes:ArrayBuffer|Uint8Array)=>Array.from(new Uint8Array(bytes instanceof Uint8Array?bytes.buffer:bytes)).map(b=>b.toString(16).padStart(2,'0')).join('');
export const ADMIN_COOKIE='__Host-sebastiano_admin';
const SESSION_MS=8*60*60*1000;
export const privateHeaders={'Cache-Control':'private, no-store','Vary':'Cookie, oai-authenticated-user-id','X-Robots-Tag':'noindex, nofollow'};
export async function digest(text:string){return hex(await crypto.subtle.digest('SHA-256',encoder.encode(text)));}
export function adminPrincipal(request:Request,allowlist=process.env.ADMIN_EMAILS||''){
 const email=request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase(),id=request.headers.get('oai-authenticated-user-id');
 return email&&id&&allowlist.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean).includes(email)?id:null;
}
export function sameOrigin(request:Request){return request.headers.get('origin')===new URL(request.url).origin;}
export function validPassword(password:unknown):password is string{return typeof password==='string'&&password.length>=14&&password.length<=256;}
export function normalizeUsername(value:unknown){return typeof value==='string'?value.trim().toLowerCase():'';}
export function validUsername(value:unknown){return /^[a-z0-9][a-z0-9._-]{2,63}$/.test(normalizeUsername(value));}
async function passwordBits(password:string,salt:Uint8Array,iterations:number){
 const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 try{return await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(salt),iterations,hash:'SHA-256'},material,256);}
 catch(error){
  // Hosted Workers can cap native PBKDF2 while local workerd accepts the same parameters.
  if(!(error instanceof Error)||!/iteration|not supported|unsupported/i.test(error.message))throw error;
  const [{pbkdf2Async},{sha256}]=await Promise.all([import('@noble/hashes/pbkdf2.js'),import('@noble/hashes/sha2.js')]);
  const bytes=await pbkdf2Async(sha256,encoder.encode(password),salt,{c:iterations,dkLen:32});
  return Uint8Array.from(bytes).buffer;
 }
}
export async function passwordRecord(password:string){
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const derived=await passwordBits(password,salt,600000);
 return JSON.stringify({salt:hex(salt),hash:hex(derived),iterations:600000});
}
export async function verifyPassword(password:string,record:string){
 const data=JSON.parse(record) as {salt:string;hash:string;iterations:number};
 const salt=Uint8Array.from(data.salt.match(/../g)||[],n=>parseInt(n,16));
 const bits=await passwordBits(password,salt,data.iterations);
 // Web Crypto verifies an HMAC of fixed public text to compare the derived keys.
 const actual=await crypto.subtle.importKey('raw',bits,{name:'HMAC',hash:'SHA-256'},false,['verify']);const expected=await crypto.subtle.importKey('raw',Uint8Array.from(data.hash.match(/../g)||[],n=>parseInt(n,16)),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return crypto.subtle.verify('HMAC',actual,await crypto.subtle.sign('HMAC',expected,encoder.encode('admin-password-check')),encoder.encode('admin-password-check'));
}
export async function runtimeDb(){try{const {env}=await import('cloudflare:workers');return env.DB||null;}catch{return null;}}
function cookieToken(request:Request){const token=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(ADMIN_COOKIE+'='))?.slice(ADMIN_COOKIE.length+1);return token&&/^[a-f0-9]{64}$/.test(token)?token:null;}
export async function authorizedAdmin(request:Request,db:D1Database|null,allowlist?:string){
 const principal=adminPrincipal(request,allowlist),token=cookieToken(request);if(!principal||!token||!db)return false;
 const row=await db.prepare('SELECT principal_hash, expires_at FROM admin_sessions WHERE token_hash = ?').bind(await digest(token)).first<{principal_hash:string;expires_at:number}>();
 return !!row&&row.expires_at>Date.now()&&row.principal_hash===await digest(principal);
}
export async function createSession(db:D1Database,principal:string){const token=hex(crypto.getRandomValues(new Uint8Array(32)));await db.batch([db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').bind(Date.now()),db.prepare('INSERT INTO admin_sessions (token_hash, principal_hash, expires_at) VALUES (?, ?, ?)').bind(await digest(token),await digest(principal),Date.now()+SESSION_MS)]);return `${ADMIN_COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_MS/1000}`;}
export async function revokeSession(request:Request,db:D1Database){const token=cookieToken(request);if(token)await db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await digest(token)).run();return `${ADMIN_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;}
export async function sessionAction(request:Request,db:D1Database|null,allowlist?:string){
 const reply=(data:unknown,status=200,extra:Record<string,string>={})=>Response.json(data,{status,headers:{...privateHeaders,...extra}});
 const principal=adminPrincipal(request,allowlist);if(!principal)return reply({error:'Accesso riservato agli amministratori autorizzati.'},403);if(!db)return reply({error:'Archivio tecnico non disponibile.'},503);
 if(request.method==='GET'){const config=await db.prepare("SELECT value FROM admin_config WHERE key = 'password'").first<{value:string}>();return reply({configured:!!config,usernameConfigured:!!config&&typeof JSON.parse(config.value).usernameHash==='string',authenticated:await authorizedAdmin(request,db,allowlist)});}
 if(!sameOrigin(request)||!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Origine o formato non consentiti.'},403);
 let body;try{body=await readJsonObject(request);}catch(error){return reply({error:'Richiesta non valida.'},error instanceof JsonBodyError?error.status:400);}
 if(body.action==='logout')return reply({saved:true},200,{'Set-Cookie':await revokeSession(request,db)});
 if(!validPassword(body.password))return reply({error:'Usa una password o frase di almeno 14 caratteri, massimo 256.'},400);
 if(!validUsername(body.username))return reply({error:'Usa un nome utente da 3 a 64 caratteri: lettere, numeri, punti, trattini o underscore.'},400);
 const bucket=await digest(principal+':'+Math.floor(Date.now()/900000));
 await db.batch([db.prepare('DELETE FROM admin_attempts WHERE expires_at < ?').bind(Date.now()),db.prepare('INSERT INTO admin_attempts (bucket, attempts, expires_at) VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET attempts = attempts + 1').bind(bucket,Date.now()+900000)]);
 const attempts=await db.prepare('SELECT attempts FROM admin_attempts WHERE bucket = ?').bind(bucket).first<{attempts:number}>();if((attempts?.attempts||0)>10)return reply({error:'Troppi tentativi. Attendi 15 minuti.'},429);
 const config=await db.prepare("SELECT value FROM admin_config WHERE key = 'password'").first<{value:string}>();
 if(body.action==='setup'){
  if(config)return reply({error:'La password amministrativa è già configurata.'},409);
  const stored=JSON.stringify({...JSON.parse(await passwordRecord(body.password)),usernameHash:await digest(normalizeUsername(body.username))});const result=await db.prepare("INSERT INTO admin_config (key, value) VALUES ('password', ?) ON CONFLICT(key) DO NOTHING").bind(stored).run();if(result.meta.changes!==1)return reply({error:'Configurazione già completata. Accedi con le credenziali.'},409);
 }else{
  if(body.action!=='login'||!config)return reply({error:'Accesso non riuscito.'},401);
  const record=JSON.parse(config.value),usernameHash=await digest(normalizeUsername(body.username));
  const passwordMatches=await verifyPassword(body.password,config.value);
  if(!passwordMatches||(record.usernameHash&&record.usernameHash!==usernameHash))return reply({error:'Accesso non riuscito.'},401);
  // Existing password-only installations choose a username after verifying their password.
  if(!record.usernameHash){const result=await db.prepare("UPDATE admin_config SET value = ? WHERE key = 'password' AND value = ?").bind(JSON.stringify({...record,usernameHash}),config.value).run();if(result.meta.changes!==1)return reply({error:'Credenziali aggiornate. Riprova ad accedere.'},409);}
 }
 await db.prepare('DELETE FROM admin_attempts WHERE bucket = ?').bind(bucket).run();return reply({authenticated:true},200,{'Set-Cookie':await createSession(db,principal)});
}
