import {requireHost,hostDatabase} from '../lib/host-access';
import {hostLogout} from './actions';
import {resendProfessionalActivation} from './professional-actions';
import {ShieldCheck,UsersRound,Settings2,LayoutDashboard,Globe,LockKeyhole,Building2} from 'lucide-react';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{created?:string;activation?:string}>}){
 const params=await searchParams;
 const {user}=await requireHost();
 const {data:studios,error}=await hostDatabase().from('establishments').select('id,name,professional_name,owner_id,portal_slug').order('name').limit(100);
 const {count,error:countError}=await hostDatabase().from('establishments').select('id',{count:'exact',head:true});
 const accountStates=new Map<string,string>();
 const db=hostDatabase();
 for(const s of (studios||[])){if(s.owner_id===user.id)continue;const {data,error:authError}=await db.auth.admin.getUserById(s.owner_id);accountStates.set(s.owner_id,authError||!data.user?'unknown':data.user.email_confirmed_at?'confirmed':'pending')}
 const owners=new Set((studios||[]).map(s=>s.owner_id).filter(Boolean));
 return <main className="portal" data-theme="mono" style={{minHeight:'100vh',padding:'clamp(12px,3vw,32px)'}}>
 <div style={{maxWidth:1200,margin:'24px auto',display:'grid',gap:20}}>
 <header className="dash-heading"><div><div className="overline">ME ANAMNESE / HOST</div><h1>Administração geral.</h1><p className="intro">Sessão verificada · {user.email}</p></div><form action={hostLogout}><button className="secondary-action" type="submit">Sair</button></form></header>
 <nav aria-label="Navegação administrativa" style={{display:'flex',flexWrap:'wrap',gap:10}}>
 <a className="secondary-action" href="#visao-geral"><LayoutDashboard size={16}/> Visão geral</a>
 <a className="secondary-action" href="#profissionais"><UsersRound size={16}/> Profissionais</a>
 <a className="secondary-action" href="#portais"><Globe size={16}/> Portais</a>
 <a className="secondary-action" href="#seguranca"><ShieldCheck size={16}/> Segurança</a>
 <a className="secondary-action" href="#configuracoes"><Settings2 size={16}/> Configurações</a>
 </nav>
 <section id="visao-geral" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:14}}>
 <article className="dash-card"><div className="card-heading"><h2>Estabelecimentos</h2><Building2 size={20}/></div><strong style={{fontSize:32}}>{countError?'—':count??0}</strong><p>Cadastros na plataforma</p></article>
 <article className="dash-card"><div className="card-heading"><h2>Responsáveis vinculados</h2><UsersRound size={20}/></div><strong style={{fontSize:32}}>{error?'—':owners.size}</strong><p>Nos cadastros exibidos</p></article>
 <article className="dash-card"><div className="card-heading"><h2>Recebimento público</h2><LockKeyhole size={20}/></div><strong style={{fontSize:24}}>Bloqueado</strong><p>Ambiente de validação</p></article>
 </section>
 <section className="dash-card" id="profissionais"><div className="card-heading"><h2>Contas profissionais</h2><UsersRound size={22}/></div><p>Estabelecimentos cadastrados e responsáveis vinculados.</p>{params.created==='1'&&<p role="status">Conta cadastrada.</p>}{params.activation==='sent'&&<p role="status">Solicitação de e-mail de ativação enviada.</p>}{params.activation==='error'&&<p role="alert">Não foi possível enviar a ativação. Confira o SMTP e os limites de envio; utilize o botão de reenvio.</p>}<a className="secondary-action" href="/host/profissionais/novo">+ Novo profissional</a>
 {error?<p role="alert">Não foi possível consultar os cadastros.</p>:!studios?.length?<p>Nenhum estabelecimento cadastrado.</p>:<div style={{display:'grid',gap:10,marginTop:16}}>{studios.map(s=><div key={s.id} style={{border:'1px solid #ddd',borderRadius:14,padding:16,display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><div><strong>{s.professional_name||s.name}</strong><p>{s.name}</p></div><small>{s.owner_id===user.id?'Vinculado ao HOST · migração pendente':accountStates.get(s.owner_id)==='confirmed'?'E-mail confirmado':accountStates.get(s.owner_id)==='pending'?'Aguardando confirmação':'Status indisponível'}</small>{accountStates.get(s.owner_id)==='pending'&&<form action={resendProfessionalActivation}><input type="hidden" name="studio" value={s.id}/><button className="secondary-action" type="submit">Reenviar ativação</button></form>}</div>)}</div>}
 <p style={{marginTop:16,fontSize:13}}>Exibição de até 100 estabelecimentos. Criação disponível para testes controlados. Transferência de contas existentes permanece bloqueada.</p>
 </section>
 <section className="dash-card" id="portais"><div className="card-heading"><h2>Gerenciamento de portais</h2><Globe size={22}/></div><p>Endereços individuais em ambiente de demonstração. Nenhuma ficha real será recebida nesta etapa.</p>{error?<p role="alert">Não foi possível consultar os portais.</p>:<div style={{display:'grid',gap:12,marginTop:16}}>{(studios||[]).map(s=><div key={s.id} style={{border:'1px solid #ddd',borderRadius:14,padding:16}}><strong>{s.name}</strong>{typeof s.portal_slug==='string'&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.portal_slug)?<div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:10}}>{[{label:'Portal principal',suffix:''},{label:'Brow Lamination',suffix:'/brow'},{label:'Lash Design',suffix:'/lash'}].map(p=><a key={p.label} className="secondary-action" href={'/anamnese/'+s.portal_slug+p.suffix} target="_blank" rel="noopener noreferrer">{p.label}</a>)}</div>:<p>Endereço ainda não configurado.</p>}</div>)}</div>}</section>
 <section className="dash-card" id="seguranca"><div className="card-heading"><h2>Segurança</h2><ShieldCheck size={22}/></div><p>Autorização administrativa verificada. Sessão vinculada à identidade e ao desafio de e-mail, com validade máxima de quatro horas.</p><p>Auditoria de operações administrativas em preparação.</p></section>
 <section className="dash-card" id="configuracoes"><div className="card-heading"><h2>Configurações da plataforma</h2><Settings2 size={22}/></div><p>Ambiente de testes. Recebimento de fichas reais e transferência de contas permanecem indisponíveis.</p></section>
 </div></main>
}
