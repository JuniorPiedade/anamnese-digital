import {portalPath} from '../lib/portal-path';
import {redirect} from 'next/navigation';
import Link from 'next/link';
import {LayoutDashboard,UsersRound,ClipboardList,Clock3,ArrowUpRight,LogOut,Link2,Inbox,ShieldCheck,Settings2,Images,ShieldAlert} from 'lucide-react';
import PortalShare from './portal-share';
import AgendaReminder from './agenda/reminder';
import Workspace from './workspace';
import {supabaseServer} from '../lib/supabase-server';
import {logout} from './actions';
export const dynamic='force-dynamic';
export default async function Admin(){
 const supabase=await supabaseServer();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect('/admin/login');
 const {data:studio,error}=await supabase.from('establishments').select('id,name,professional_name,portal_slug,public_intake_enabled').eq('owner_id',user.id).maybeSingle();
 if(error||!studio)return <main className="portal"><section className="content"><h1>Acesso indisponível</h1><p>Não foi possível localizar um estabelecimento autorizado.</p><form action={logout}><button className="primary">Sair</button></form></section></main>;
 const portal=portalPath(studio.portal_slug);
 const live=process.env.PUBLIC_INTAKE_READY==='true'&&studio.public_intake_enabled===true;
 const [theme,clients,submissions,review,recent,flagged]=await Promise.all([
 supabase.from('theme_settings').select('admin_theme').eq('establishment_id',studio.id).maybeSingle(),
 supabase.from('clients').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id),
 supabase.from('submissions').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id),
 supabase.from('submission_reviews').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id).in('status',['new','reviewing']),
 supabase.from('submissions').select('id,client_id,procedure_id,created_at').eq('establishment_id',studio.id).order('created_at',{ascending:false}).limit(5),
 supabase.from('submission_reviews').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id).in('status',['new','reviewing']).not('alerts','eq','[]')
 ]);
 const items=(recent.data||[]) as {id:string;client_id:string;procedure_id:string;created_at:string}[];
 const recentRows=await Promise.all(items.map(async f=>{
 const [client,procedure,status]=await Promise.all([supabase.from('clients').select('first_name,last_name').eq('establishment_id',studio.id).eq('id',f.client_id).maybeSingle(),supabase.from('procedures').select('name').eq('establishment_id',studio.id).eq('id',f.procedure_id).maybeSingle(),supabase.from('submission_reviews').select('status').eq('establishment_id',studio.id).eq('submission_id',f.id).maybeSingle()]);
 return {id:f.id,name:client.data?client.data.first_name+' '+client.data.last_name:'Cliente não localizada',procedure:procedure.data?.name||'Procedimento',date:f.created_at,status:String(status.data?.status||'new')};
 }));
 const labels:Record<string,string>={new:'Nova',reviewing:'Em revisão',reviewed:'Revisada',archived:'Arquivada'};
 const stats=[{label:'Clientes',result:clients,Icon:UsersRound,desc:'Cadastros no estabelecimento'},{label:'Anamneses',result:submissions,Icon:ClipboardList,desc:'Fichas registradas'},{label:'A revisar',result:review,Icon:Clock3,desc:'Aguardando avaliação'}];
 return <Workspace studio={studio} theme={theme.data?.admin_theme||'dark'} active="Visão geral"><div className="dash-heading"><div><div className="overline">SEU ESPAÇO DE CUIDADO</div><h1>Olá, {studio.professional_name||'profissional'}.</h1><p className="intro">Acompanhe suas fichas, prioridades e o portal de atendimento em um só lugar.</p></div>{portal?<Link className="secondary-action" href={portal}>Abrir portal <ArrowUpRight size={17}/></Link>:<small>Portal não configurado</small>}</div><AgendaReminder/><div className="section-label"><span>Seu dia em números</span><small>Dados do estabelecimento</small></div><div className="admin-stats">{stats.map(({label,result,Icon,desc})=><article className="metric" key={label}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={19} strokeWidth={1.5}/></span></div><strong>{result.error?'—':result.count??0}</strong><small>{result.error?'Não foi possível consultar':desc}</small></article>)}</div><Link href="/admin/notificacoes" className="dash-card" style={{display:"flex",alignItems:"center",gap:14,marginBottom:20}}><ShieldAlert size={24}/><div style={{flex:1}}><strong style={{fontSize:14}}>Fichas com alertas pendentes</strong><p className="directory-note">Sinalizações configuradas pela profissional</p></div><strong style={{fontSize:24}}>{flagged.error?"—":flagged.count??0}</strong><ArrowUpRight size={16}/></Link><div className="dash-grid"><article className="dash-card"><div className="card-heading"><div><h2>Anamneses recentes</h2><p>Central de acompanhamento</p></div><ClipboardList size={20}/></div>{recent.error?<p role="alert" className="directory-note">Não foi possível consultar as fichas recentes.</p>:recentRows.length?<div className="recent-list">{recentRows.map(f=><Link className="recent-record" key={f.id} href={'/admin/anamneses/'+f.id}><span className="person-avatar">{f.name.charAt(0).toUpperCase()}</span><span className="recent-person"><strong>{f.name}</strong><small>{f.procedure} · {new Date(f.date).toLocaleDateString('pt-BR',{timeZone:'America/Bahia'})}</small></span><span className={'record-status status-'+f.status}>{labels[f.status]||'Sem revisão'}</span><ArrowUpRight size={16}/></Link>)}</div>:<div className="empty-state"><span className="empty-icon"><Inbox size={29} strokeWidth={1.3}/></span><h3>Nenhuma ficha registrada</h3><p>As novas fichas aparecerão aqui.</p></div>}<Link href="/admin/anamneses" className="secondary-action recent-all">Consultar anamneses <ArrowUpRight size={15}/></Link><p className="directory-note">{live?'Recebimento público ativo':'Recebimento público desativado'}</p></article><article className="dash-card quick-card"><div className="card-heading"><div><h2>Seu portal</h2><p>Experiência da cliente</p></div><Link2 size={20}/></div><div className="portal-mini"><div className="overline">ANAMNESE DIGITAL</div><p>Um momento<br/>de cuidado.</p><span>Lash Design · Brow Lamination</span></div>{portal?<Link href={portal} className="secondary-action">Visualizar portal <ArrowUpRight size={15}/></Link>:<small>Portal não configurado</small>}{portal&&<PortalShare path={portal}/>}<small>{live?'Portal disponível para clientes':'Recebimento público desativado'}</small></article></div></Workspace>;
}
