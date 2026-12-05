import {portalPath} from '../../lib/portal-path';
import {createClient} from '@supabase/supabase-js';
import Link from 'next/link';
import Workspace from '../workspace';
import {adminContext} from '../context';
import LibraryEditor,{type Item} from './library-editor';
export const dynamic='force-dynamic';
export default async function Library(){
 const {supabase,studio,theme}=await adminContext();
 const portal=portalPath(studio.portal_slug);
 const {data,error}=await supabase.from('library_items').select('id,name,description,category,item_type,price,active,is_public,cover_image,gallery').eq('establishment_id',studio.id).order('sort_order').order('name').limit(200);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 const db=url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null;
 const rows=(data||[]) as {id:string;name:string;description:string|null;category:string|null;item_type:string;price:number|null;active:boolean;is_public:boolean;cover_image:string|null;gallery:unknown}[];
 const paths=Array.from(new Set<string>(rows.flatMap(r=>[r.cover_image,...(Array.isArray(r.gallery)?r.gallery:[])].filter((p:unknown):p is string=>typeof p==='string'&&p.startsWith(studio.id+'/library/')))));
 const signed=db&&paths.length?await db.storage.from('studio-assets').createSignedUrls(paths,600):null;
 const urls=new Map<string,string>((signed?.data||[]).flatMap((p):[string,string][]=>typeof p.path==='string'&&typeof p.signedUrl==='string'?[[p.path,p.signedUrl]]:[]));
 const items:Item[]=rows.map(r=>({id:r.id,name:r.name,description:r.description,category:r.category,item_type:r.item_type,price:r.price,active:r.active,is_public:r.is_public,cover:urls.get(r.cover_image||'')||null,gallery:(Array.isArray(r.gallery)?r.gallery:[]).filter((p:unknown):p is string=>typeof p==='string'&&p.startsWith(studio.id+'/library/')).map((path:string)=>({path,url:urls.get(path)||null}))}));
 return <Workspace studio={studio} theme={theme} active="Biblioteca"><div className="dash-heading"><div><div className="overline">SEU PORTFÓLIO DIGITAL</div><h1>Biblioteca.</h1><p className="intro">Serviços, produtos e detalhes que valorizam seu trabalho.</p></div>{portal?<Link className="secondary-action" href={portal+"/catalogo"}>Visualizar catálogo ↗</Link>:<small>Portal não configurado</small>}</div>{error?<p role="alert">Não foi possível consultar a biblioteca.</p>:<LibraryEditor items={items}/>}</Workspace>
}
