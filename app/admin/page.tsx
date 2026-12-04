import {redirect} from 'next/navigation';
import Link from 'next/link';
import {LayoutDashboard,UsersRound,ClipboardList,Clock3,ArrowUpRight,LogOut,Link2,Inbox,ShieldCheck,Settings2,Images} from 'lucide-react';
import Workspace from './workspace';
import {supabaseServer} from '../lib/supabase-server';
import {logout} from './actions';
export const dynamic='force-dynamic';
export default async function Admin(){
 const supabase=await supabaseServer();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect('/admin/login');
 const {data:studio,error}=await supabase.from('establishments').select('id,name,professional_name').eq('owner_id',user.id).limit(1).maybeSingle();
 if(error||!studio)return <main className="portal"><section className="content"><h1>Acesso indisponível</h1><p>Não foi possível localizar um estabelecimento autorizado.</p><form action={logout}><button className="primary">Sair</button></form></section></main>;
 const [theme,clients,submissions,review]=await Promise.all([
 supabase.from('theme_settings').select('admin_theme').eq('establishment_id',studio.id).maybeSingle(),
 supabase.from('clients').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id),
 supabase.from('submissions').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id),
 supabase.from('submission_reviews').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id).in('status',['new','reviewing'])
 ]);
 const stats=[{label:'Clientes',result:clients,Icon:UsersRound,desc:'Cadastros no estabelecimento'},{label:'Anamneses',result:submissions,Icon:ClipboardList,desc:'Fichas registradas'},{label:'A revisar',result:review,Icon:Clock3,desc:'Aguardando avaliação'}];
 return <Workspace studio={studio} theme={theme.data?.admin_theme||'dark'} active="Visão geral"><div className="dash-heading"><div><div className="overline">SEU ESPAÇO DE CUIDADO</div><h1>Olá, {studio.professional_name||'profissional'}.</h1><p className="intro">Acompanhe a organização dos seus atendimentos.</p></div><Link className="secondary-action" href="/">Abrir portal <ArrowUpRight size={17}/></Link></div><div className="section-label"><span>Visão geral</span><small>Dados do estabelecimento</small></div><div className="admin-stats">{stats.map(({label,result,Icon,desc})=><article className="metric" key={label}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={19} strokeWidth={1.5}/></span></div><strong>{result.error?'—':result.count??0}</strong><small>{result.error?'Não foi possível consultar':desc}</small></article>)}</div><div className="dash-grid"><article className="dash-card"><div className="card-heading"><div><h2>Anamneses recentes</h2><p>Central de acompanhamento</p></div><ClipboardList size={20}/></div><div className="empty-state"><span className="empty-icon"><Inbox size={29} strokeWidth={1.3}/></span><h3>Recebimento ainda desativado</h3><p>As fichas aparecerão aqui quando a integração de envio estiver disponível.</p><Link href="/admin/anamneses" className="secondary-action">Consultar anamneses <ArrowUpRight size={15}/></Link></div></article><article className="dash-card quick-card"><div className="card-heading"><div><h2>Seu portal</h2><p>Experiência da cliente</p></div><Link2 size={20}/></div><div className="portal-mini"><div className="overline">ANAMNESE DIGITAL</div><p>Um momento<br/>de cuidado.</p><span>Lash Design · Brow Lamination</span></div><Link href="/" className="secondary-action">Visualizar portal <ArrowUpRight size={15}/></Link><small>Modo de demonstração — não receba dados reais.</small></article></div></Workspace>;
}
