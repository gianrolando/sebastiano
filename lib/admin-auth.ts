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
export async function passwordRecord(password:string){
 const salt=crypto.getRandomValues(new Uint8Array(16));const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 const derived=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,256);
 return JSON.stringify({salt:hex(salt),hash:hex(derived),iterations:600000});
}
export async function verifyPassword(password:string,record:string){
 const data=JSON.parse(record) as {salt:string;hash:string;iterations:number};
 const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);const salt=Uint8Array.from(data.salt.match(/../g)||[],n=>parseInt(n,16));
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:data.iterations,hash:'SHA-256'},material,256);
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
export async function readSmallJson(request:Request){const reader=request.body?.getReader();if(!reader)throw Error('Richiesta vuota.');let bytes=0,text='';const decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4096){await reader.cancel();throw Error('Richiesta troppo grande.');}text+=decoder.decode(value,{stream:true});}return JSON.parse(text+decoder.decode());}
export async function sessionAction(request:Request,db:D1Database|null,allowlist?:string){
 const reply=(data:unknown,status=200,extra:Record<string,string>={})=>Response.json(data,{status,headers:{...privateHeaders,...extra}});
 const principal=adminPrincipal(request,allowlist);if(!principal)return reply({error:'Accesso riservato agli amministratori autorizzati.'},403);if(!db)return reply({error:'Archivio tecnico non disponibile.'},503);
 if(request.method==='GET'){const configured=!!await db.prepare("SELECT value FROM admin_config WHERE key = 'password'").first();return reply({configured,authenticated:await authorizedAdmin(request,db,allowlist)});}
 if(!sameOrigin(request)||!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Origine o formato non consentiti.'},403);
 let body;try{body=await readSmallJson(request);}catch{return reply({error:'Richiesta non valida.'},400);}
 if(body.action==='logout')return reply({saved:true},200,{'Set-Cookie':await revokeSession(request,db)});
 if(!validPassword(body.password))return reply({error:'Usa una password o frase di almeno 14 caratteri, massimo 256.'},400);
 const bucket=await digest(principal+':'+Math.floor(Date.now()/900000));
 await db.batch([db.prepare('DELETE FROM admin_attempts WHERE expires_at < ?').bind(Date.now()),db.prepare('INSERT INTO admin_attempts (bucket, attempts, expires_at) VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET attempts = attempts + 1').bind(bucket,Date.now()+900000)]);
 const attempts=await db.prepare('SELECT attempts FROM admin_attempts WHERE bucket = ?').bind(bucket).first<{attempts:number}>();if((attempts?.attempts||0)>10)return reply({error:'Troppi tentativi. Attendi 15 minuti.'},429);
 const config=await db.prepare("SELECT value FROM admin_config WHERE key = 'password'").first<{value:string}>();
 if(body.action==='setup'){
  if(config)return reply({error:'La password amministrativa è già configurata.'},409);
  const stored=await passwordRecord(body.password);const result=await db.prepare("INSERT INTO admin_config (key, value) VALUES ('password', ?) ON CONFLICT(key) DO NOTHING").bind(stored).run();if(result.meta.changes!==1)return reply({error:'Configurazione già completata. Accedi con la password.'},409);
 }else if(body.action!=='login'||!config||!await verifyPassword(body.password,config.value))return reply({error:'Accesso non riuscito.'},401);
 await db.prepare('DELETE FROM admin_attempts WHERE bucket = ?').bind(bucket).run();return reply({authenticated:true},200,{'Set-Cookie':await createSession(db,principal)});
}
