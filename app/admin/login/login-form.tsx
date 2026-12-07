'use client';
import {useState} from 'react';
import {useFormStatus} from 'react-dom';
import {Eye,EyeOff,ArrowRight,LoaderCircle,Mail,LockKeyhole} from 'lucide-react';
import {login} from '../actions';
function Submit(){const {pending}=useFormStatus();return <button className="primary" type="submit" disabled={pending}>{pending?<><LoaderCircle className="spin" size={18}/> Entrando...</>:<>Entrar no painel <ArrowRight size={18}/></>}</button>}
export default function LoginForm({error}:{error?:string}){
 const [visible,setVisible]=useState(false);
 return <form action={login} className="form-preview fields login-fields"><label>E-mail<div className="input-shell"><Mail size={17}/><input name="email" type="email" placeholder="seu@email.com" autoComplete="username" required/></div></label><label>Senha<div className="input-shell"><LockKeyhole size={17}/><input name="password" type={visible?'text':'password'} placeholder="Sua senha" autoComplete="current-password" required/><button type="button" className="icon-button" aria-label={visible?'Ocultar senha':'Mostrar senha'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>{error&&<p role="alert" className="form-error">{error==='2'?'Conta ainda sem acesso ao estabelecimento. Solicite ao administrador a conclusão da vinculação.':error==='confirmation'?'Confirme seu e-mail pelo link de ativação antes de entrar.':error==='connection'?'Não foi possível comunicar com o serviço de autenticação. Tente novamente em instantes.':error==='rate'?'Muitas tentativas. Aguarde antes de tentar novamente.':'Não foi possível entrar. Confira suas credenciais.'}</p>}<Submit/></form>
}
