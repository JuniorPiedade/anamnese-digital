import 'server-only';
import {supabaseServer} from './supabase-server';
import {redirect} from 'next/navigation';
import {sessionId,readHostTicket} from './host-otp';
export async function hostSession(){
 const supabase=await supabaseServer();
 const allowed=process.env.HOST_USER_ID?.trim();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!allowed||!user||user.id!==allowed||!user.email_confirmed_at)return null;
 const {data:{session}}=await supabase.auth.getSession();
 if(!session||session.user.id!==user.id)return null;
 const sid=sessionId(session.access_token);
 if(!sid)return null;
 const ticket=await readHostTicket(user.id,sid);
 const {data:assurance,error:assuranceError}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
 return {supabase,user,sid,passwordVerified:ticket?.stage==='password',verified:ticket?.stage==='verified'||(!assuranceError&&assurance?.currentLevel==='aal2')};
}
export async function requireHost(){
 const session=await hostSession();
 if(!session||!session.verified)redirect('/host/login');
 return session;
}
