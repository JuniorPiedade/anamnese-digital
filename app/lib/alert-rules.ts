import type {Question} from '../questions';
export type Severity='critical'|'moderate'|'info';
export type AlertRule={questionId:string;answer:'Sim'|'Não';severity:Severity;message:string};
export type RecordedAlert=AlertRule&{label:string};
export const severityLabels:Record<Severity,string>={critical:'Atenção crítica',moderate:'Atenção moderada',info:'Informativo'};
export function parseRules(value:unknown,questions:Question[]):AlertRule[]{
 if(!Array.isArray(value)||value.length>160)throw Error('Regras inválidas');
 const ids=new Set<string>();
 return value.map((x:unknown)=>{
 if(!x||typeof x!=='object')throw Error('Regra inválida');
 const r=x as Record<string,unknown>,q=questions.find(q=>q.id===r.questionId);
 if(!q||q.type==='text'||(r.answer!=='Sim'&&r.answer!=='Não')||(r.severity!=='critical'&&r.severity!=='moderate'&&r.severity!=='info')||typeof r.message!=='string'||r.message.length>500||!r.message.trim())throw Error('Regra inválida');
 const key=q.id+':'+r.answer;if(ids.has(key))throw Error('Regra repetida');ids.add(key);
 return {questionId:q.id,answer:r.answer,severity:r.severity,message:r.message.trim()};
 });
}
export function readAlerts(value:unknown):RecordedAlert[]{
 if(!Array.isArray(value))return [];
 return value.filter((r):r is RecordedAlert=>!!r&&typeof r==='object'&&typeof r.questionId==='string'&&typeof r.label==='string'&&typeof r.message==='string'&&(r.answer==='Sim'||r.answer==='Não')&&['critical','moderate','info'].includes(r.severity));
}
