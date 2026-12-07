'use server';
import {redirect} from 'next/navigation';
import {supabaseServer} from '../lib/supabase-server';
export async function login(form:FormData){
 const email=String(form.get('email')||'').trim();
 const password=String(form.get('password')||'');
 const supabase=await supabaseServer();
 const {error}=await supabase.auth.signInWithPassword({email,password});
 if(error){
  console.error('Professional sign-in failed',error.code||'unknown',error.status);
  redirect('/admin/login?error='+(error.code==='email_not_confirmed'?'confirmation':error.status===429?'rate':!error.status||error.status>=500||error.name==='AuthRetryableFetchError'?'connection':'1'));
 }
 const {data:user}=await supabase.auth.getUser();
 const {data:studio,error:accessError}=await supabase.from('establishments').select('id').eq('owner_id',user.user?.id||'').maybeSingle();
 if(accessError||!studio){if(accessError)console.error('Professional establishment lookup failed',accessError.code);await supabase.auth.signOut({scope:'local'});redirect('/admin/login?error='+(accessError?'connection':'2'))}
 redirect('/admin');
}
export async function logout(){const supabase=await supabaseServer();await supabase.auth.signOut({scope:'local'});redirect('/admin/login')}
