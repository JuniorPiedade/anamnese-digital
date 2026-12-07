'use client';
import {useState} from 'react';
import {useFormStatus} from 'react-dom';
import {Trash2} from 'lucide-react';
import {deleteTestAnamnesis} from './delete-actions';
function Confirm(){const {pending}=useFormStatus();return <button type="submit" className="secondary-action" disabled={pending} style={{color:'#b91c1c'}}>{pending?'Excluindo...':'Confirmar exclusão'}</button>}
export default function DeleteTestButton({id}:{id:string}){
 const [open,setOpen]=useState(false);
 return <div style={{display:'inline-flex',flexDirection:'column',gap:8}}>{!open?<button type="button" className="secondary-action" aria-label="Excluir ficha de teste" onClick={()=>setOpen(true)} style={{color:'#b91c1c'}}><Trash2 size={16}/> Excluir teste</button>:<form action={deleteTestAnamnesis} style={{display:'grid',gap:8,padding:12,border:'1px solid currentColor',borderRadius:10}}><strong>Excluir ficha de teste?</strong><small>As respostas, assinatura e registros associados serão excluídos. Esta ação não pode ser desfeita.</small><input type="hidden" name="id" value={id}/><input type="hidden" name="confirm" value="yes"/><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><Confirm/><button type="button" className="secondary-action" onClick={()=>setOpen(false)}>Cancelar</button></div></form>}</div>
}
