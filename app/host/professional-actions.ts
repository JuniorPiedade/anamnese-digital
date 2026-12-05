'use server';
import {redirect} from 'next/navigation';
import {requireHost,hostDatabase} from '../lib/host-access';
export async function createProfessional(form:FormData){
 const host=await requireHost();
 const name=String(form.get('name')||'').trim(),professional=String(form.get('professional')||'').trim(),email=String(form.get('email')||'').trim().toLowerCase(),slug=String(form.get('slug')||'').trim().toLowerCase(),password=String(form.get('password')||'');
 if(name.length<2||name.length>120||professional.length<2||professional.length>120||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||slug.length<3||slug.length>63||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||password.length<12||password.length>72||Buffer.byteLength(password,'utf8')>72||email===host.user.email?.toLowerCase())redirect('/host/profissionais/novo?error=invalid');
 const db=hostDatabase();
 const {data:existing,error:lookupError}=await db.from('establishments').select('id').eq('portal_slug',slug).maybeSingle();
 if(lookupError)redirect('/host/profissionais/novo?error=config');
 if(existing)redirect('/host/profissionais/novo?error=duplicate');
 const {data:created,error:createError}=await db.auth.admin.createUser({email,password,email_confirm:false});
 if(createError||!created.user){console.error('Professional auth creation failed',createError?.code);redirect('/host/profissionais/novo?error=account')}
 const owner=created.user.id;
 const {data:studio,error}=await db.rpc('provision_professional',{p_host:host.user.id,p_session:host.sid,p_owner:owner,p_name:name,p_professional:professional,p_email:email,p_slug:slug});
 if(error||!studio){
  console.error('Professional provisioning failed',error?.code);
  const {data:linked,error:checkError}=await db.from('establishments').select('id').eq('owner_id',owner).maybeSingle();
  if(!checkError&&linked)redirect('/host?created=1#profissionais');
  if(!checkError&&!linked){const {error:cleanup}=await db.auth.admin.deleteUser(owner);if(cleanup){console.error('Professional cleanup failed',cleanup.code);redirect('/host/profissionais/novo?error=review')}}
  if(checkError)redirect('/host/profissionais/novo?error=review');
  redirect('/host/profissionais/novo?error=provision');
 }
 redirect('/host?created=1#profissionais');
}
