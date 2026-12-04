import 'server-only';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {cookies} from 'next/headers';
type Ticket={user:string;session:string;stage:'password'|'verified';exp:number};
const name='host_access_ticket';
function signature(value:string){const key=process.env.SUPABASE_SECRET_KEY;if(!key)throw Error('Server not configured');return createHmac('sha256',key).update('host-ticket-v1:'+value).digest('base64url')}
export function sessionId(token:string){try{const data=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString());return typeof data.session_id==='string'&&/^[0-9a-f-]{36}$/i.test(data.session_id)?data.session_id:null}catch{return null}}
export async function writeHostTicket(user:string,session:string,stage:Ticket['stage']){const ttl=stage==='verified'?14400:600;const body=Buffer.from(JSON.stringify({user,session,stage,exp:Date.now()+ttl*1000})).toString('base64url');(await cookies()).set(name,body+'.'+signature(body),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:ttl})}
export async function readHostTicket(user:string,session:string):Promise<Ticket|null>{try{const value=(await cookies()).get(name)?.value;if(!value)return null;const [body,sig]=value.split('.');const a=Buffer.from(sig),b=Buffer.from(signature(body));if(a.length!==b.length||!timingSafeEqual(a,b))return null;const t=JSON.parse(Buffer.from(body,'base64url').toString()) as Ticket;return t.user===user&&t.session===session&&t.exp>Date.now()&&['password','verified'].includes(t.stage)?t:null}catch{return null}}
export async function clearHostTicket(){(await cookies()).delete(name)}
