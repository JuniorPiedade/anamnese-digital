'use server';
import {redirect} from 'next/navigation';
import {requireHost,hostDatabase} from '../../lib/host-access';
const validDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
export async function saveSubscription(form:FormData){
 const host=await requireHost();
 const id=String(form.get('studio')||'');
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect('/host/assinaturas?status=invalid');
 const plan=String(form.get('plan')||''),status=String(form.get('status')||''),price=String(form.get('price')||'').trim().replace(',','.'),starts=String(form.get('starts')||''),ends=String(form.get('ends')||''),paid=String(form.get('paid')||''),notes=String(form.get('notes')||'').trim();
 const cents=Math.round(Number(price)*100);
 const today=new Date(Date.now()-10800000).toISOString().slice(0,10);
 if(!['monthly','annual','courtesy','trial'].includes(plan)||!['active','pending','expired','cancelled'].includes(status)||!/^\d{1,5}(\.\d{1,2})?$/.test(price)||!Number.isSafeInteger(cents)||cents<0||(['courtesy','trial'].includes(plan)&&cents!==0)||!validDate(starts)||(ends&&(!validDate(ends)||ends<starts))||(!ends&&plan!=='courtesy')||(paid&&(!validDate(paid)||paid>today))||notes.length>1000)redirect('/host/assinaturas?status=invalid');
 const db=hostDatabase();
 const {data:studio,error}=await db.from('establishments').select('id,owner_id').eq('id',id).maybeSingle();
 if(error||!studio||studio.owner_id===host.user.id)redirect('/host/assinaturas?status=invalid');
 const {error:saveError}=await db.from('host_subscriptions').upsert({establishment_id:id,plan,status,price_cents:cents,starts_on:starts,ends_on:ends||null,paid_on:paid||null,notes,updated_at:new Date().toISOString()},{onConflict:'establishment_id'});
 if(saveError)redirect('/host/assinaturas?status=error');
 const {error:auditError}=await db.from('audit_logs').insert({establishment_id:id,user_id:host.user.id,action:'subscription_updated',entity_type:'establishment',entity_id:id});
 redirect('/host/assinaturas?status='+(auditError?'audit':'saved'));
}
