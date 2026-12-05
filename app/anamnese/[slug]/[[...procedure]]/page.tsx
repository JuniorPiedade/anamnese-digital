import {notFound} from 'next/navigation';
import {createClient} from '@supabase/supabase-js';
import PortalHome from '../../../portal-home';
import StudioCatalog from '../../../catalogo/studio-catalog';
import {studioBranding} from '../../../lib/studio-branding';
import {activeForms} from '../../../lib/active-forms';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{slug:string;procedure?:string[]}>}){
 const {slug,procedure}=await params;
 if(slug.length>63||slug.length<3||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))notFound();
 const kind=procedure?.[0];
 if((procedure?.length||0)>1||(kind&&kind!=='brow'&&kind!=='lash'&&kind!=='catalogo'))notFound();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)throw new Error('Servidor não configurado');
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:studio,error}=await db.from('establishments').select('id').eq('portal_slug',slug).maybeSingle();
 if(error)throw new Error('Portal temporariamente indisponível');
 if(!studio)notFound();
 if(kind==='catalogo')return <StudioCatalog studioId={studio.id} backHref={'/anamnese/'+slug}/>;
 const branding=await studioBranding(studio.id);
 if(!branding)notFound();
 let forms=null;
 try{forms=await activeForms(studio.id)}catch{}
 return <PortalHome key={slug+'/'+(kind||'')} branding={branding} forms={forms} initialProcedure={kind==='brow'||kind==='lash'?kind:null} catalogHref={'/anamnese/'+slug+'/catalogo'}/>;
}
