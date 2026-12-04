'use server';
import {createClient} from '@supabase/supabase-js';
import {revalidatePath} from 'next/cache';
import {adminContext} from '../context';
export type LibraryState={ok:boolean;message:string};
export async function saveItem(_prev:LibraryState,form:FormData):Promise<LibraryState>{
 const {supabase,studio}=await adminContext();
 const fail=(message:string):LibraryState=>({ok:false,message});
 const id=String(form.get('id')||''),intent=String(form.get('intent')||'save');
 if(id&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return fail('Item inválido.');
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)return fail('Servidor não configurado.');
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const existing=id?await supabase.from('library_items').select('id,cover_image,gallery').eq('id',id).eq('establishment_id',studio.id).maybeSingle():null;
 if(id&&(existing?.error||!existing?.data))return fail('Item não localizado.');
 const prefix=studio.id+'/library/';
 const owned=(v:unknown):v is string=>typeof v==='string'&&v.startsWith(prefix);
 const previous=[existing?.data?.cover_image,...(Array.isArray(existing?.data?.gallery)?existing.data.gallery:[])].filter(owned);
 if(intent==='delete'){
 if(!id)return fail('Item inválido.');
 const {data,error}=await db.from('library_items').delete().eq('id',id).eq('establishment_id',studio.id).select('id').maybeSingle();
 if(error||!data)return fail('Não foi possível excluir.');
 if(previous.length)await db.storage.from('studio-assets').remove(previous);
 revalidatePath('/admin/biblioteca');revalidatePath('/catalogo');return {ok:true,message:'Item excluído.'};
 }
 if(intent!=='save')return fail('Ação inválida.');
 const name=String(form.get('name')||'').trim(),description=String(form.get('description')||'').trim(),category=String(form.get('category')||'').trim(),item_type=String(form.get('item_type')||''),raw=String(form.get('price')||'').trim();
 if(!name||name.length>100||description.length>1500||category.length>80||!['service','product'].includes(item_type))return fail('Confira os dados do item.');
 const price=raw?Number(raw):null;
 if(price!==null&&(!/^\d+(\.\d{1,2})?$/.test(raw)||!Number.isFinite(price)||price>99999999.99))return fail('Preço inválido.');
 const active=form.get('active')==='on',is_public=active&&form.get('is_public')==='on';
 let cover=owned(existing?.data?.cover_image)&&form.get('remove_cover')!=='on'?existing.data.cover_image:null;
 let gallery=(Array.isArray(existing?.data?.gallery)?existing.data.gallery:[]).filter(owned).filter((p:string)=>!form.getAll('remove_gallery').includes(p));
 const files=[...form.getAll('cover').map(f=>({f,cover:true})),...form.getAll('gallery').map(f=>({f,cover:false}))].filter((x):x is {f:File;cover:boolean}=>x.f instanceof File&&x.f.size>0);
 if(files.filter(x=>!x.cover).length+gallery.length>5||files.filter(x=>x.cover).length>1)return fail('Use uma capa e até cinco imagens na galeria.');
 if(files.reduce((sum,x)=>sum+x.f.size,0)>700000)return fail('O conjunto de novas imagens deve ter até 700 KB. Reduza as imagens antes de enviar.');
 const prepared:{path:string;bytes:ArrayBuffer;mime:string;cover:boolean}[]=[];
 for(const {f,cover} of files){
 const bytes=await f.arrayBuffer(),b=new Uint8Array(bytes);
 const png=b.length>24&&[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n),jpg=b.length>4&&b[0]===255&&b[1]===216&&b[2]===255,webp=b.length>16&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
 if(!png&&!jpg&&!webp)return fail('Use somente PNG, JPG ou WebP.');
 prepared.push({path:prefix+crypto.randomUUID()+'.'+(png?'png':jpg?'jpg':'webp'),bytes,mime:png?'image/png':jpg?'image/jpeg':'image/webp',cover});
 }
 const created:string[]=[];
 for(const p of prepared){
 const {error}=await db.storage.from('studio-assets').upload(p.path,p.bytes,{contentType:p.mime,upsert:false});
 if(error){if(created.length)await db.storage.from('studio-assets').remove(created);return fail('Falha ao enviar as imagens.')}
 created.push(p.path);if(p.cover)cover=p.path;else gallery.push(p.path);
 }
 const values={name,description,category,item_type,price,active,is_public,cover_image:cover,gallery};
 const result=id?await db.from('library_items').update(values).eq('id',id).eq('establishment_id',studio.id).select('id').maybeSingle():await db.from('library_items').insert({...values,establishment_id:studio.id}).select('id').single();
 if(result.error||!result.data){if(created.length)await db.storage.from('studio-assets').remove(created);return fail('Não foi possível salvar o item.')}
 const unused=previous.filter(p=>p!==cover&&!gallery.includes(p));if(unused.length)await db.storage.from('studio-assets').remove(unused);
 revalidatePath('/admin/biblioteca');revalidatePath('/catalogo');return {ok:true,message:'Item salvo com sucesso.'};
}
