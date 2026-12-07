'use server';
import {revalidatePath} from 'next/cache';
import {redirect} from 'next/navigation';
import {adminContext} from '../context';
import {hostDatabase} from '../../lib/host-access';
export async function deleteTestAnamnesis(form:FormData){
 const {supabase,studio}=await adminContext();
 const id=String(form.get('id')||'');
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect('/admin/anamneses?deletion=error');
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user||form.get('confirm')!=='yes')redirect('/admin/anamneses?deletion=error');
 const {data,error}=await hostDatabase().rpc('delete_test_anamnesis',{p_owner:user.id,p_studio:studio.id,p_submission:id});
 if(error||data!==true){if(error)console.error('Test deletion failed',error.code);redirect('/admin/anamneses?deletion=error')}
 revalidatePath('/admin','layout');
 redirect('/admin/anamneses?deletion=ok');
}
