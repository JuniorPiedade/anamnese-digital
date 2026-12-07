import {NextRequest,NextResponse} from 'next/server';
import {supabaseServer} from '../../lib/supabase-server';
import {hostDatabase} from '../../lib/host-access';
export const runtime='nodejs';
export async function POST(req:NextRequest){
 if(req.headers.get('origin')!==req.nextUrl.origin)return new NextResponse(null,{status:403});
 const auth=await supabaseServer();const {data:{user},error}=await auth.auth.getUser();
 if(error||!user)return new NextResponse(null,{status:401});
 const {data:studio,error:lookup}=await auth.from('establishments').select('id').eq('owner_id',user.id).maybeSingle();
 if(lookup||!studio)return new NextResponse(null,{status:403});
 const minute=new Date(Math.floor(Date.now()/60000)*60000).toISOString();
 const {error:write}=await hostDatabase().from('professional_activity_minutes').upsert({establishment_id:studio.id,user_id:user.id,minute_at:minute},{onConflict:'establishment_id,user_id,minute_at',ignoreDuplicates:true});
 return new NextResponse(null,{status:write?503:204});
}
