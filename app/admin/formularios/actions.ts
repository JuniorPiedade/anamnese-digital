'use server';
import {createClient} from '@supabase/supabase-js';
import {revalidatePath} from 'next/cache';
import {adminContext} from '../context';
import {parseRules,type AlertRule} from '../../lib/alert-rules';
import {type Question} from '../../questions';
export async function publishForm(_: {ok:boolean;message:string},form:FormData){
 const {supabase,studio}=await adminContext();
 const fail=(message:string)=>({ok:false,message});
 const publish=form.get('intent')==='publish';
 const slug=String(form.get('slug')||''),term=String(form.get('term')||'').trim();
 if(!['lash-design','brow-lamination'].includes(slug)||!term||term.length>12000)return fail('Confira o procedimento e o termo.');
 let qs:Question[];
 try{const raw=JSON.parse(String(form.get('questions')||''));if(!Array.isArray(raw)||!raw.length||raw.length>80)return fail('Use entre 1 e 80 perguntas.');const ids=new Set<string>();qs=raw.map((q:Question)=>{if(!q||typeof q.id!=='string'||!/^[a-z][a-z0-9_]{0,63}$/.test(q.id)||ids.has(q.id)||['first','last','birth','phone','instagram','email','address','document','healthDetail'].includes(q.id)||typeof q.label!=='string'||!q.label.trim()||q.label.length>500)throw Error();ids.add(q.id);const out:Question={id:q.id,label:q.label.trim()};if(q.type==='text')out.type='text';else if(typeof q.follow==='string'&&q.follow.trim()){if(q.follow.length>500)throw Error();out.follow=q.follow.trim();if(q.followYesNo===true)out.followYesNo=true}return out});}catch{return fail('Revise as perguntas e seus identificadores.')}
 let rules:AlertRule[];
 try{rules=parseRules(JSON.parse(String(form.get('alert_rules')||'[]')),qs)}catch{return fail('Confira as regras de alerta e suas mensagens.')}
 const {data:p,error}=await supabase.from('procedures').select('id').eq('establishment_id',studio.id).eq('slug',slug).maybeSingle();
 if(error||!p)return fail('Procedimento não encontrado.');
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;if(!url||!key)return fail('Servidor não configurado.');
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:last,error:readError}=await db.from('form_versions').select('version').eq('establishment_id',studio.id).eq('procedure_id',p.id).order('version',{ascending:false}).limit(1).maybeSingle();
 if(readError)return fail('Não foi possível consultar as versões.');
 const {error:writeError}=await db.from('form_versions').insert({establishment_id:studio.id,procedure_id:p.id,version:(last?.version||0)+1,questions:qs,terms:{text:term},published:publish,alert_rules:rules});
 if(writeError)return fail('Não foi possível salvar a versão. Tente novamente.');
 revalidatePath('/admin/formularios');revalidatePath('/');return {ok:true,message:publish?'Nova versão publicada. As fichas anteriores foram preservadas.':'Versão de rascunho salva. O formulário ativo permanece inalterado.'};
}
