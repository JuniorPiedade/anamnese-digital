'use client';
import {useState} from 'react';
import Link from 'next/link';
import FormPreview from './form-preview';
import type {Branding} from './lib/studio-branding';
import {ArrowRight,Check,ShieldCheck,Sparkles,Eye,Clock3,ArrowUpRight} from 'lucide-react';
type Procedure='lash'|'brow';
const procedures=[{id:'lash' as const,name:'Lash Design',description:'Extensão e embelezamento de cílios.',Icon:Eye},{id:'brow' as const,name:'Brow Lamination',description:'Alinhamento e modelagem das sobrancelhas.',Icon:Sparkles}];
export default function PortalHome({branding}:{branding:Branding|null}){
 const [selected,setSelected]=useState<Procedure|null>(null),[preview,setPreview]=useState(false);
 return <main className="portal public-portal" data-theme="mono">
 <div className={'public-layout '+(preview?'in-form':'')}>
 
 <section className="public-panel centered-panel">{!preview&&<div className={"portal-brand-frame "+(branding?.imageKind==='avatar'?'portal-avatar-frame':'')}>{branding?.image?<img src={branding.image} alt={branding.name}/>:<div className="portal-brand-fallback"><Sparkles size={25} strokeWidth={1.2}/><strong>{branding?.name||"anamnese."}</strong></div>}</div>}<div className="overline"><span className="tiny-dot"/> {preview?'FICHA DIGITAL':'SEU PRIMEIRO PASSO'}</div><h1>{preview?'Seu procedimento.':'Olá, seja bem-vinda.'}</h1><p className="intro">{preview?procedures.find(p=>p.id===selected)?.name:'Cada detalhe importa. Conte um pouco sobre você para que seu atendimento seja ainda mais personalizado.'}</p>
 {preview&&selected?<FormPreview key={selected} procedure={selected} onBack={()=>{setPreview(false);window.scrollTo(0,0)}}/>:<><div className="section-label"><span>Escolha seu procedimento</span><small>01 / 02</small></div><div className="choices" role="group" aria-label="Procedimento">{procedures.map(({id,name,description,Icon},i)=><button type="button" className="choice" key={id} aria-pressed={selected===id} onClick={()=>setSelected(id)}><span className="symbol"><Icon size={25} strokeWidth={1.35}/></span><span className="choice-text"><span className="choice-number">0{i+1} / PROCEDIMENTO</span><span className="choice-title">{name}</span><span className="description">{description}</span></span><span className="indicator">{selected===id?<Check size={15}/>:<ArrowRight size={16}/>}</span></button>)}</div><button type="button" className="primary" disabled={!selected} onClick={()=>{setPreview(true);window.scrollTo(0,0)}}>Iniciar minha anamnese <ArrowRight size={18}/></button><div className="trust-row"><span><Clock3 size={15}/> Preencha no seu ritmo</span><span><ShieldCheck size={15}/> Ambiente de teste</span></div></>}
 <div className="preview-foot"><span className="tiny-dot"/> Ambiente de demonstração · use dados fictícios</div>{!preview&&<footer className="portal-professional">{branding?.professionalName&&<strong>{branding.professionalName}</strong>}{branding?.instagram&&<a href={'https://www.instagram.com/'+branding.instagram+'/'} target="_blank" rel="noopener noreferrer">@{branding.instagram}</a>}</footer>}</section></div><footer className="portal-access"><Link href="/admin">Área profissional <ArrowUpRight size={13}/></Link></footer></main>
}
