import Link from 'next/link';
import {notFound} from 'next/navigation';
import Workspace from '../../workspace';
import {adminContext} from '../../context';
export const dynamic='force-dynamic';
type Q={id:string;label:string;follow?:string};
function questionList(value:unknown):Q[]{if(!Array.isArray(value))return [];return value.flatMap((v:unknown)=>{if(!v||typeof v!=='object')return [];const x=v as Record<string,unknown>;if(Array.isArray(x.items))return questionList(x.items);return typeof x.id==='string'&&typeof x.label==='string'?[{id:x.id,label:x.label,follow:typeof x.follow==='string'?x.follow:undefined}]:[]})}
const display=(v:unknown):string=>typeof v==='string'?v:typeof v==='boolean'?(v?'Sim':'Não'):typeof v==='number'?String(v):v==null?'—':JSON.stringify(v)??'—';
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const {supabase,studio,theme}=await adminContext();
 if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
 const {data:f,error}=await supabase.from('submissions').select('id,client_id,procedure_id,answers,questions_snapshot,terms_snapshot,consent_records,signed_at,created_at').eq('establishment_id',studio.id).eq('id',id).maybeSingle();
 if(error||!f)notFound();
 const [client,procedure,review]=await Promise.all([supabase.from('clients').select('first_name,last_name').eq('establishment_id',studio.id).eq('id',f.client_id).maybeSingle(),supabase.from('procedures').select('name').eq('establishment_id',studio.id).eq('id',f.procedure_id).maybeSingle(),supabase.from('submission_reviews').select('status,alerts,professional_notes').eq('establishment_id',studio.id).eq('submission_id',id).maybeSingle()]);
 const qs=questionList(f.questions_snapshot),answers=(f.answers&&typeof f.answers==='object'?f.answers:{}) as Record<string,unknown>;
 return <Workspace studio={studio} theme={theme} active="Anamneses"><Link className="quiet-link" href="/admin/anamneses">← Voltar às anamneses</Link><h1>{client.data?client.data.first_name+' '+client.data.last_name:'Ficha individual'}</h1><p className="intro">{procedure.data?.name||'Procedimento'} · {new Date(f.created_at).toLocaleDateString('pt-BR',{timeZone:'America/Bahia'})}</p><div className="detail-grid"><article className="dash-card"><h2>Respostas originais</h2>{qs.length?qs.map((q,i)=><div className="answer-item" key={q.id+i}><small>{q.label}</small><p>{display(answers[q.id])}</p>{q.follow&&answers[q.id+'-follow']!=null&&<><small>{q.follow}</small><p>{display(answers[q.id+'-follow'])}</p></>}</div>):<p className="directory-note">Não há um modelo de perguntas reconhecido nesta ficha.</p>}</article><article className="dash-card"><h2>Revisão profissional</h2><p className="directory-note">{review.error?'Não foi possível consultar a revisão.':review.data?.professional_notes||'Sem observações registradas.'}</p><h2>Termos e assinatura</h2><div className="answer-item"><small>Termos registrados</small><p>{display(f.terms_snapshot)}</p></div><div className="answer-item"><small>Aceites</small><p>{display(f.consent_records)}</p></div><div className="answer-item"><small>Data da assinatura</small><p>{f.signed_at?new Date(f.signed_at).toLocaleString('pt-BR',{timeZone:'America/Bahia'}):'Não registrada'}</p></div><p className="directory-note">Visualização da assinatura e edição da revisão serão habilitadas em etapa posterior.</p></article></div></Workspace>
}
