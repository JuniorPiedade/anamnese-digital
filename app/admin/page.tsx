import {redirect} from 'next/navigation';
import Link from 'next/link';
import {supabaseServer} from '../lib/supabase-server';
import {logout} from './actions';
export const dynamic='force-dynamic';
export default async function Admin(){
 const supabase=await supabaseServer();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect('/admin/login');
 const {data:studio,error}=await supabase.from('establishments').select('id,name,professional_name').eq('owner_id',user.id).limit(1).maybeSingle();
 if(error||!studio)return <main className="portal"><section className="content"><h1>Acesso indisponível</h1><p>Não foi possível localizar um estabelecimento autorizado.</p><form action={logout}><button className="primary">Sair</button></form></section></main>;
 const [theme,clients,submissions,review]=await Promise.all([
 supabase.from('theme_settings').select('admin_theme').eq('establishment_id',studio.id).maybeSingle(),
 supabase.from('clients').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id),
 supabase.from('submissions').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id),
 supabase.from('submission_reviews').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id).in('status',['new','reviewing'])
 ]);
 const stats=[['Clientes',clients],['Anamneses',submissions],['A revisar',review]] as const;
 return <main className="portal" data-theme={theme.data?.admin_theme||'dark'}><header className="top"><span className="brand">{studio.name}</span><form action={logout}><button className="back">Sair</button></form></header><section className="admin-content"><div className="eyebrow">PAINEL ADMINISTRATIVO</div><h1>Olá, {studio.professional_name||'profissional'}.</h1><p className="intro">Acompanhe suas fichas e clientes.</p><div className="admin-stats">{stats.map(([label,result])=><article className="notice" key={label}><p>{label}</p><strong>{result.error?'—':result.count??0}</strong></article>)}</div><article className="notice"><h2>Seu espaço de trabalho</h2><p>O acesso administrativo está protegido. O envio real de anamneses ainda não está habilitado.</p><Link className="back" href="/">Abrir portal de teste</Link></article></section></main>;
}
