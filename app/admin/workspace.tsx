import ActivityTracker from './activity-tracker';
import {portalPath} from '../lib/portal-path';
import Link from 'next/link';
import {LayoutDashboard,UsersRound,ClipboardList,FilePenLine,Images,Settings2,LogOut,Link2,ArrowUpRight,ShieldCheck,Bell,CalendarDays} from 'lucide-react';
import Brand from '../components/brand';
import NavLink from './nav-link';
import Appearance from './appearance';
import {logout} from './actions';
export default function Workspace({studio,theme,active,children}:{studio:{name:string;id:string;portal_slug?:string|null};theme:string;active:string;children:React.ReactNode}){
 const portal=portalPath(studio.portal_slug);
 const links=[{label:'Visão geral',href:'/admin',Icon:LayoutDashboard},{label:'Agenda',href:'/admin/agenda',Icon:CalendarDays},{label:'Anamneses',href:'/admin/anamneses',Icon:ClipboardList},{label:'Clientes',href:'/admin/clientes',Icon:UsersRound},{label:'Formulários',href:'/admin/formularios',Icon:FilePenLine},{label:'Biblioteca',href:'/admin/biblioteca',Icon:Images},{label:'Configurações',href:'/admin/configuracoes',Icon:Settings2}];
 return <main className="portal dashboard" data-theme="mono"><ActivityTracker/><aside className="sidebar"><Brand/><div className="studio-card"><span className="studio-avatar">{studio.name.slice(0,1).toUpperCase()}</span><div><strong>{studio.name}</strong><small>Espaço profissional</small></div></div><nav aria-label="Menu administrativo"><p className="overline">GERENCIAMENTO</p>{links.map(({label,href,Icon})=><NavLink key={href} href={href} active={active===label}><Icon size={18}/>{label}</NavLink>)}</nav><div className="sidebar-end">{portal?<Link href={portal} className="quiet-link"><Link2 size={17}/> Meu portal <ArrowUpRight size={14}/></Link>:<small>Portal não configurado</small>}<form action={logout}><button className="quiet-link"><LogOut size={17}/> Sair da conta</button></form></div></aside><section className="dash-main"><header className="dash-top"><span>Painel <span className="crumb">/ {active}</span></span><div className="dash-tools"><Link href="/admin/notificacoes" className="quiet-link" aria-label="Central de notificações" title="Notificações"><Bell size={19}/></Link><Appearance studioId={studio.id}/><span className="session-chip"><ShieldCheck size={15}/> Área privada</span></div></header><div className="dash-body">{children}</div></section></main>
}
