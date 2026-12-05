import Link from 'next/link';
import {requireHost} from '../../../lib/host-access';
import ProfessionalForm from './professional-form';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{error?:string}>}){
 await requireHost();
 const {error}=await searchParams;
 const errors:Record<string,string>={invalid:'Confira os campos e utilize uma senha de pelo menos 12 caracteres.',duplicate:'Este endereço já está em uso.',config:'Não foi possível consultar a configuração.',account:'Não foi possível criar a conta. Confira se o e-mail já está cadastrado.',provision:'Cadastro não concluído. Confira a migration e tente novamente.',review:'Cadastro precisa de revisão administrativa antes de uma nova tentativa.'};
 return <main className="portal" data-theme="mono" style={{minHeight:'100vh',padding:24}}><section className="dash-card" style={{maxWidth:640,margin:'24px auto'}}><Link href="/host#profissionais" className="quiet-link">Voltar ao HOST</Link><div className="overline" style={{marginTop:20}}>ME ANAMNESE / HOST</div><h1>Novo profissional.</h1><p className="intro">Cadastro individual em ambiente de demonstração.</p>{error&&<p role="alert" className="form-error">{errors[error]||'Não foi possível concluir.'}</p>}<ProfessionalForm/></section></main>
}
