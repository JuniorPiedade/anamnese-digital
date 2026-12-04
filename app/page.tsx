import PortalHome from './portal-home';
import {studioBranding} from './lib/studio-branding';
export const dynamic='force-dynamic';
export default async function Home(){return <PortalHome branding={await studioBranding()}/>}
