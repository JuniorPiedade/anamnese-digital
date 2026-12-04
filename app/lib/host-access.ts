import 'server-only';
import {supabaseServer} from './supabase-server';
import {redirect} from 'next/navigation';

// Explicit server-only allowlist using immutable Auth user ID, not user-editable metadata.
export async function hostSession(){
 const supabase=await supabaseServer();
 const allowed=process.env.HOST_USER_ID?.trim();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!allowed||!user||user.id!==allowed||!user.email_confirmed_at)return null;
 const {data:assurance,error:assuranceError}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
 return {supabase,user,verified:!assuranceError&&assurance?.currentLevel==='aal2'};
}
export async function requireHost(){
 const session=await hostSession();
 if(!session||!session.verified)redirect('/host/login');
 return session;
}
