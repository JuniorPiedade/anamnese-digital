'use client';
import {useState} from 'react';
import {Copy,Check,Share2} from 'lucide-react';
export default function PortalShare({path}:{path:string}){
 const [message,setMessage]=useState('');
 const url=()=>new URL(path,'https://www.meanamnese.com.br').href;
 async function copy(){try{await navigator.clipboard.writeText(url());setMessage('Link copiado!')}catch{setMessage('Não foi possível copiar. Abra o portal para copiar o endereço.');}}
 return <div className="portal-share"><button type="button" className="secondary-action" onClick={copy}>{message==='Link copiado!'?<Check size={16}/>:<Copy size={16}/>} Copiar link</button><a className="secondary-action" href={'https://wa.me/?text='+encodeURIComponent('Olá! Preencha sua anamnese antes do atendimento: '+url())} target="_blank" rel="noopener noreferrer"><Share2 size={16}/> Compartilhar</a><small role="status">{message}</small></div>
}
