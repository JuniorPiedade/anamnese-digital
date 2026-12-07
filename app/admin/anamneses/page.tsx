import Workspace from '../workspace';
import Directory,{type DirectoryRow} from '../directory';
import {adminContext} from '../context';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{deletion?:string}>}){
 const {deletion}=await searchParams;
 const {supabase,studio,theme}=await adminContext();
 const [forms,clients,procedures,reviews]=await Promise.all([
 supabase.from('submissions').select('id,client_id,procedure_id,created_at,consent_records').eq('establishment_id',studio.id).order('created_at',{ascending:false}).limit(1000),
 supabase.from('clients').select('id,first_name,last_name,phone').eq('establishment_id',studio.id).limit(1000),
 supabase.from('procedures').select('id,name').eq('establishment_id',studio.id),
 supabase.from('submission_reviews').select('submission_id,status,alerts').eq('establishment_id',studio.id).limit(1000)]);
 const cs=new Map<string,{first_name:string;last_name:string;phone:string|null}>((clients.data||[]).map((c:{id:string;first_name:string;last_name:string;phone:string|null})=>[c.id,c]));
 const ps=new Map<string,string>((procedures.data||[]).map((p:{id:string;name:string})=>[p.id,p.name]));
 const rs=new Map<string,{status:string;alerts:unknown}>((reviews.data||[]).map((r:{submission_id:string;status:string;alerts:unknown})=>[r.submission_id,r]));
 const rows:DirectoryRow[]=(forms.data||[]).map((f:{id:string;client_id:string;procedure_id:string;created_at:string;consent_records?:{test?:boolean}})=>{const c=cs.get(f.client_id),r=rs.get(f.id);return {id:f.id,test:f.consent_records?.test===true,name:c?c.first_name+' '+c.last_name:'Cliente não localizada',phone:c?.phone||'',date:f.created_at,procedure:ps.get(f.procedure_id)||'Procedimento',status:r?.status||'new',alerts:Array.isArray(r?.alerts)?r.alerts.length:0}});
 return <Workspace studio={studio} theme={theme} active="Anamneses"><div className="dash-heading"><div><div className="overline">CENTRAL DE ATENDIMENTO</div><h1>Anamneses.</h1><p className="intro">Organize e consulte as fichas do seu estabelecimento.</p></div></div>{deletion==='ok'&&<p role="status">Ficha de teste excluída com sucesso.</p>}{deletion==='error'&&<p role="alert" className="form-error">Não foi possível excluir a ficha. Confira se ela é de teste e se a atualização do banco foi instalada.</p>}{[forms,clients,procedures,reviews].some(r=>r.error)?<p role="alert" className="form-error">Não foi possível consultar todos os registros. Tente atualizar a página.</p>:<Directory rows={rows} kind="forms"/>}<p className="directory-note">Consulta inicial de até 1.000 registros. O recebimento público ainda está desativado.</p></Workspace>
}
