'use server';
import {redirect} from 'next/navigation';
import {createClient} from '@supabase/supabase-js';
import {requireHost,hostDatabase} from '../lib/host-access';
const validEmail=(s:string)=>s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const validPassword=(s:string)=>s.length>=12&&Buffer.byteLength(s,'utf8')<=72;
const uuid=(s:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
async function activation(email:string){
 const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const {error}=await client.auth.resend({type:'signup',email,options:{emailRedirectTo:'https://anamnese-digital-psi.vercel.app/admin/login'}});
 return !error;
}
export async function manageCredentials(form:FormData){
 const host=await requireHost();
 const id=String(form.get('studio')||'');
 if(!uuid(id))redirect('/host');
 const back='/host/profissionais/'+id;
 const db=hostDatabase();
 const {data:studio,error}=await db.from('establishments').select('id,owner_id').eq('id',id).maybeSingle();
 if(error||!studio)redirect('/host');
 const email=String(form.get('email')||'').trim().toLowerCase(),password=String(form.get('password')||'');
 if(!validEmail(email)||email===host.user.email?.toLowerCase()||(password&&!validPassword(password)))redirect(back+'?status=invalid');
 if(studio.owner_id===host.user.id){
  if(!validPassword(password))redirect(back+'?status=invalid');
  const {data:pending,error:pendingError}=await db.from('host_pending_transfers').select('new_owner').eq('establishment_id',id).maybeSingle();
  if(pendingError||pending)redirect(back+'?status=pending');
  const {data:created,error:createError}=await db.auth.admin.createUser({email,password,email_confirm:false});
  if(createError||!created.user)redirect(back+'?status=error');
  const newOwner=created.user.id;
  const {error:insertError}=await db.from('host_pending_transfers').insert({establishment_id:id,previous_owner:host.user.id,new_owner:newOwner});
  if(insertError){
   const {data:linked,error:lookupError}=await db.from('host_pending_transfers').select('new_owner').eq('new_owner',newOwner).maybeSingle();
   if(!lookupError&&!linked)await db.auth.admin.deleteUser(newOwner);
   redirect(back+'?status=error');
  }
  const sent=await activation(email);
  redirect(back+'?status='+(sent?'pending':'mail'));
 }
 const {data:account,error:authError}=await db.auth.admin.getUserById(studio.owner_id);
 if(authError||!account.user)redirect(back+'?status=error');
 // Email changes for independent accounts use the same verified transfer mechanism in a future step.
 // Never silently confirm a replacement email or reveal the existing password.
 if(email!==account.user.email?.toLowerCase()||!validPassword(password))redirect(back+'?status=invalid');
 const {error:updateError}=await db.auth.admin.updateUserById(studio.owner_id,{password});
 if(updateError)redirect(back+'?status=error');
 const {error:auditError}=await db.from('audit_logs').insert({establishment_id:id,user_id:host.user.id,action:'professional_password_reset',entity_type:'establishment',entity_id:id});
 redirect(back+'?status='+(auditError?'audit':'saved'));
}
export async function finishTransfer(form:FormData){
 const host=await requireHost();
 const id=String(form.get('studio')||'');
 if(!uuid(id))redirect('/host');
 const {data,error}=await hostDatabase().rpc('finish_host_professional_transfer',{p_host:host.user.id,p_session:host.sid,p_studio:id});
 redirect('/host/profissionais/'+id+'?status='+(!error&&data?'transferred':'pending'));
}
export async function resendTransfer(form:FormData){
 const host=await requireHost();
 const id=String(form.get('studio')||'');
 if(!uuid(id))redirect('/host');
 const db=hostDatabase();
 const {data:p}=await db.from('host_pending_transfers').select('new_owner,previous_owner').eq('establishment_id',id).maybeSingle();
 if(!p||p.previous_owner!==host.user.id)redirect('/host/profissionais/'+id+'?status=error');
 const {data}=await db.auth.admin.getUserById(p.new_owner);
 const sent=!!data.user?.email&&!data.user.email_confirmed_at&&await activation(data.user.email);
 redirect('/host/profissionais/'+id+'?status='+(sent?'pending':'mail'));
}
