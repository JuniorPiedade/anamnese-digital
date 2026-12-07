'use client';
import {useActionState} from 'react';
import {runDiagnostic,type Diagnostic} from './actions';
const initial:Diagnostic={secret:false,proxy:false,database:false,limit:false,cleanup:false,blocked:false,ran:false};
export default function DiagnosticForm(){
 const [state,action,pending]=useActionState(runDiagnostic,initial);
 const items:[string,boolean][]=[['Chave secreta configurada',state.secret],['Cabeçalho de IP disponível na Vercel',state.proxy],['Recebimento global bloqueado',state.blocked],['Conexão com a função SQL',state.database],['Dez tentativas aceitas e a décima primeira bloqueada',state.limit],['Registro temporário removido',state.cleanup]];
 return <form action={action}><button className="primary" disabled={pending} type="submit">{pending?'Verificando...':'Executar diagnóstico'}</button>{state.ran&&<div role="status" style={{display:'grid',gap:8,marginTop:16}}>{items.map(([label,ok])=><p key={label}>{ok?'✓':'✗'} {label}</p>)}<strong>{items.every(([,ok])=>ok)?'Diagnóstico aprovado.':'Diagnóstico incompleto ou com falhas.'}</strong></div>}</form>;
}
