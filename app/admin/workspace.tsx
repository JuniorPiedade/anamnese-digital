import Link from 'next/link';
import {LayoutDashboard,UsersRound,ClipboardList,Images,Settings2,LogOut,Link2,ArrowUpRight,ShieldCheck} from 'lucide-react';
import Brand from '../components/brand';
import NavLink from './nav-link';
import Appearance from './appearance';
import {logout} from './actions';
export default function Workspace({studio,theme,active,children}:{studio:{name:string;id:string};theme:string;active:string;children:React.ReactNode}){
 const links=[{label:'Visão geral',href:'/admin',Icon:LayoutDashboard},{label:'Anamneses',href:'/admin/anamneses',Icon:ClipboardList},{label:'Clientes',href:'/admin/clientes',Icon:UsersRound}];
 return <main className="portal dashboard" data-theme="mono"><aside className="sidebar"><Brand/><div className="studio-card"><span className="studio-avatar">{studio.name.slice(0,1).toUpperCase()}</span><div><strong>{studio.name}</strong><small>Espaço profissional</small></div></div><nav aria-label="Menu administrativo"><p className="overline">GERENCIAMENTO</p>{links.map(({label,href,Icon})=><NavLink key={href} href={href} active={active===label}><Icon size={18}/>{label}</NavLink>)}<span className="nav-planned" aria-disabled="true"><Images size={18}/> Biblioteca<small>Em breve</small></span><span className="nav-planned" aria-disabled="true"><Settings2 size={18}/> Configurações<small>Em breve</small></span></nav><div className="sidebar-end"><Link href="/" className="quiet-link"><Link2 size={17}/> Portal de teste <ArrowUpRight size={14}/></Link><form action={logout}><button className="quiet-link"><LogOut size={17}/> Sair da conta</button></form></div></aside><section className="dash-main"><header className="dash-top"><span>Workspace <span className="crumb">/ {active}</span></span><div className="dash-tools"><Appearance studioId={studio.id}/><span className="session-chip"><ShieldCheck size={15}/> Área privada</span></div></header><div className="dash-body">{children}</div></section></main>
}
