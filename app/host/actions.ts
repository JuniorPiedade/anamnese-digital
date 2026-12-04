'use server';
import {redirect} from 'next/navigation';
import {supabaseServer} from '../lib/supabase-server';
import {hostSession} from '../lib/host-access';
export async function hostLogin(form:FormData){
 const allowed=process.env.HOST_USER_ID?.trim();
 if(!allowed)redirect('/host/login?error=config');
 const supabase=await supabaseServer();
 const {data,error}=await supabase.auth.signInWithPassword({email:String(form.get('email')||'').trim(),password:String(form.get('password')||'')});
 if(error||!data.user)redirect('/host/login?error=credentials');
 if(data.user.id!==allowed||!data.user.email_confirmed_at){await supabase.auth.signOut({scope:'local'});redirect('/host/login?error=credentials')}
 redirect('/host/login');
}
export async function verifyHost(form:FormData){
 const session=await hostSession();
 if(!session)redirect('/host/login');
 if(session.verified)redirect('/host');
 const code=String(form.get('code')||'').trim();
 if(!/^\d{6}$/.test(code))redirect('/host/login?error=code');
 const {data,error}=await session.supabase.auth.mfa.listFactors();
 const factor=data?.totp.find(f=>f.status==='verified');
 if(error||!factor)redirect('/host/login?error=factor');
 const result=await session.supabase.auth.mfa.challengeAndVerify({factorId:factor.id,code});
 if(result.error)redirect('/host/login?error=code');
 redirect('/host');
}
export async function hostLogout(){const supabase=await supabaseServer();await supabase.auth.signOut({scope:'local'});redirect('/host/login')}
