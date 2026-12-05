import Link from 'next/link';
import {requireHost} from '../../../lib/host-access';
import {createProfessional} from '../../professional-actions';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{error?:string}>}){
 await requireHost();
 const {error}=await searchParams;
 const errors:Record<string,string>={invalid:'Confira os campos e utilize uma senha de pelo menos 12 caracteres.',duplicate:'Este endereço já está em uso.',config:'Não foi possível consultar a configuração.',account:'Não foi possível criar a conta. Confira se o e-mail já está cadastrado.',provision:'Cadastro não concluído. Confira a migration e tente novamente.',review:'Cadastro precisa de revisão administrativa antes de uma nova tentativa.'};
 return <main className="portal" data-theme="mono" style={{minHeight:'100vh',padding:24}}><section className="dash-card" style={{maxWidth:640,margin:'24px auto'}}><Link href="/host#profissionais" className="quiet-link">Voltar ao HOST</Link><div className="overline" style={{marginTop:20}}>ME ANAMNESE / HOST</div><h1>Novo profissional.</h1><p className="intro">Cadastro individual em ambiente de demonstração.</p>{error&&<p role="alert" className="form-error">{errors[error]||'Não foi possível concluir.'}</p>}<form action={createProfessional} className="fields" style={{display:'grid',gap:16}}>
 <label>Nome completo<input name="professional" required minLength={2} maxLength={120} autoComplete="off"/></label>
 <label>Nome do estabelecimento<input name="name" required minLength={2} maxLength={120}/></label>
 <label>E-mail de acesso<input name="email" type="email" required maxLength={254}/></label>
 <label>Senha inicial<input name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password"/></label>
 <label>Identificador do portal<input name="slug" placeholder="nome-profissional" required minLength={3} maxLength={63} pattern="[a-z0-9]+(-[a-z0-9]+)*" autoComplete="off"/></label>
 <small>Endereço: /anamnese/identificador</small>
 <p>Procedimentos iniciais: Lash Design e Brow Lamination. A confirmação do e-mail será necessária antes do acesso.</p>
 <p>Use somente dados de teste até a conclusão da validação de segurança. Não utilize o e-mail da conta HOST ou da Emilly neste cadastro.</p>
 <button type="submit" className="primary">Criar conta profissional</button></form></section></main>
}
