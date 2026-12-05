import 'server-only';
import {redirect} from 'next/navigation';
import {supabaseServer} from '../lib/supabase-server';
export async function adminContext(){
 const supabase=await supabaseServer();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect('/admin/login');
 const {data:studio,error}=await supabase.from('establishments').select('id,name,professional_name,portal_slug').eq('owner_id',user.id).maybeSingle();
 if(error||!studio)redirect('/admin/login?error=2');
 const {data:theme}=await supabase.from('theme_settings').select('admin_theme').eq('establishment_id',studio.id).maybeSingle();
 return {supabase,studio,theme:theme?.admin_theme||'dark'};
}
