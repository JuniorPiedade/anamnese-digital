import Link from 'next/link';
import Image from 'next/image';
import {ArrowLeft,ShieldCheck} from 'lucide-react';
import logo from '../../../icons/logo/icon.meanamnese.png';
import LoginForm from './login-form';
export const dynamic='force-dynamic';
export const metadata={title:'Acesso profissional | Me Anamnese',robots:{index:false,follow:false}};
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}){
 const params=await searchParams;
 return <main className="portal login-portal" data-theme="mono" style={{background:'radial-gradient(ellipse at 50% 0%,#fff 0%,#f4f4f3 55%,#eaeae8 100%)'}}>
 <header style={{width:'100%',maxWidth:1200,margin:'0 auto',display:'flex',justifyContent:'flex-end'}}><Link href="/" className="quiet-link"><ArrowLeft size={16}/> Voltar ao site</Link></header>
 <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',padding:'24px 0 40px'}}>
 <div style={{width:'100%',maxWidth:460,display:'grid',justifyItems:'center',gap:20}}>
 <Image src={logo} alt="Me Anamnese" priority sizes="120px" style={{width:120,height:'auto',maxHeight:110,objectFit:'contain'}}/>
 <section className="login-panel" style={{width:'100%',maxWidth:460,background:'#fff',border:'1px solid #e3e3e0',borderRadius:24,boxShadow:'0 16px 50px #0000000a',padding:'clamp(24px,5vw,36px)',margin:0}}>
 <div style={{textAlign:'center'}}><div className="overline" style={{justifyContent:'center',letterSpacing:'.18em'}}><span className="tiny-dot"/> ACESSO PROFISSIONAL</div><h1>Bem-vinda.</h1><p className="intro" style={{fontSize:13}}>Entre na sua conta para gerenciar suas anamneses e acompanhar suas clientes.</p></div>
 <LoginForm error={params.error}/>
 <div className="trust-row" style={{justifyContent:'center',marginTop:20}}><span><ShieldCheck size={16}/> Área exclusiva da profissional</span></div>
 </section>
 </div>
 </div>
 <footer style={{textAlign:'center',fontSize:11,letterSpacing:'.08em',color:'#666',padding:'12px 0'}}>ME ANAMNESE © {new Date().getFullYear()}</footer>
 </main>
}
