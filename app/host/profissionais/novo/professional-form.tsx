'use client';
import {useState} from 'react';
import {useFormStatus} from 'react-dom';
import {createProfessional} from '../../professional-actions';
const inputStyle={border:'1px solid #bcbcbc',borderRadius:12,padding:'12px 14px',background:'#fff',color:'#171717',width:'100%',minHeight:46,boxSizing:'border-box' as const};
function Submit(){const {pending}=useFormStatus();return <button className="primary" type="submit" disabled={pending}>{pending?'Criando conta…':'Criar conta profissional'}</button>}
export default function ProfessionalForm(){
 const [name,setName]=useState(''),[slug,setSlug]=useState(''),[edited,setEdited]=useState(false),[show,setShow]=useState(false);
 function updateName(value:string){setName(value);if(!edited)setSlug(value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,63).replace(/^-+|-+$/g,''))}
 return <form action={createProfessional} className="fields" style={{display:'grid',gap:18}}>
 <label>Nome completo<input style={inputStyle} name="professional" value={name} onChange={e=>updateName(e.target.value)} required minLength={2} maxLength={120} autoComplete="off"/></label>
 <label>Nome do estabelecimento<input style={inputStyle} name="name" required minLength={2} maxLength={120}/></label>
 <label>E-mail de acesso<input style={inputStyle} name="email" type="email" required maxLength={254}/></label>
 <label>Senha inicial<input style={inputStyle} name="password" type={show?'text':'password'} required minLength={12} maxLength={72} autoComplete="new-password"/></label>
 <button type="button" className="secondary-action" onClick={()=>setShow(!show)} aria-pressed={show}>{show?'Ocultar senha':'Mostrar senha'}</button>
 <label>Identificador do portal<input style={inputStyle} name="slug" value={slug} onChange={e=>{setEdited(true);setSlug(e.target.value)}} placeholder="nome-profissional" required minLength={3} maxLength={63} pattern="[a-z0-9]+(-[a-z0-9]+)*" autoComplete="off"/></label>
 <small style={{overflowWrap:'anywhere'}}>Endereço: /anamnese/{slug||'identificador'}</small>
 <p>Procedimentos iniciais: Lash Design e Brow Lamination.</p><p>Use uma conta de teste com e-mail sob seu controle. A ativação será feita por e-mail. Não utilize dados de clientes reais.</p><Submit/></form>
}
