'use server';
import {headers} from 'next/headers';
import {createHmac,randomUUID} from 'node:crypto';
import {isIP} from 'node:net';
import {requireHost,hostDatabase} from '../../lib/host-access';
export type Diagnostic={secret:boolean;proxy:boolean;database:boolean;limit:boolean;cleanup:boolean;blocked:boolean;ran:boolean};
export async function runDiagnostic(_prev:Diagnostic,_form:FormData):Promise<Diagnostic>{
 await requireHost();
 const secret=process.env.INTAKE_RATE_SECRET;
 const ip=(await headers()).get('x-vercel-forwarded-for')?.trim();
 const result:Diagnostic={secret:!!secret&&secret.length>=32,proxy:process.env.VERCEL==='1'&&!!ip&&!!isIP(ip),database:false,limit:false,cleanup:false,blocked:process.env.PUBLIC_INTAKE_READY!=='true',ran:true};
 if(!result.secret||!result.proxy||!result.blocked||!secret||!ip)return result;
 const db=hostDatabase();
 const bucket=createHmac('sha256',secret).update('diagnostic:'+randomUUID()+':'+ip).digest('hex');
 try{
  const outcomes:boolean[]=[];
  for(let i=0;i<11;i++){const {data,error}=await db.rpc('reserve_public_intake_attempt',{p_bucket:bucket});if(error)break;outcomes.push(data===true)}
  result.database=outcomes.length===11;
  result.limit=result.database&&outcomes.slice(0,10).every(Boolean)&&outcomes[10]===false;
 }finally{
  const {error}=await db.from('public_intake_attempts').delete().eq('bucket',bucket);
  result.cleanup=!error;
 }
 return result;
}
