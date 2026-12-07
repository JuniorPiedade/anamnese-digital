import Link from 'next/link';
import {Bell,ShieldAlert,ClipboardCheck,ArrowUpRight} from 'lucide-react';
import AgendaReminder from '../agenda/reminder';
import Workspace from '../workspace';
import {adminContext} from '../context';
import {readAlerts} from '../../lib/alert-rules';
export const dynamic='force-dynamic';
export default async function Page(){
 const {supabase,studio,theme}=await adminContext();
 const [reviews,forms,clients]=await Promise.all([
 supabase.from('submission_reviews').select('submission_id,status,alerts').eq('establishment_id',studio.id).in('status',['new','reviewing']).limit(1000),
 supabase.from('submissions').select('id,client_id,created_at,consent_records').eq('establishment_id',studio.id).order('created_at',{ascending:false}).limit(1000),
 supabase.from('clients').select('id,first_name,last_name').eq('establishment_id',studio.id).limit(1000)]);
 const pending=new Map((reviews.data||[]).map(r=>[r.submission_id,r]));
 const names=new Map((clients.data||[]).map(c=>[c.id,c.first_name+' '+c.last_name]));
 const rows=(forms.data||[]).filter(f=>pending.has(f.id)&&f.consent_records?.test!==true).map(f=>{const r=pending.get(f.id);const alerts=readAlerts(r?.alerts);return {id:f.id,name:names.get(f.client_id)||'Cliente',date:f.created_at,status:r?.status,alerts,critical:alerts.some(a=>a.severity==='critical')}});
 rows.sort((a,b)=>Number(b.critical)-Number(a.critical)||b.date.localeCompare(a.date));
 return <Workspace studio={studio} theme={theme} active="Notificações"><div className="dash-heading"><div><div className="overline">CENTRAL DE ATENÇÃO</div><h1>Notificações.</h1><p className="intro">Acompanhe as fichas que precisam da sua revisão.</p></div><Bell size={26}/></div><AgendaReminder/><section className="dash-card"><div className="card-heading"><div><h2>Prioridades de atendimento</h2><p>As notificações são atualizadas conforme o status da revisão.</p></div><strong>{rows.length}</strong></div>{reviews.error||forms.error||clients.error?<p role="alert">Não foi possível consultar todas as notificações.</p>:rows.length?rows.map(r=><Link key={r.id} href={'/admin/anamneses/'+r.id} className="recent-record"><span className="person-avatar">{r.alerts.length?<ShieldAlert size={18}/>:<ClipboardCheck size={18}/>}</span><span className="recent-person"><strong>{r.name}</strong><small>{r.critical?'Atenção crítica · ':r.alerts.length?'Pontos de atenção · ':''}{r.status==='new'?'Nova ficha':'Revisão em andamento'} · {new Date(r.date).toLocaleDateString('pt-BR',{timeZone:'America/Bahia'})}</small></span><ArrowUpRight size={16}/></Link>):<div className="empty-state"><Bell size={26}/><h3>Tudo em dia</h3><p>Nenhuma ficha real pendente na consulta.</p></div>}<p className="directory-note">Central de pendências, sem notificações push. Consulta de até 1.000 registros por conjunto.</p></section></Workspace>
}
