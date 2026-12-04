import Workspace from '../workspace';
import Directory,{type DirectoryRow} from '../directory';
import {adminContext} from '../context';
export const dynamic='force-dynamic';
export default async function Page(){
 const {supabase,studio,theme}=await adminContext();
 const [clients,forms]=await Promise.all([supabase.from('clients').select('id,first_name,last_name,phone,created_at').eq('establishment_id',studio.id).order('created_at',{ascending:false}).limit(1000),supabase.from('submissions').select('client_id').eq('establishment_id',studio.id).limit(1000)]);
 const counts=new Map<string,number>();for(const f of forms.data||[])counts.set(f.client_id,(counts.get(f.client_id)||0)+1);
 const rows:DirectoryRow[]=(clients.data||[]).map((c:{id:string;first_name:string;last_name:string;phone:string|null;created_at:string})=>({id:c.id,name:c.first_name+' '+c.last_name,phone:c.phone||'',date:c.created_at,count:counts.get(c.id)||0}));
 return <Workspace studio={studio} theme={theme} active="Clientes"><div className="dash-heading"><div><div className="overline">RELACIONAMENTO</div><h1>Clientes.</h1><p className="intro">Identificação e histórico de atendimento em um só lugar.</p></div></div>{clients.error||forms.error?<p role="alert" className="form-error">Não foi possível consultar os registros.</p>:<Directory rows={rows} kind="clients"/>}<p className="directory-note">Consulta inicial de até 1.000 registros.</p></Workspace>
}
