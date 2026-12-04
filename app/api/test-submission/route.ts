import {NextRequest,NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
import {supabaseServer} from '../../lib/supabase-server';
import {activeForms,type ActiveForm} from '../../lib/active-forms';
export const runtime='nodejs';
const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
export async function POST(req:NextRequest){
 if(req.headers.get('origin')!==req.nextUrl.origin)return fail('Origem inválida.',403);
 const auth=await supabaseServer();
 const {data:{user}}=await auth.auth.getUser();
 if(!user)return fail('Entre na área profissional antes de testar o envio.',401);
 const {data:studio,error:accessError}=await auth.from('establishments').select('id').eq('owner_id',user.id).limit(1).maybeSingle();
 if(accessError||!studio)return fail('Acesso não autorizado.',403);
 const raw=await req.text();
 if(raw.length>450000)return fail('Ficha muito grande.',413);
 let b:Record<string,unknown>;
 try{b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))return fail('Dados inválidos.')}catch{return fail('Dados inválidos.')}
 if(b.procedure!=='brow'&&b.procedure!=='lash')return fail('Procedimento inválido.');
 const procedure=b.procedure;
 if(typeof b.token!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(b.token))return fail('Identificador inválido.');
 const input=b.answers;
 if(!input||typeof input!=='object'||Array.isArray(input))return fail('Respostas inválidas.');
 const a=input as Record<string,unknown>;
 // Identity is always replaced by the fixed fictional record below.
 if(b.accepted!==true)return fail('Confirme o termo.');
 let form:ActiveForm;
 try{form=(await activeForms(studio.id))[procedure]}catch{return fail('Formulário indisponível.',503)}
 if(b.fingerprint!==form.fingerprint)return fail('Uma nova versão do formulário está disponível. Recarregue a página e preencha a ficha novamente.',409);
 const questions=form.questions;
 const answers:Record<string,string>={};
 for(const q of questions){
 const v=a[q.id];
 if(q.type==='text'){
 if(typeof v!=='string'||!v.trim())return fail('Preencha todos os campos de texto livre.');
 }else if(v!=='Sim'&&v!=='Não')return fail('Responda todas as perguntas.');
 answers[q.id]=q.type==='text'?'Teste':v as string;
 if(q.follow&&v==='Sim'){
 const f=a[q.id+'-follow'];
 if(q.followYesNo?(f!=='Sim'&&f!=='Não'):(typeof f!=='string'||!f.trim()))return fail('Complete as perguntas adicionais com respostas fictícias.');
 answers[q.id+'-follow']=q.followYesNo?f as string:'Teste';
 }
 }
 const png=b.signature;
 if(typeof png!=='string'||png.length>400000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(png))return fail('Assinatura de teste inválida.');
 const bytes=Buffer.from(png.split(',')[1],'base64');
 if(bytes.length<33||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.readUInt32BE(16)!==700||bytes.readUInt32BE(20)!==220)return fail('Imagem inválida.');
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 if(!url||!key)return fail('Servidor não configurado.',503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await db.rpc('save_test_anamnesis',{p_owner:user.id,p_slug:procedure==='brow'?'brow-lamination':'lash-design',p_token:b.token,p_identity:{first:'Teste',last:'Ficticio',birth:'1990-01-01',phone:'00000000000'},p_answers:answers,p_questions:questions,p_terms:{text:form.term},p_consents:{accepted:true,test:true,photo:procedure==='lash'&&b.photo===true,publicity:procedure==='lash'&&b.photo===true&&b.publicity===true},p_png:png});
 if(error||!data)return fail('Não foi possível salvar. Confira se a migração SQL foi executada.',503);
 return NextResponse.json({id:data},{headers:{'Cache-Control':'no-store'}});
}
