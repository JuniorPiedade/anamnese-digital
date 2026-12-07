import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireHost,hostDatabase} from '../../../lib/host-access';
import {manageCredentials,finishTransfer,resendTransfer} from '../../account-actions';
export const dynamic='force-dynamic';
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{status?:string}>}){
 const host=await requireHost();const {id}=await params;const {status}=await searchParams;
 if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
 const db=hostDatabase();
 const {data:s,error}=await db.from('establishments').select('id,name,professional_name,owner_id').eq('id',id).maybeSingle();
 if(error||!s)notFound();
 const shared=s.owner_id===host.user.id;
 const {data:account}=await db.auth.admin.getUserById(s.owner_id);
 const {data:pending,error:pendingError}=await db.from('host_pending_transfers').select('new_owner').eq('establishment_id',id).maybeSingle();
 const target=pending?await db.auth.admin.getUserById(pending.new_owner):null;
 const confirmed=!!target?.data.user?.email_confirmed_at;
 const messages:Record<string,string>={saved:'Senha redefinida.',audit:'Senha redefinida, mas o registro de auditoria falhou.',invalid:'Confira os campos. A senha deve ter pelo menos 12 caracteres e até 72 bytes.',pending:'Transferência aguardando confirmação ou conclusão.',mail:'Não foi possível enviar a ativação. Utilize o reenvio.',transferred:'Transferência concluída.',error:'Não foi possível concluir a operação.'};
 const field={display:'block',width:'100%',border:'1px solid #ccc',borderRadius:10,padding:12,background:'#fff',color:'#222'};
 return <main className="portal" data-theme="mono"><section className="dash-card" style={{width:'100%',maxWidth:640,margin:'24px auto',padding:28}}><Link href="/host#profissionais">Voltar ao HOST</Link><h1>{s.professional_name||s.name}</h1><p>{s.name}</p>{status&&<p role="status">{messages[status]||'Confira o estado da conta.'}</p>}<p>E-mail de acesso atual: {account.user?.email||'Indisponível'}</p>
 {pendingError?<p role="alert">Instale a atualização host-account-management.sql antes de alterar credenciais.</p>:pending?<div><h2>Transferência pendente</h2><p>{target?.data.user?.email||'Conta indisponível'} · {confirmed?'E-mail confirmado':'Aguardando confirmação'}</p><form action={resendTransfer}><input type="hidden" name="studio" value={id}/><button className="secondary-action" disabled={confirmed}>Reenviar confirmação</button></form><form action={finishTransfer}><input type="hidden" name="studio" value={id}/><button className="primary" disabled={!confirmed}>Concluir transferência</button></form></div>:<form action={manageCredentials} style={{display:'grid',gap:16,marginTop:20}}><p>{shared?'Este estabelecimento utiliza a conta HOST. Crie um acesso independente sem alterar suas credenciais administrativas.':'Redefina a senha da conta profissional. A alteração de e-mail independente ainda está indisponível.'}</p><input type="hidden" name="studio" value={id}/><label>{shared?'Novo e-mail profissional':'E-mail atual'}<input style={field} type="email" name="email" required defaultValue={shared?'':account.user?.email||''} readOnly={!shared}/></label><label>Nova senha<input style={field} type="password" name="password" minLength={12} maxLength={72} required autoComplete="new-password"/></label><button className="primary" type="submit">{shared?'Preparar transferência':'Redefinir senha'}</button></form>}
 </section></main>
}
