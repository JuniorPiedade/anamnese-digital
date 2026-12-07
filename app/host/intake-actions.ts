'use server';
import {redirect} from 'next/navigation';
import {requireHost,hostDatabase} from '../lib/host-access';
export async function setIntake(form:FormData){
 const host=await requireHost();
 const id=String(form.get('studio')||''),mode=form.get('enabled');
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||(mode!=='true'&&mode!=='false'))redirect('/host?intake=error#portais');
 if(mode==='true'&&process.env.PUBLIC_INTAKE_READY!=='true')redirect('/host?intake=blocked#portais');
 const {data,error}=await hostDatabase().rpc('set_public_intake',{p_host:host.user.id,p_session:host.sid,p_studio:id,p_enabled:mode==='true'});
 redirect('/host?intake='+(!error&&data?(mode==='true'?'enabled':'disabled'):'error')+'#portais');
}
