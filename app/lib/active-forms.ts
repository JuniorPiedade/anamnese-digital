import 'server-only';
import {createClient} from '@supabase/supabase-js';
import {brow,lash,health,terms,type Question,type Procedure} from '../questions';
import {createHash} from 'node:crypto';
export type ActiveForm={procedureId:string;versionId:string|null;version:number;questions:Question[];term:string;fingerprint:string};
export async function activeForms(studioId?:string):Promise<Record<Procedure,ActiveForm>>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)throw new Error('Servidor não configurado');
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const query=db.from('establishments').select('id');
 const studios=await (studioId?query.eq('id',studioId):query).limit(2);
 if(studios.error||studios.data?.length!==1)throw new Error('Estabelecimento indisponível');
 const id=studios.data[0].id;
 const {data:procedures,error}=await db.from('procedures').select('id,slug').eq('establishment_id',id).eq('active',true);
 if(error)throw error;
 const result={} as Record<Procedure,ActiveForm>;
 for(const kind of ['lash','brow'] as const){
 const p=procedures?.find(x=>x.slug===(kind==='lash'?'lash-design':'brow-lamination'));
 if(!p)throw new Error('Procedimento indisponível');
 const {data:v,error}=await db.from('form_versions').select('id,version,questions,terms').eq('establishment_id',id).eq('procedure_id',p.id).eq('published',true).order('version',{ascending:false}).limit(1).maybeSingle();
 if(error)throw error;
 const questions:Question[]=v?v.questions:kind==='brow'?brow:[...lash,...health];
 const term:string=v?v.terms?.text:terms[kind];
 if(!Array.isArray(questions)||!questions.length||questions.length>80||questions.some(q=>!q||typeof q.id!=='string'||typeof q.label!=='string')||typeof term!=='string'||!term.trim())throw new Error('Versão inválida');
 const canonical=JSON.stringify({procedureId:p.id,versionId:v?.id||null,version:v?.version||0,questions:questions.map(q=>({id:q.id,label:q.label,type:q.type||null,follow:q.follow||null,followYesNo:!!q.followYesNo})),term});
 result[kind]={procedureId:p.id,versionId:v?.id||null,version:v?.version||0,questions,term,fingerprint:createHash('sha256').update(canonical).digest('hex')};
 }
 return result;
}
