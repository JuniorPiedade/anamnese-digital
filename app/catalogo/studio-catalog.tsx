import Link from 'next/link';
import {createClient} from '@supabase/supabase-js';
import {ArrowLeft,Images} from 'lucide-react';
import {studioBranding} from '../lib/studio-branding';
import {notFound} from 'next/navigation';
export default async function StudioCatalog({studioId,backHref='/'}:{studioId?:string;backHref?:string}){

 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 const db=url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null;
 const query=db?.from('establishments').select('id,whatsapp');
 const studios=query?await (studioId?query.eq('id',studioId):query).limit(2):null;
 const studio=studios&&!studios.error&&studios.data?.length===1?studios.data[0]:null;
 if(!studio)notFound();
 const branding=await studioBranding(studio.id);
 const result=db&&studio?await db.from('library_items').select('id,name,description,category,item_type,price,cover_image,gallery').eq('establishment_id',studio.id).eq('active',true).eq('is_public',true).order('sort_order').order('name').limit(200):null;
 const digits=String(studio?.whatsapp||'').replace(/\D/g,'');
 const phone=/^\d{10,11}$/.test(digits)?'55'+digits:/^\d{12,15}$/.test(digits)?digits:null;
 const contact=(message:string)=>'https://wa.me/'+phone+'?text='+encodeURIComponent(message);
 const rows=(result?.data||[]) as {id:string;name:string;description:string|null;category:string|null;item_type:string;price:number|null;cover_image:string|null;gallery:unknown}[];
 const valid=(p:unknown):p is string=>typeof p==='string'&&!!studio&&p.startsWith(studio.id+'/library/');
 const paths=Array.from(new Set<string>(rows.flatMap(r=>[r.cover_image,...(Array.isArray(r.gallery)?r.gallery:[])].filter(valid))));
 const signed=db&&paths.length?await db.storage.from('studio-assets').createSignedUrls(paths,300):null;
 const images=new Map<string,string>((signed?.data||[]).flatMap((p):[string,string][]=>typeof p.path==='string'&&typeof p.signedUrl==='string'?[[p.path,p.signedUrl]]:[]));
 return <main className="portal catalog-portal" data-theme="mono"><div className="catalog-shell"><Link href={backHref} className="quiet-link"><ArrowLeft size={16}/> Voltar à anamnese</Link><header className="catalog-heading">{branding?.image&&<img className={branding.imageKind==='avatar'?'catalog-avatar':'catalog-logo'} src={branding.image} alt={branding.name}/>}<div className="overline">BELEZA · CUIDADO</div><h1>Conheça nosso trabalho.</h1><p className="intro">{branding?.name||'Serviços e produtos'}</p>{phone&&<a className="secondary-action" href={contact('Olá! Gostaria de saber mais sobre seus serviços e produtos.')} target="_blank" rel="noopener noreferrer"><WhatsAppIcon/> Fale conosco</a>}</header><div className="library-grid">{rows.map(r=><article className="dash-card library-card" key={r.id}><div className="library-cover">{images.get(r.cover_image||'')?<img src={images.get(r.cover_image||'')} alt={r.name}/>:<Images size={32}/>}</div><div className="library-card-body"><small>{r.category|| (r.item_type==='service'?'Serviço':'Produto')}</small><h2>{r.name}</h2><p>{r.description}</p><strong>{r.price==null?'Sob consulta':Number(r.price).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong>{Array.isArray(r.gallery)&&<div className="catalog-gallery">{r.gallery.filter(valid).map((p:string)=>images.get(p)?<a key={p} href={images.get(p)} target="_blank" rel="noopener noreferrer"><img src={images.get(p)} alt={'Imagem de '+r.name}/></a>:null)}</div>}{phone&&<a className="secondary-action" style={{marginTop:12,width:'100%',background:'linear-gradient(135deg,#404040,#111)',color:'#fff',borderColor:'transparent',minHeight:44}} href={contact(r.item_type==='service'?'Olá! Gostaria de saber mais e agendar o serviço '+r.name+'.':'Olá! Tenho interesse no produto '+r.name+'.')} target="_blank" rel="noopener noreferrer"><WhatsAppIcon/>{r.item_type==='service'?'Agendar este serviço':'Tenho interesse'}</a>}</div></article>)}</div>{!rows.length&&<div className="dash-card empty-state"><p>{result?.error?'Catálogo temporariamente indisponível.':'Nenhum item publicado no momento.'}</p></div>}<footer className="portal-professional">{branding?.professionalName&&<strong>{branding.professionalName}</strong>}{branding?.instagram&&<a href={'https://www.instagram.com/'+branding.instagram+'/'} target="_blank" rel="noopener noreferrer">@{branding.instagram}</a>}</footer></div></main>
}

function WhatsAppIcon(){return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.3-4.8a8.5 8.5 0 1 1 16.2-3.9Z"/><path d="M8.2 7.5c-.7.1-1.3.9-1.1 2.1.5 3 3.5 6 6.5 6.5 1.2.2 2-.4 2.1-1.1l.2-.8-2.5-1.2-.9 1c-1.5-.6-2.6-1.7-3.2-3.2l1-.9-1.2-2.5-.9.1Z"/></svg>}
