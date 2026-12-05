import 'server-only';
import {createClient} from '@supabase/supabase-js';
import {supabaseServer} from './supabase-server';
import {redirect} from 'next/navigation';
import {sessionId,readHostTicket} from './host-otp';
export function hostDatabase(){
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
export async function hostSession(){
 const supabase=await supabaseServer();
 const allowed=process.env.HOST_USER_ID?.trim();
 if(!allowed)return null;
 const {data:{session}}=await supabase.auth.getSession();
 if(!session)return null;
 const {data:{user},error}=await supabase.auth.getUser(session.access_token);
 if(error||!user||user.id!==allowed||!user.email_confirmed_at)return null;
 const sid=sessionId(session.access_token);
 if(!sid)return null;
 const ticket=await readHostTicket(user.id,sid);
 let verified=false;
 if(ticket?.stage==='verified'){
  const {data,error:dbError}=await hostDatabase().from('host_email_challenges').select('verified_until').eq('user_id',user.id).eq('session_id',sid).eq('code_digest','native-otp').gt('verified_until',new Date().toISOString()).maybeSingle();
  if(dbError)console.error('HOST session verification failed',dbError.code);
  verified=!dbError&&!!data;
 }
 return {supabase,user,sid,passwordVerified:ticket?.stage==='password',verified};
}
export async function requireHost(){
 const session=await hostSession();
 if(!session||!session.verified)redirect('/host/login');
 return session;
}
