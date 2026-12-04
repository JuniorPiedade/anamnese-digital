import {redirect} from 'next/navigation';
import {ShieldCheck} from 'lucide-react';
import {hostSession} from '../../lib/host-access';
import {hostLogin,verifyHost,hostLogout} from '../actions';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{error?:string}>}){
 const params=await searchParams;
 const session=await hostSession();
 if(session?.verified)redirect('/host');
 const factors=session?await session.supabase.auth.mfa.listFactors():null;
 const ready=!!factors?.data?.totp.some(f=>f.status==='verified');
 const errors:Record<string,string>={config:'Acesso HOST ainda não configurado.',credentials:'Não foi possível autenticar esta conta.',code:'Código inválido ou expirado.',factor:'Nenhum autenticador verificado disponível.'};
 return <main className="portal login-portal" data-theme="mono"><section className="login-panel" style={{maxWidth:480,margin:'8vh auto',padding:32}}><div className="overline"><ShieldCheck size={16}/> ACESSO RESTRITO / HOST</div><h1>Host.</h1><p className="intro">Administração da plataforma.</p>{params.error&&<p role="alert" className="form-error">{errors[params.error]||'Não foi possível continuar.'}</p>}{!session?<form action={hostLogin} className="fields login-fields"><label>E-mail<input name="email" type="email" autoComplete="username" required/></label><label>Senha<input name="password" type="password" autoComplete="current-password" required/></label><button className="primary" type="submit">Entrar</button></form>:<>{ready?<form action={verifyHost} className="fields"><label>Código do autenticador<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label><button className="primary" type="submit">Verificar acesso</button></form>:<p>O acesso geral está bloqueado até a configuração de um segundo fator. A verificação por e-mail ainda não está disponível.</p>}<form action={hostLogout}><button className="secondary-action" type="submit">Sair</button></form></>}</section></main>
}
