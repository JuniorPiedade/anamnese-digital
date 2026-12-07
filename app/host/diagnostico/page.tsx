import Link from 'next/link';
import {requireHost} from '../../lib/host-access';
import DiagnosticForm from './diagnostic-form';
export const dynamic='force-dynamic';
export default async function Page(){
 await requireHost();
 return <main className="portal" data-theme="mono"><section className="dash-card" style={{maxWidth:720,width:'100%',margin:'24px auto',padding:28}}><Link href="/host#seguranca">Voltar ao HOST</Link><h1>Diagnóstico de segurança.</h1><p>Teste restrito ao HOST, sem criar fichas ou ativar o recebimento público. Utiliza um identificador temporário e verifica o limite de tentativas.</p><DiagnosticForm/></section></main>;
}
