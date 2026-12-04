'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Link2,ClipboardList,FileText,ShieldCheck,ArrowUpRight} from 'lucide-react';
import {privacyNotice,privacyConsent,privacyVersion} from '../../lib/privacy';
export default function PortalManagement({procedures}:{procedures:{name:string;active:boolean}[]}){
 const [copied,setCopied]=useState(false),[copyError,setCopyError]=useState(false),[showPrivacy,setShowPrivacy]=useState(false);
 async function copy(){try{await navigator.clipboard.writeText(new URL('/',window.location.origin).href);setCopied(true);setCopyError(false)}catch{setCopyError(true)}}
 return <section className="dash-card" style={{marginTop:20}}><div className="card-heading"><div><h2>Gerenciamento do portal</h2><p>Organize a experiência das suas clientes.</p></div><Link2 size={22}/></div>
 <div style={{display:'grid',gap:12,marginTop:18}}>
 <article className="attention-item"><strong>Link da anamnese</strong><p>Conheça o formulário antes de disponibilizá-lo às suas clientes. O recebimento ainda não foi liberado.</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><Link className="secondary-action" href="/" target="_blank" rel="noopener noreferrer">Visualizar portal <ArrowUpRight size={14}/></Link><button className="secondary-action" type="button" onClick={copy}>{copied?'Link copiado':'Copiar link de prévia'}</button></div>{copyError&&<p role="alert">Não foi possível copiar. Abra a prévia e copie o endereço do navegador.</p>}</article>
 <article className="attention-item"><strong><ClipboardList size={16} style={{display:'inline',verticalAlign:'middle',marginRight:8}}/> Recebimento de anamneses</strong><p>Indisponível no momento. Você poderá liberar ou suspender o recebimento de novas fichas quando o portal estiver pronto para atendimento.</p></article>
 <article className="attention-item"><strong><FileText size={16} style={{display:'inline',verticalAlign:'middle',marginRight:8}}/> Procedimentos</strong>{procedures.length?procedures.map((p,i)=><p key={i}>{p.name} — {p.active?'Disponível na prévia':'Indisponível'}</p>):<p>Não foi possível consultar os procedimentos.</p>}<Link className="secondary-action" style={{justifySelf:'start'}} href="/admin/formularios">Gerenciar formulários</Link></article>
 <article className="attention-item"><strong><ShieldCheck size={16} style={{display:'inline',verticalAlign:'middle',marginRight:8}}/> Privacidade e consentimento</strong><p>Consulte o aviso apresentado no formulário.</p><button className="secondary-action" type="button" style={{justifySelf:'start'}} aria-expanded={showPrivacy} onClick={()=>setShowPrivacy(v=>!v)}>{showPrivacy?'Ocultar aviso':'Consultar aviso'}</button>{showPrivacy&&<div><p>{privacyNotice}</p><p style={{marginTop:8}}>{privacyConsent}</p><small>Prévia · Versão {privacyVersion}</small></div>}</article>
 </div></section>
}
