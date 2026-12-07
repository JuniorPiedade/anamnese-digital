'use client';
import {useState,useEffect} from 'react';
import QRCode from 'qrcode';
import {Copy,Check,Share2,Download,QrCode} from 'lucide-react';
export default function PortalShare({path}:{path:string}){
 const [message,setMessage]=useState(''),[qr,setQr]=useState(''),[qrError,setQrError]=useState(false),[open,setOpen]=useState(false);
 const url=new URL(path,'https://www.meanamnese.com.br').href;
 useEffect(()=>{if(!open)return;let active=true;setQr('');setQrError(false);QRCode.toDataURL(url,{width:640,margin:4,errorCorrectionLevel:'M',color:{dark:'#000000',light:'#ffffff'}}).then(value=>{if(active)setQr(value)}).catch(()=>{if(active)setQrError(true)});return()=>{active=false}},[url,open]);
 async function copy(){try{await navigator.clipboard.writeText(url);setMessage('Link copiado!')}catch{setMessage('Não foi possível copiar. Abra o portal para copiar o endereço.');}}
 return <div className="portal-share"><div className="portal-share-actions"><button type="button" className="secondary-action" onClick={copy}>{message==='Link copiado!'?<Check size={16}/>:<Copy size={16}/>} Copiar link</button><a className="secondary-action" href={'https://wa.me/?text='+encodeURIComponent('Olá! Preencha sua anamnese antes do atendimento: '+url)} target="_blank" rel="noopener noreferrer"><Share2 size={16}/> Compartilhar</a><button type="button" className="secondary-action" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><QrCode size={16}/> {open?'Ocultar QR Code':'Meu QR Code'}</button></div><small role="status">{message}</small>{open&&<div className="portal-qr"><strong>Seu portal, a um scan de distância.</strong>{qr?<><img src={qr} width={200} height={200} alt="QR Code do portal público"/><a className="secondary-action" href={qr} download="me-anamnese-portal.png"><Download size={16}/> Baixar PNG</a></>:<p role="status">{qrError?'Não foi possível gerar o QR Code.':'Gerando QR Code...'}</p>}<small>Use em cartões, recepção ou materiais impressos.</small></div>}</div>
}
