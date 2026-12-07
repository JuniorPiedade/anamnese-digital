'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {adminContext} from '../context';
import {validDay,localDay} from './dates';
export async function saveAppointment(form:FormData){
 const {supabase,studio}=await adminContext();
 const day=String(form.get('day')||''),time=String(form.get('time')||''),name=String(form.get('name')||'').trim(),service=String(form.get('service')||'').trim(),duration=Number(form.get('duration')),id=String(form.get('id')||''),status=String(form.get('status')||'scheduled');
 const back='/admin/agenda?day='+encodeURIComponent(validDay(day)?day:localDay());
 if(!validDay(day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!name||name.length>120||!service||service.length>120||!Number.isInteger(duration)||duration<5||duration>720||!['scheduled','confirmed','completed','cancelled','no_show'].includes(status)||(id&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))redirect(back+'&result=invalid');
 const start=new Date(day+'T'+time+':00-03:00'),end=new Date(start.getTime()+duration*60000);
 if(localDay(end)!==day)redirect(back+'&result=invalid');
 const values={client_name:name,service_name:service,starts_at:start.toISOString(),ends_at:end.toISOString(),status,updated_at:new Date().toISOString()};
 const result=id?await supabase.from('professional_appointments').update(values).eq('establishment_id',studio.id).eq('id',id).select('id').maybeSingle():await supabase.from('professional_appointments').insert({...values,establishment_id:studio.id}).select('id').single();
 if(result.error||!result.data)redirect(back+'&result='+(result.error?.code==='23P01'?'conflict':'error'));
 revalidatePath('/admin/agenda');revalidatePath('/admin');revalidatePath('/admin/notificacoes');
 redirect(back+'&result=saved');
}
