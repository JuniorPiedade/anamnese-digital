import {supabaseServer} from '../../../lib/supabase-server';
import {notFound} from 'next/navigation';
import {createClient} from '@supabase/supabase-js';
import PortalHome from '../../../portal-home';
import StudioCatalog from '../../../catalogo/studio-catalog';
import {studioBranding} from '../../../lib/studio-branding';
import {activeForms} from '../../../lib/active-forms';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function Page({params,searchParams}:{params:Promise<{slug:string;procedure?:string[]}>;searchParams:Promise<{validacao?:string}>}){
 const {slug,procedure}=await params;
 if(slug.length>63||slug.length<3||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))notFound();
 const kind=procedure?.[0];
 if((procedure?.length||0)>1||(kind&&kind!=='brow'&&kind!=='lash'&&kind!=='catalogo'))notFound();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)throw new Error('Servidor não configurado');
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:studio,error}=await db.from('establishments').select('id,owner_id,public_intake_enabled').eq('portal_slug',slug).maybeSingle();
 if(error)throw new Error('Portal temporariamente indisponível');
 if(!studio)notFound();
 if(kind==='catalogo')return <StudioCatalog studioId={studio.id} backHref={'/ficha/'+slug}/>;
 const branding=await studioBranding(studio.id);
 if(!branding)notFound();
 let publicSlug:string|undefined;
 let previewSlug:string|undefined;
 if((await searchParams).validacao==='1'){const auth=await supabaseServer();const {data:{user}}=await auth.auth.getUser();if(!user||user.id!==studio.owner_id||user.id===process.env.HOST_USER_ID)notFound();previewSlug=slug;}
 if(!previewSlug&&process.env.PUBLIC_INTAKE_READY==='true'){
  const {data:enabled}=await db.from('establishments').select('public_intake_enabled,owner_id').eq('id',studio.id).maybeSingle();
  if(enabled?.public_intake_enabled&&enabled.owner_id!==process.env.HOST_USER_ID)publicSlug=slug;
 }
 let forms=null;
 try{forms=await activeForms(studio.id);if((publicSlug||previewSlug)&&(!forms.brow.versionId||!forms.lash.versionId))forms=null}catch{}
 return <PortalHome key={slug+'/'+(kind||'')} branding={slug==='emilly-rodrigues'&&branding.image?{...branding,imageKind:'avatar'}:branding} forms={forms} publicSlug={publicSlug} previewSlug={previewSlug} initialProcedure={kind==='brow'||kind==='lash'?kind:null} catalogHref={'/ficha/'+slug+'/catalogo'}/>;
}
