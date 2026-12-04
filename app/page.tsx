import PortalHome from './portal-home';
import {studioBranding} from './lib/studio-branding';
import {activeForms} from './lib/active-forms';
export const dynamic='force-dynamic';
export default async function Home(){
 const branding=await studioBranding();
 try{return <PortalHome branding={branding} forms={await activeForms()}/>}
 catch{return <PortalHome branding={branding} forms={null}/>}
}
