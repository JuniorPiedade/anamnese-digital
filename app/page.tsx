'use client';
import { useState } from 'react';
import { ArrowRight, Check, ShieldCheck, Sparkles, Eye, Palette, ArrowLeft } from 'lucide-react';
type Theme = 'dark' | 'clean' | 'vibes';
type Procedure = 'lash' | 'brow';
const procedures = [{id:'lash' as const,name:'Lash Design',description:'Extensão e embelezamento de cílios.',Icon:Eye},{id:'brow' as const,name:'Brow Lamination',description:'Alinhamento e modelagem das sobrancelhas.',Icon:Sparkles}];
export default function Home(){
 const [theme,setTheme]=useState<Theme>('dark');
 const [selected,setSelected]=useState<Procedure|null>(null);
 const [preview,setPreview]=useState(false);
 return <main className="portal" data-theme={theme}>
 <header className="top"><span className="brand"><Sparkles size={17}/> anamnese digital</span><label className="theme"><Palette size={16}/><select aria-label="Tema da prévia" value={theme} onChange={e=>setTheme(e.target.value as Theme)}><option value="dark">Dark Minimalist</option><option value="clean">Clean Basic</option><option value="vibes">Vibes</option></select></label></header>
 <section className="content">
 <div className="eyebrow">UM MOMENTO DE CUIDADO</div>
 <h1>{preview?'Seu procedimento':'Olá, seja bem-vinda.'}</h1>
 <p className="intro">{preview?'Você selecionou '+procedures.find(p=>p.id===selected)?.name+'.':'Para oferecer um atendimento personalizado e cuidadoso, precisamos conhecer um pouco mais sobre você.'}</p>
 {preview ? <div className="notice"><p>Esta é uma prévia da interface. O formulário ainda está em desenvolvimento e não recebe dados pessoais.</p><button className="back" onClick={()=>setPreview(false)}><ArrowLeft size={16}/> Voltar</button></div> : <>
 <p className="question" id="procedure-label">Qual procedimento você vai realizar?</p>
 <div className="choices" role="group" aria-labelledby="procedure-label">{procedures.map(({id,name,description,Icon})=><button key={id} className="choice" aria-pressed={selected===id} onClick={()=>setSelected(id)}><span className="symbol"><Icon size={24} strokeWidth={1.4}/></span><span className="choice-text"><span className="choice-title">{name}</span><span className="description">{description}</span></span><span className="indicator">{selected===id?<Check size={15}/>:<ArrowRight size={16}/>}</span></button>)}</div>
 <button className="primary" disabled={!selected} onClick={()=>setPreview(true)}>Iniciar minha anamnese <ArrowRight size={17}/></button>
 </>}
 <p className="privacy"><ShieldCheck size={15}/> Prévia de desenvolvimento · sem coleta de dados</p>
 </section><footer>BELEZA · CUIDADO · CONFIANÇA</footer></main>
}
