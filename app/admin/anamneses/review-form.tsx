'use client';
import {useActionState} from 'react';
import {Save,LoaderCircle} from 'lucide-react';
import {saveReview} from './review-action';
export default function ReviewForm({id,status,notes}:{id:string;status:string;notes:string}){
 const [state,action,pending]=useActionState(saveReview,{ok:false,message:''});
 return <form action={action} className="review-editor"><input type="hidden" name="id" value={id}/><label>Status da avaliação<select name="status" defaultValue={status} disabled={pending}><option value="new">Nova</option><option value="reviewing">Em revisão</option><option value="reviewed">Revisada</option><option value="archived">Arquivada</option></select></label><label>Observações profissionais<textarea name="notes" defaultValue={notes} maxLength={5000} rows={5} placeholder="Registre suas observações sobre o atendimento." disabled={pending}/></label><button className="primary" disabled={pending} type="submit">{pending?<LoaderCircle className="spin" size={16}/>:<Save size={16}/>} {pending?'Salvando...':'Salvar avaliação'}</button>{state.message&&<p role="status" className={state.ok?'review-success':'form-error'}>{state.message}</p>}</form>
}
