'use server';
import {createClient} from '@supabase/supabase-js';
import {revalidatePath} from 'next/cache';
import {adminContext} from '../context';
export type ReviewState={message:string;ok:boolean};
export async function saveReview(_previous:ReviewState,form:FormData):Promise<ReviewState>{
 const {supabase,studio}=await adminContext();
 const id=String(form.get('id')||''),status=String(form.get('status')||''),notes=String(form.get('notes')||'').trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!['new','reviewing','reviewed','archived'].includes(status)||notes.length>5000)return {ok:false,message:'Confira os campos da avaliação.'};
 const {data:f,error}=await supabase.from('submissions').select('id').eq('id',id).eq('establishment_id',studio.id).maybeSingle();
 if(error||!f)return {ok:false,message:'Ficha não localizada.'};
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)return {ok:false,message:'Servidor não configurado.'};
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:saved,error:writeError}=await db.from('submission_reviews').update({status,professional_notes:notes,reviewed_at:status==='reviewed'?new Date().toISOString():null}).eq('establishment_id',studio.id).eq('submission_id',id).select('id').maybeSingle();
 if(writeError||!saved)return {ok:false,message:'Não foi possível salvar a avaliação.'};
 revalidatePath('/admin');revalidatePath('/admin/anamneses');revalidatePath('/admin/anamneses/'+id);
 return {ok:true,message:'Avaliação salva com sucesso.'};
}
