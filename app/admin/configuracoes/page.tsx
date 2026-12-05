import {portalPath} from '../../lib/portal-path';
import {createClient} from '@supabase/supabase-js';
import PortalManagement from './portal-management';
import Workspace from '../workspace';
import {adminContext} from '../context';
import ProfileForm from './profile-form';
export const dynamic='force-dynamic';
export default async function Settings(){
 const {supabase,studio,theme}=await adminContext();
 const {data:profile,error}=await supabase.from('establishments').select('name,professional_name,description,instagram,whatsapp,email,logo_url,avatar_url').eq('id',studio.id).maybeSingle();
 const {data:procedures}=await supabase.from('procedures').select('name,active').eq('establishment_id',studio.id).order('name');
 let logo:string|null=null,avatar:string|null=null;
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(profile&&url&&key){const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const signed=async(path:unknown)=>{if(typeof path!=='string'||!path.startsWith(studio.id+'/'))return null;const {data}=await db.storage.from('studio-assets').createSignedUrl(path,300);return data?.signedUrl||null};[logo,avatar]=await Promise.all([signed(profile.logo_url),signed(profile.avatar_url)])}
 return <Workspace studio={studio} theme={theme} active="Configurações"><div className="dash-heading"><div><div className="overline">SEU STUDIO, SUA IDENTIDADE</div><h1>Configurações.</h1><p className="intro">Cuide dos detalhes que representam seu negócio.</p></div></div>{error||!profile?<p role="alert">Não foi possível carregar o perfil.</p>:<ProfileForm profile={profile} logo={logo} avatar={avatar}/>}<PortalManagement procedures={procedures||[]} portal={portalPath(studio.portal_slug)}/></Workspace>
}
