import {login} from '../actions';
import Link from 'next/link';
export const dynamic='force-dynamic';
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}){
 const params=await searchParams;
 return <main className="portal" data-theme="dark"><section className="content"><div className="eyebrow">ÁREA PROFISSIONAL</div><h1>Bem-vinda.</h1><p className="intro">Acesse seu espaço de trabalho.</p><form action={login} className="form-preview fields"><label>E-mail<input name="email" type="email" autoComplete="username" required/></label><label>Senha<input name="password" type="password" autoComplete="current-password" required/></label>{params.error&&<p role="alert" className="form-error">{params.error==='2'?'Conta sem acesso ao estabelecimento.':'Não foi possível entrar. Confira suas credenciais.'}</p>}<button className="primary" type="submit">Entrar</button></form><Link className="back" href="/">Voltar ao portal</Link></section></main>
}
