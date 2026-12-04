import Link from 'next/link';
import {ArrowLeft,ShieldCheck} from 'lucide-react';
import Brand,{Artwork} from '../../components/brand';
import LoginForm from './login-form';
export const dynamic='force-dynamic';
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}){
 const params=await searchParams;
 return <main className="portal login-portal" data-theme="mono"><header className="top site-header"><Brand/><Link href="/" className="quiet-link"><ArrowLeft size={16}/> Voltar ao portal</Link></header><div className="login-layout"><aside className="editorial login-art"><div className="editorial-top"><span className="overline">BEAUTY WORKSPACE</span><span className="editorial-index">PRIVATE / 01</span></div><Artwork/><div className="editorial-bottom"><p>Seu talento.<br/><em>Seu espaço.</em></p><span>Organize o cuidado, valorize cada detalhe.</span></div></aside><section className="login-panel"><div className="overline"><span className="tiny-dot"/> ACESSO PROFISSIONAL</div><h1>Bem-vinda.</h1><p className="intro">Entre para gerenciar suas anamneses e acompanhar suas clientes.</p><LoginForm error={params.error}/><div className="trust-row"><span><ShieldCheck size={16}/> Área exclusiva da profissional</span></div></section></div><footer className="site-footer"><span>ANAMNESE DIGITAL ©</span><span>DESENVOLVIDO PARA O SEU CUIDADO</span></footer></main>
}
