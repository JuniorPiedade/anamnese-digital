import {requireHost} from '../lib/host-access';
import {hostLogout} from './actions';
import {ShieldCheck,UsersRound,Settings2} from 'lucide-react';
export const dynamic='force-dynamic';
export default async function Page(){
 const {user}=await requireHost();
 return <main className="portal" data-theme="mono" style={{minHeight:'100vh',padding:24}}><div style={{maxWidth:1000,margin:'24px auto'}}><header className="dash-heading"><div><div className="overline">PLATAFORMA / HOST</div><h1>Administração geral.</h1><p className="intro">Sessão verificada · {user.email}</p></div><form action={hostLogout}><button className="secondary-action">Sair</button></form></header><section className="dash-card"><div className="card-heading"><h2>Acesso protegido</h2><ShieldCheck size={22}/></div><p>Identidade e segundo fator verificados. Esta área é independente do painel profissional.</p></section><div style={{display:'grid',gap:16,marginTop:16}}><section className="dash-card"><div className="card-heading"><h2>Contas profissionais</h2><UsersRound size={22}/></div><p>Gerenciamento de contas em preparação.</p></section><section className="dash-card"><div className="card-heading"><h2>Configurações da plataforma</h2><Settings2 size={22}/></div><p>O recebimento público permanece bloqueado.</p></section></div></div></main>
}
