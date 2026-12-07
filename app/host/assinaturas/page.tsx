import Link from 'next/link';
import {CreditCard,ShieldCheck} from 'lucide-react';
import {requireHost,hostDatabase} from '../../lib/host-access';
import {saveSubscription} from './actions';
import styles from '../control-center.module.css';
export const dynamic='force-dynamic';
const money=(c:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
const plans:Record<string,string>={monthly:'Mensal',annual:'Anual',courtesy:'Cortesia',trial:'Experimental'};
const statuses:Record<string,string>={active:'Ativa',pending:'Pendente',expired:'Vencida',cancelled:'Cancelada'};
export default async function Page({searchParams}:{searchParams:Promise<{status?:string}>}){
 const host=await requireHost(),{status}=await searchParams,db=hostDatabase();
 const [studios,subscriptions]=await Promise.all([db.from('establishments').select('id,name,professional_name').neq('owner_id',host.user.id).order('name').limit(100),db.from('host_subscriptions').select('establishment_id,plan,status,price_cents,starts_on,ends_on,paid_on,notes,updated_at').limit(1000)]);
 const failed=!!(studios.error||subscriptions.error);
 const today=new Date(Date.now()-10800000).toISOString().slice(0,10),soon=new Date(Date.now()-10800000+7*86400000).toISOString().slice(0,10);
 const rows=subscriptions.data||[],byId=new Map(rows.map(r=>[r.establishment_id,r]));
 const visible=(studios.data||[]).flatMap(s=>{const r=byId.get(s.id);return r?[r]:[]});
 const effective=(r:typeof rows[number])=>r.status==='active'&&r.ends_on&&r.ends_on<today?'expired':r.status;
 const active=visible.filter(r=>effective(r)==='active'&&r.starts_on<=today);
 const mrr=active.reduce((n,r)=>n+(r.plan==='monthly'?r.price_cents:r.plan==='annual'?r.price_cents/12:0),0);
 const due=visible.filter(r=>r.status==='active'&&r.ends_on&&r.ends_on>=today&&r.ends_on<=soon).length;
 const pending=visible.filter(r=>['pending','expired'].includes(effective(r))).length;
 const messages:Record<string,string>={saved:'Assinatura salva.',audit:'Assinatura salva, mas o registro de auditoria falhou.',error:'Não foi possível salvar a assinatura.',invalid:'Confira os dados. Planos gratuitos devem ter valor zero; planos não vitalícios precisam de vencimento. O pagamento não pode ser futuro.'};
 const field={display:'block',width:'100%',boxSizing:'border-box' as const,minWidth:0,padding:10,border:'1px solid #ccc',borderRadius:9,background:'#fff',color:'#222'};
 return <main className="portal" data-theme="mono" style={{padding:'clamp(14px,4vw,40px)',minHeight:'100vh'}}><div style={{width:'100%',maxWidth:1100,margin:'0 auto',display:'grid',gap:20}}>
 <Link href="/host" className="quiet-link">← Control Center</Link><header className="dash-heading"><div><div className="overline">ME ANAMNESE / HOST</div><h1>Assinaturas.</h1><p className="intro">Gestão comercial manual, independente do acesso profissional.</p></div><ShieldCheck size={24}/></header>
 {status&&<p role="status" className="dash-card">{messages[status]||'Confira o registro comercial.'}</p>}
 {failed?<section className="dash-card"><p role="alert">Não foi possível consultar a estrutura comercial. Confira a tabela host_subscriptions e suas permissões no Supabase.</p></section>:<>
 <section className="admin-stats" style={{gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))'}}>{[{label:'Receita mensal contratada',value:money(mrr),desc:'Equivalente mensal dos planos ativos'},{label:'Assinaturas ativas',value:active.length,desc:'Inclui cortesias e testes ativos'},{label:'Vencem em até 7 dias',value:due,desc:'Assinaturas ativas com vencimento'},{label:'Pendentes ou vencidas',value:pending,desc:'Situação comercial, sem bloqueio'}].map(m=><article className="dash-card" key={m.label}><small>{m.label}</small><h2 style={{fontSize:26,margin:'10px 0'}}>{m.value}</h2><p>{m.desc}</p></article>)}</section>
 <section className="dash-card"><div className="card-heading"><h2>Planos de referência</h2><CreditCard size={21}/></div><div className={styles.settings}><div><small>Mensal</small><strong>R$ 34,99</strong></div><div><small>Anual</small><strong>R$ 399,90</strong></div><div><small>Cortesia e experimental</small><strong>R$ 0,00</strong></div></div><p className="directory-note">Valores de referência. Informe o valor efetivamente contratado após descontos. A receita estimada não representa dinheiro recebido.</p></section>
 <section className="dash-card"><h2>Estabelecimentos</h2><p>Até 100 estabelecimentos independentes. Nenhum cadastro recebe plano automaticamente.</p>{!studios.data?.length?<p>Nenhum estabelecimento disponível.</p>:studios.data.map(s=>{const r=byId.get(s.id);return <details key={s.id} style={{border:'1px solid #ddd',padding:16,borderRadius:12,marginTop:12}}><summary style={{cursor:'pointer'}}><strong>{s.name}</strong> · {r?plans[r.plan]+' · '+statuses[effective(r)]+' · '+money(r.price_cents):'Sem assinatura cadastrada'}</summary><form action={saveSubscription} style={{display:'grid',gap:14,marginTop:18}}><input type="hidden" name="studio" value={s.id}/><div className={styles.settings} style={{marginTop:0}}><label>Plano<select name="plan" style={field} defaultValue={r?.plan||'monthly'}>{Object.entries(plans).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Situação<select name="status" style={field} defaultValue={r?.status||'pending'}>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Valor contratado (R$)<input name="price" style={field} type="number" step=".01" min="0" max="99999.99" required defaultValue={r?(r.price_cents/100).toFixed(2):'34.99'}/></label><label>Início<input name="starts" style={field} type="date" required defaultValue={r?.starts_on||today}/></label><label>Vencimento<input name="ends" style={field} type="date" defaultValue={r?.ends_on||''}/></label><label>Último pagamento<input name="paid" style={field} type="date" max={today} defaultValue={r?.paid_on||''}/></label></div><label>Observações comerciais<textarea name="notes" style={field} maxLength={1000} rows={3} defaultValue={r?.notes||''} placeholder="Não inclua informações de saúde ou dados de cartão."/></label><small>Plano gratuito: informe R$ 0,00. Vencimento obrigatório, exceto cortesia. Nenhum acesso será alterado.</small><button className="primary" type="submit">Salvar assinatura</button></form></details>})}</section></>}
 </div></main>
}
