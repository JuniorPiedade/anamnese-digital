import Link from 'next/link';
import {createClient} from '@supabase/supabase-js';
import {notFound} from 'next/navigation';
import {adminContext} from '../../../context';
import {readAlerts,severityLabels} from '../../../../lib/alert-rules';
import PrintButton from './print-button';
export const dynamic='force-dynamic';
type Q={id:string;label:string;follow?:string};
function questions(value:unknown):Q[]{if(!Array.isArray(value))return [];return value.flatMap((v:unknown)=>{if(!v||typeof v!=='object')return [];const x=v as Record<string,unknown>;if(Array.isArray(x.items))return questions(x.items);return typeof x.id==='string'&&typeof x.label==='string'?[{id:x.id,label:x.label,follow:typeof x.follow==='string'?x.follow:undefined}]:[]})}
const show=(v:unknown):string=>v==null||v===''?'Não informado':typeof v==='boolean'?(v?'Sim':'Não'):typeof v==='object'?JSON.stringify(v):String(v);
const date=(v:string|null)=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Bahia'}):'Não registrada';
const birthDate=(v:unknown)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('/'):show(v);
const statusLabels:Record<string,string>={new:'Nova',reviewing:'Em revisão',reviewed:'Revisada',archived:'Arquivada'};
const trichLabels={hair_color:'Cor dos fios',thickness:'Espessura',natural_direction:'Direção natural',hair_length:'Comprimento',hair_quantity:'Quantidade',porosity:'Porosidade',preparation:'Preparação',hair_health:'Saúde dos fios'};
const techLabels={technique:'Técnica',application_type:'Tipo de aplicação',mapping:'Mapping',lash_brand:'Marca dos fios',thickness:'Espessura',curvature:'Curvatura',adhesive:'Adesivo',return_date:'Data de retorno',return_time:'Horário de retorno',price:'Valor registrado'};
function Fields({record,labels}:{record:Record<string,unknown>;labels:Record<string,string>}){return <dl className="print-fields">{Object.entries(labels).map(([key,label])=><div key={key}><dt>{label}</dt><dd>{show(record[key])}</dd></div>)}</dl>}
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const {supabase,studio}=await adminContext();
 if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
 const {data:f,error}=await supabase.from('submissions').select('id,client_id,procedure_id,form_version_id,answers,questions_snapshot,terms_snapshot,consent_records,signed_at,created_at').eq('establishment_id',studio.id).eq('id',id).maybeSingle();
 if(error||!f)notFound();
 const [client,procedure,review,signature,version]=await Promise.all([
 supabase.from('clients').select('first_name,last_name,birth_date,phone').eq('establishment_id',studio.id).eq('id',f.client_id).maybeSingle(),
 supabase.from('procedures').select('name,slug').eq('establishment_id',studio.id).eq('id',f.procedure_id).maybeSingle(),
 supabase.from('submission_reviews').select('status,alerts,professional_notes').eq('establishment_id',studio.id).eq('submission_id',id).maybeSingle(),
 supabase.from('test_signatures').select('png_data').eq('establishment_id',studio.id).eq('submission_id',id).maybeSingle(),
 supabase.from('form_versions').select('version').eq('establishment_id',studio.id).eq('procedure_id',f.procedure_id).eq('id',f.form_version_id).maybeSingle()]);
 const isLash=procedure.data?.slug==='lash-design';
 const [trich,tech]=isLash?await Promise.all([supabase.from('trichological_assessments').select('hair_color,thickness,natural_direction,hair_length,hair_quantity,porosity,preparation,hair_health').eq('establishment_id',studio.id).eq('submission_id',id).order('created_at',{ascending:false}).limit(1).maybeSingle(),supabase.from('procedure_records').select('technique,application_type,mapping,lash_brand,thickness,curvature,adhesive,return_date,return_time,price').eq('establishment_id',studio.id).eq('submission_id',id).order('created_at',{ascending:false}).limit(1).maybeSingle()]):[null,null];
 const incomplete=[client,procedure,review,signature,version,trich,tech].some(r=>r?.error)||!client.data||!procedure.data||!review.data||!version.data;
 const qs=questions(f.questions_snapshot),answers=(f.answers&&typeof f.answers==='object'?f.answers:{}) as Record<string,unknown>;
 const alerts=readAlerts(review.data?.alerts),test=f.consent_records?.test===true;
 const png=signature.data?.png_data;
 let logo:string|null=null;
 const {data:brand}=await supabase.from('establishments').select('logo_url').eq('id',studio.id).maybeSingle();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(url&&key&&typeof brand?.logo_url==='string'&&brand.logo_url.startsWith(studio.id+'/')){
 const storage=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}).storage.from('studio-assets');
 const {data:blob}=await storage.download(brand.logo_url);
 if(blob&&blob.size<=2_000_000&&['image/png','image/jpeg','image/webp','image/gif'].includes(blob.type))logo='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');
 }
 return <main className="print-shell"><nav className="print-toolbar"><Link href={'/admin/anamneses/'+id}>← Voltar à ficha</Link>{!incomplete&&<PrintButton/>}</nav><article className="print-paper">
 <header className="print-header"><div className="print-brand"><div><span className="print-eyebrow">DOCUMENTO CONFIDENCIAL · ÁREA PROFISSIONAL</span><h1>{studio.name}</h1><p>{studio.professional_name||'Ficha de atendimento'}</p></div>{logo&&<img className="print-logo" src={logo} alt="Logomarca do estabelecimento"/>}</div><div className="print-title"><div><h2>Anamnese digital</h2><p>{procedure.data?.name||'Procedimento não localizado'} · Versão {version.data?.version??'não localizada'}</p></div><small>Ref. {id.slice(0,8).toUpperCase()}</small></div></header>
 {test&&<p className="print-test">FICHA FICTÍCIA DE TESTE — SEM VALIDADE PARA ATENDIMENTO REAL</p>}
 {incomplete&&<p className="print-test">Exportação indisponível: não foi possível consultar todos os dados. Retorne à ficha e tente novamente.</p>}
 <section><h3>01 / Identificação</h3><dl className="print-fields"><div><dt>Cliente</dt><dd>{client.data?client.data.first_name+' '+client.data.last_name:'Não localizada'}</dd></div><div><dt>Nascimento</dt><dd>{birthDate(client.data?.birth_date)}</dd></div><div><dt>Telefone</dt><dd>{show(client.data?.phone)}</dd></div><div><dt>Recebida em</dt><dd>{date(f.created_at)}</dd></div></dl>{!test&&answers._intake_details!==null&&typeof answers._intake_details==='object'&&<Fields record={answers._intake_details as Record<string,unknown>} labels={{email:'E-mail',instagram:'Instagram',address:'Endereço',document:'RG/CPF',healthDetail:'Informações complementares'}}/>}<p className="print-ref">Identificador do registro: {id}</p></section>
 <section><h3>02 / Alertas de atenção</h3><p className="print-muted">Sinalizações da versão registrada. Não constituem diagnóstico ou contraindicação automática.</p>{review.error||!review.data?<p>Consulta indisponível.</p>:alerts.length?alerts.map((a,i)=><div className={'print-alert print-'+a.severity} key={i}><small>{severityLabels[a.severity]}</small><strong>{a.label}</strong><p>Resposta: {a.answer}</p><p>{a.message}</p></div>):<p>Nenhum alerta registrado.</p>}</section>
 <section><h3>03 / Respostas originais</h3>{qs.length?qs.map((q,i)=><div className="print-answer" key={q.id+i}><div className="print-answer-line"><strong>{i+1}. {q.label}</strong><span className={answers[q.id]==='Sim'||answers[q.id]==='Não'?'print-binary':'print-text-answer'}>{show(answers[q.id])}</span></div>{q.follow&&answers[q.id+'-follow']!=null&&<div className="print-answer-line print-follow-line"><span>{q.follow}</span><span>{show(answers[q.id+'-follow'])}</span></div>}</div>):<p>Modelo original não reconhecido.</p>}</section>
 <section><h3>04 / Termos e assinatura</h3><p className="print-term">{show(f.terms_snapshot?.text??f.terms_snapshot)}</p><dl className="print-fields"><div><dt>Termo aceito</dt><dd>{show(f.consent_records?.accepted)}</dd></div><div><dt>Data da assinatura</dt><dd>{date(f.signed_at)}</dd></div>{isLash&&<><div><dt>Registro fotográfico</dt><dd>{show(f.consent_records?.photo)}</dd></div><div><dt>Divulgação de imagens</dt><dd>{show(f.consent_records?.publicity)}</dd></div></>}</dl>{typeof png==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(png)?<figure className="print-signature"><img src={png} width={700} height={220} alt="Assinatura registrada"/><figcaption>{test?'Assinatura fictícia de teste':'Imagem de assinatura registrada'}</figcaption></figure>:<p>Imagem de assinatura não disponível.</p>}</section>
 <section><h3>05 / Privacidade e consentimento</h3>{f.consent_records?.privacy?.accepted===true?<><dl className="print-fields"><div><dt>Versão do aviso</dt><dd>{show(f.consent_records.privacy.version)}</dd></div><div><dt>Registrado em</dt><dd>{date(f.consent_records.privacy.recorded_at)}</dd></div></dl><p className="print-term">{show(f.consent_records.privacy.notice)}</p><p className="print-term">{show(f.consent_records.privacy.statement)}</p>{f.consent_records.privacy.simulation===true&&<p className="print-muted">Consentimento simulado, sem validade para tratamento de dados reais.</p>}</>:<p>Consentimento de privacidade não registrado nesta ficha anterior.</p>}</section>
 <section><h3>06 / Revisão profissional</h3><p>Status: {statusLabels[review.data?.status||'']||'Não disponível'}</p><p className="print-term">{show(review.data?.professional_notes)}</p></section>
 {isLash&&<><section><h3>07 / Avaliação tricológica</h3>{trich?.data?<Fields record={trich.data} labels={trichLabels}/>:<p>Nenhuma avaliação registrada.</p>}</section><section><h3>08 / Registro técnico</h3>{tech?.data?<Fields record={tech.data} labels={techLabels}/>:<p>Nenhum registro técnico disponível.</p>}</section></>}
 <footer className="print-footer">Documento confidencial · {studio.name} · Emitido em {date(new Date().toISOString())}</footer></article></main>
}
