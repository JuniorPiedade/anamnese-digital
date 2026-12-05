'use server';
import {redirect} from 'next/navigation';
import {createClient} from '@supabase/supabase-js';
import {supabaseServer} from '../lib/supabase-server';
import {hostSession} from '../lib/host-access';
import {sessionId,writeHostTicket,clearHostTicket} from '../lib/host-otp';
function otpClient(){return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})}
function dbClient(){return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false,autoRefreshToken:false}})}
export async function hostLogin(form:FormData){
 const allowed=process.env.HOST_USER_ID?.trim();
 if(!allowed)redirect('/host/login?error=config');
 await clearHostTicket();
 const supabase=await supabaseServer();
 const {data,error}=await supabase.auth.signInWithPassword({email:String(form.get('email')||'').trim(),password:String(form.get('password')||'')});
 if(error||!data.user||!data.session)redirect('/host/login?error=credentials');
 const sid=sessionId(data.session.access_token);
 if(data.user.id!==allowed||!data.user.email_confirmed_at||!sid){await supabase.auth.signOut({scope:'local'});redirect('/host/login?error=credentials')}
 await writeHostTicket(data.user.id,sid,'password');
 redirect('/host/login');
}
export async function sendHostCode(){
 const s=await hostSession();
 if(!s||!s.passwordVerified||!s.user.email)redirect('/host/login?error=password');
 const {data,error}=await dbClient().rpc('issue_host_email',{p_user:s.user.id,p_session:s.sid,p_digest:'native-otp'});
 if(error)redirect('/host/login?error=config');
 if(!data)redirect('/host/login?error=rate');
 const sent=await otpClient().auth.signInWithOtp({email:s.user.email,options:{shouldCreateUser:false}});
 if(sent.error)redirect('/host/login?error=delivery');
 redirect('/host/login?sent=1');
}
export async function verifyHost(form:FormData){
 const s=await hostSession();
 if(!s||!s.passwordVerified||!s.user.email)redirect('/host/login?error=password');
 const code=String(form.get('code')||'').trim();
 if(!/^\d{6,8}$/.test(code))redirect('/host/login?error=code');
 const db=dbClient();
 const {data:attempt,error}=await db.rpc('reserve_host_otp_attempt',{p_user:s.user.id,p_session:s.sid});
 if(error){console.error('HOST OTP reserve failed',error.code);redirect('/host/login?error=config')}
 if(!attempt)redirect('/host/login?error=expired');
 const client=otpClient();
 const result=await client.auth.verifyOtp({email:s.user.email,token:code,type:'email'});
 if(result.error||result.data.user?.id!==s.user.id||!result.data.session)redirect('/host/login?error=code');
 await client.auth.signOut({scope:'local'});
 const {data:confirmed,error:confirmError}=await db.rpc('complete_host_otp',{p_user:s.user.id,p_session:s.sid,p_issued:attempt});
 if(confirmError){console.error('HOST OTP completion failed',confirmError.code);redirect('/host/login?error=config')}
 if(!confirmed)redirect('/host/login?error=expired');
 await writeHostTicket(s.user.id,s.sid,'verified');
 redirect('/host');
}
export async function hostLogout(){
 const s=await hostSession();
 if(s){const {error}=await dbClient().from('host_email_challenges').delete().eq('user_id',s.user.id).eq('session_id',s.sid);if(error)console.error('HOST challenge revocation failed',error.code)}
 await clearHostTicket();const supabase=await supabaseServer();await supabase.auth.signOut({scope:'local'});redirect('/host/login');
}
