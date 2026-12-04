'use client';
import {useActionState,useState} from 'react';
import {Save,LoaderCircle,ChevronDown} from 'lucide-react';
import {saveTechnical} from './technical-action';
import {technical,trichology} from './technical-fields';
export default function TechnicalForm({id,kind,record}:{id:string;kind:'technical'|'trichology';record:Record<string,unknown>}){
 const [state,action,pending]=useActionState(saveTechnical,{ok:false,message:''});
 const [open,setOpen]=useState(true);
 const fields=kind==='technical'?technical:trichology;
 return <section className="dash-card technical-card"><button type="button" className="technical-heading" aria-expanded={open} onClick={()=>setOpen(!open)}><span><strong>{kind==='technical'?'Registro técnico':'Avaliação tricológica'}</strong><small>Preenchimento exclusivo da profissional</small></span><ChevronDown size={18} style={{transform:open?'rotate(180deg)':'none'}}/></button>{open&&<form action={action} className="review-editor technical-editor"><input type="hidden" name="id" value={id}/><input type="hidden" name="kind" value={kind}/><div className="technical-fields">{fields.map(f=><label key={f.name}>{f.label}{f.options?<select name={f.name} defaultValue={String(record[f.name]??'')} disabled={pending}><option value="">Não informado</option>{f.options.map(o=><option key={o}>{o}</option>)}</select>:<input name={f.name} type={f.type||'text'} defaultValue={f.type==='time'?String(record[f.name]??'').slice(0,5):String(record[f.name]??'')} maxLength={f.max} min={f.type==='number'?0:undefined} step={f.type==='number'?'0.01':undefined} disabled={pending}/>}</label>)}</div><button className="primary" type="submit" disabled={pending}>{pending?<LoaderCircle size={16} className="spin"/>:<Save size={16}/>} {pending?'Salvando...':'Salvar registro'}</button>{state.message&&<p role="status" className={state.ok?'review-success':'form-error'}>{state.message}</p>}</form>}</section>
}
