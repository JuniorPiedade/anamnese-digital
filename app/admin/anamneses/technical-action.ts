'use server';
import {createClient} from '@supabase/supabase-js';
import {revalidatePath} from 'next/cache';
import {adminContext} from '../context';
import {technical,trichology} from './technical-fields';
type State={ok:boolean;message:string};
export async function saveTechnical(_previous:State,form:FormData):Promise<State>{
 const {supabase,studio}=await adminContext();
 const id=String(form.get('id')||''),kind=String(form.get('kind')||'');
 const fail=(message:string):State=>({ok:false,message});
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!['technical','trichology'].includes(kind))return fail('Registro inválido.');
 const {data:f,error}=await supabase.from('submissions').select('id,procedure_id').eq('id',id).eq('establishment_id',studio.id).maybeSingle();
 if(error||!f)return fail('Ficha não localizada.');
 const {data:p,error:pe}=await supabase.from('procedures').select('slug').eq('id',f.procedure_id).eq('establishment_id',studio.id).maybeSingle();
 if(pe||p?.slug!=='lash-design')return fail('Registro disponível apenas para Lash Design.');
 const values:Record<string,string|number|null>={};
 for(const field of kind==='technical'?technical:trichology){
 const value=String(form.get(field.name)||'').trim();
 if(!value){values[field.name]=null;continue}
 if(field.options&&!field.options.includes(value))return fail('Opção inválida: '+field.label);
 if(value.length>(field.max||200))return fail('Campo muito longo: '+field.label);
 if(field.type==='date'&&(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value))return fail('Data inválida.');
 if(field.type==='time'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return fail('Horário inválido.');
 if(field.type==='number'){const n=Number(value);if(!/^\d+(\.\d{1,2})?$/.test(value)||!Number.isFinite(n)||n<0||n>99999999.99)return fail('Valor inválido.');values[field.name]=n;}else values[field.name]=value;
 }
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)return fail('Servidor não configurado.');
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const table=kind==='technical'?'procedure_records':'trichological_assessments';
 const {data:existing,error:readError}=await db.from(table).select('id').eq('establishment_id',studio.id).eq('submission_id',id).order('created_at',{ascending:false}).limit(1).maybeSingle();
 if(readError)return fail('Não foi possível consultar o registro.');
 const result=existing?await db.from(table).update(values).eq('id',existing.id).eq('establishment_id',studio.id).eq('submission_id',id).select('id').maybeSingle():await db.from(table).insert({...values,establishment_id:studio.id,submission_id:id}).select('id').single();
 if(result.error||!result.data)return fail('Não foi possível salvar. Tente novamente.');
 revalidatePath('/admin/anamneses/'+id);
 return {ok:true,message:'Registro salvo com sucesso.'};
}
