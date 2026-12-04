import Link from 'next/link';
import {notFound} from 'next/navigation';
import Workspace from '../../workspace';
import {adminContext} from '../../context';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const {supabase,studio,theme}=await adminContext();
 if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
 const {data:c,error}=await supabase.from('clients').select('id,first_name,last_name,phone,email,instagram,birth_date,created_at').eq('establishment_id',studio.id).eq('id',id).maybeSingle();
 if(error||!c)notFound();
 const [forms,procedures]=await Promise.all([supabase.from('submissions').select('id,procedure_id,created_at').eq('establishment_id',studio.id).eq('client_id',id).order('created_at',{ascending:false}).limit(100),supabase.from('procedures').select('id,name').eq('establishment_id',studio.id)]);
 const ps=new Map<string,string>((procedures.data||[]).map((p:{id:string;name:string})=>[p.id,p.name]));
 return <Workspace studio={studio} theme={theme} active="Clientes"><Link className="quiet-link" href="/admin/clientes">← Voltar às clientes</Link><h1>{c.first_name} {c.last_name}</h1><div className="detail-grid"><article className="dash-card"><h2>Identificação</h2><dl className="details">{[['Telefone',c.phone],['E-mail',c.email],['Instagram',c.instagram],['Nascimento',c.birth_date?c.birth_date.split('-').reverse().join('/'):'—']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'—'}</dd></div>)}</dl></article><article className="dash-card"><h2>Histórico de anamneses</h2>{forms.error||procedures.error?<p>Não foi possível consultar o histórico.</p>:!forms.data?.length?<p className="directory-note">Nenhuma ficha registrada.</p>:forms.data.map((f:{id:string;procedure_id:string;created_at:string})=><Link className="history-link" key={f.id} href={'/admin/anamneses/'+f.id}>{ps.get(f.procedure_id)||'Anamnese'}<small>{new Date(f.created_at).toLocaleDateString('pt-BR',{timeZone:'America/Bahia'})} ↗</small></Link>)}</article></div></Workspace>
}
