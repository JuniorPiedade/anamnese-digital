import 'server-only';
import {createClient} from '@supabase/supabase-js';
export type Branding={name:string;professionalName:string|null;instagram:string|null;image:string|null;imageKind:'logo'|'avatar'|null};
export async function studioBranding(studioId?:string):Promise<Branding|null>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)return null;
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 // Explicit tenant scope; legacy entry only works with exactly one studio.
 const query=db.from('establishments').select('id,name,professional_name,instagram,logo_url,avatar_url');
 const {data,error}=await (studioId?query.eq('id',studioId):query).limit(2);
 if(error||data?.length!==1)return null;
 const s=data[0];let image:string|null=null;let imageKind:Branding['imageKind']=null;
 for(const kind of ['logo','avatar'] as const){
 const path=kind==='logo'?s.logo_url:s.avatar_url;
 if(typeof path!=='string'||!path.startsWith(s.id+'/'))continue;
 const {data:signed}=await db.storage.from('studio-assets').createSignedUrl(path,300);
 if(signed?.signedUrl){image=signed.signedUrl;imageKind=kind;break}
 }
 return {name:s.name,professionalName:s.professional_name||null,instagram:typeof s.instagram==='string'&&/^[a-zA-Z0-9._]{1,30}$/.test(s.instagram)?s.instagram:null,image,imageKind};
}
