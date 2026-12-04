'use server';
import {revalidatePath} from 'next/cache';
import {createClient} from '@supabase/supabase-js';
import {adminContext} from '../context';
export type ProfileState={ok:boolean;message:string};
export async function saveProfile(_prev:ProfileState,form:FormData):Promise<ProfileState>{
 const {supabase,studio}=await adminContext();
 const fail=(message:string):ProfileState=>({ok:false,message});
 const name=String(form.get('name')||'').trim(),professional_name=String(form.get('professional_name')||'').trim(),description=String(form.get('description')||'').trim(),instagram=String(form.get('instagram')||'').trim().replace(/^@/,'').toLowerCase(),whatsapp=String(form.get('whatsapp')||'').replace(/\D/g,''),email=String(form.get('email')||'').trim();
 if(!name||name.length>100||professional_name.length>100||description.length>500||instagram.length>30||instagram&&!/^[a-z0-9._]+$/.test(instagram)||whatsapp&&!/^\d{10,15}$/.test(whatsapp)||email&&(email.length>254||!/^\S+@\S+\.\S+$/.test(email)))return fail('Confira o nome e os dados de contato.');
 const {data:{user}}=await supabase.auth.getUser();if(!user)return fail('Sessão indisponível.');
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;if(!url||!key)return fail('Servidor não configurado.');
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const updates:Record<string,string|null>={name,professional_name:professional_name||null,description:description||null,instagram:instagram||null,whatsapp:whatsapp||null,email:email||null};
 const {data:old,error:oldError}=await supabase.from('establishments').select('logo_url,avatar_url').eq('id',studio.id).eq('owner_id',user.id).maybeSingle();if(oldError||!old)return fail('Perfil não localizado.');
 const uploads:{column:'logo_url'|'avatar_url';path:string;bytes:ArrayBuffer;mime:string}[]=[];
 for(const kind of ['logo','avatar'] as const){
 const file=form.get(kind),column=kind==='logo'?'logo_url':'avatar_url';
 if(form.get('remove_'+kind)==='on')updates[column]=null;
 if(!(file instanceof File)||!file.size)continue;
 if(file.size>2*1024*1024)return fail('Cada imagem deve ter até 2 MB.');
 const bytes=await file.arrayBuffer(),b=new Uint8Array(bytes);
 const png=b.length>24&&[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n),jpg=b.length>4&&b[0]===255&&b[1]===216&&b[2]===255,webp=b.length>16&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
 const mime=png?'image/png':jpg?'image/jpeg':webp?'image/webp':'';
 if(!mime)return fail('Utilize imagens PNG, JPG ou WebP.');
 const path=studio.id+'/'+kind+'-'+crypto.randomUUID()+'.'+(png?'png':jpg?'jpg':'webp');
 uploads.push({column,path,bytes,mime});updates[column]=path;
 }
 const created:string[]=[];
 for(const u of uploads){const {error}=await db.storage.from('studio-assets').upload(u.path,u.bytes,{contentType:u.mime,upsert:false});if(error){if(created.length)await db.storage.from('studio-assets').remove(created);return fail('Não foi possível enviar a imagem. Confira o armazenamento.')}created.push(u.path)}
 const {data,error}=await db.from('establishments').update(updates).eq('id',studio.id).eq('owner_id',user.id).select('id').maybeSingle();
 if(error||!data){if(created.length)await db.storage.from('studio-assets').remove(created);return fail('Não foi possível salvar as configurações.')}
 const obsolete=(['logo_url','avatar_url'] as const).filter(c=>c in updates&&old[c]!==updates[c]).map(c=>old[c]).filter((p):p is string=>typeof p==='string'&&p.startsWith(studio.id+'/'));
 if(obsolete.length)await db.storage.from('studio-assets').remove(obsolete);
 revalidatePath('/admin','layout');revalidatePath('/');
 return {ok:true,message:'Configurações salvas com sucesso.'};
}
