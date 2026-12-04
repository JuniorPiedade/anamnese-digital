import {parseRules,type AlertRule} from '../../lib/alert-rules';
import Workspace from '../workspace';
import {adminContext} from '../context';
import Editor,{type Template} from './editor';
import {brow,lash,health,terms,type Question} from '../../questions';
export const dynamic='force-dynamic';
export default async function Forms(){
 const {supabase,studio,theme}=await adminContext();
 const {data:procedures,error}=await supabase.from('procedures').select('id,name,slug').eq('establishment_id',studio.id).in('slug',['lash-design','brow-lamination']).order('name');
 const {data:versions,error:versionError}=await supabase.from('form_versions').select('procedure_id,version,questions,terms,published,alert_rules').eq('establishment_id',studio.id).order('version',{ascending:false});
 const templates:Template[]=(procedures||[]).map(p=>{
 const history=(versions||[]).filter(v=>v.procedure_id===p.id),latest=history[0],isBrow=p.slug==='brow-lamination';
 const defaults=isBrow?brow:[...lash,...health];
 const source:Question[]=Array.isArray(latest?.questions)&&latest.questions.length?latest.questions:defaults;
 // Legacy Lash template repeats l5; retain its first occurrence in new drafts.
 const questions=source.filter((q,i)=>source.findIndex(x=>x.id===q.id)===i);
 let rules:AlertRule[]=[];try{rules=parseRules(latest?.alert_rules||[],questions)}catch{}
 return {rules,slug:p.slug,name:p.name,questions,term:typeof latest?.terms?.text==='string'?latest.terms.text:terms[isBrow?'brow':'lash'],versions:history.map(v=>({version:v.version,published:v.published}))};
 });
 return <Workspace studio={studio} theme={theme} active="Formulários"><div className="dash-heading"><div><div className="overline">PERSONALIZE SEU ATENDIMENTO</div><h1>Formulários.</h1><p className="intro">Personalize as perguntas e os termos de cada procedimento.</p></div></div>{error||versionError?<p role="alert">Não foi possível carregar as versões.</p>:<Editor templates={templates}/>}</Workspace>
}
