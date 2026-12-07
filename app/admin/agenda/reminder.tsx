import Link from 'next/link';
import {CalendarDays,ArrowUpRight,MessageCircle} from 'lucide-react';
import {adminContext} from '../context';
import {localDay,addDays,startOfDay,formatDay,formatTime} from './dates';
export default async function AgendaReminder(){
 const {supabase,studio}=await adminContext();
 const today=localDay(),tomorrow=addDays(today,1);
 const [current,next]=await Promise.all([
 supabase.from('professional_appointments').select('id',{count:'exact',head:true}).eq('establishment_id',studio.id).gte('starts_at',startOfDay(today)).lt('starts_at',startOfDay(tomorrow)).in('status',['scheduled','confirmed']),
 supabase.from('professional_appointments').select('starts_at',{count:'exact'}).eq('establishment_id',studio.id).gte('starts_at',startOfDay(tomorrow)).lt('starts_at',startOfDay(addDays(tomorrow,1))).in('status',['scheduled','confirmed']).order('starts_at').limit(100)]);
 if(current.error||next.error)return <section className="dash-card" style={{marginBottom:18}}><p className="directory-note">Agenda temporariamente indisponível.</p><Link href="/admin/agenda">Consultar agenda</Link></section>;
 const count=next.count??0;
 const times=(next.data||[]).map(r=>formatTime(r.starts_at));
 const report=['ME ANAMNESE — Resumo da agenda','Amanhã, '+formatDay(tomorrow),count+' atendimento(s) agendado(s).',times.length?'Horários: '+times.join(' · '):'',count>times.length?'Consulte a agenda para os demais horários.':'','Acesse sua agenda: https://www.meanamnese.com.br/admin/agenda?day='+tomorrow].filter(Boolean).join('\n');
 return <section className="dash-card" style={{marginBottom:18}}><div className="card-heading"><div><div className="overline">MINHA ROTINA</div><h2>{count?'Prepare-se para amanhã':'Sua agenda de atendimentos'}</h2><p>{formatDay(tomorrow)}</p></div><CalendarDays size={23}/></div><div style={{display:'flex',flexWrap:'wrap',gap:18,margin:'12px 0'}}><div><strong style={{fontSize:27}}>{current.count??0}</strong><p>Hoje</p></div><div><strong style={{fontSize:27}}>{count}</strong><p>Amanhã</p></div></div>{count>0&&<p>{times.slice(0,8).join(' · ')}{count>8?' …':''}</p>}<div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:14}}><Link className="secondary-action" href={'/admin/agenda?day='+tomorrow}>Ver agenda de amanhã <ArrowUpRight size={15}/></Link>{count>0&&<a className="secondary-action" href={'https://wa.me/?text='+encodeURIComponent(report)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16}/> Compartilhar resumo</a>}</div><small className="directory-note">Resumo sem nomes ou dados clínicos. Envio manual pelo WhatsApp.</small></section>
}
