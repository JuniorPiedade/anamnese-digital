import {createHmac} from 'node:crypto';
import {isIP} from 'node:net';
import {NextRequest,NextResponse} from 'next/server';
import {supabaseServer} from '../../lib/supabase-server';
import {hostDatabase} from '../../lib/host-access';
import {activeForms} from '../../lib/active-forms';
import {privacyVersion,privacyNotice,privacyConsent} from '../../lib/privacy';
export const runtime='nodejs';
const fail=(error:string,status=400)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
const str=(v:unknown,max:number)=>typeof v==='string'&&v.trim().length<=max?v.trim():null;
export async function POST(req:NextRequest){
 const preview=req.headers.get('x-intake-preview')==='1';
 if(!preview&&process.env.PUBLIC_INTAKE_READY!=='true')return fail('Recebimento ainda indisponível.',503);
 let previewOwner:string|undefined;
 if(preview){const auth=await supabaseServer();const {data:{user},error}=await auth.auth.getUser();if(error||!user)return fail('Entre na área profissional.',401);previewOwner=user.id;}

 if(req.headers.get('origin')!==req.nextUrl.origin||!req.headers.get('content-type')?.startsWith('application/json'))return fail('Origem inválida.',403);
 const secret=process.env.INTAKE_RATE_SECRET;
 const ip=req.headers.get('x-vercel-forwarded-for')?.trim();
 if(!secret||secret.length<32||!ip||!isIP(ip)||process.env.VERCEL!=='1')return fail('Recebimento temporariamente indisponível.',503);
 const bucket=createHmac('sha256',secret).update(ip).digest('hex');
 const rate=await hostDatabase().rpc('reserve_public_intake_attempt',{p_bucket:bucket});
 if(rate.error)return fail('Recebimento temporariamente indisponível.',503);
 if(rate.data!==true)return fail('Limite de tentativas atingido. Aguarde dez minutos.',429);
 const reader=req.body?.getReader();if(!reader)return fail('Dados inválidos.');
 const chunks:Uint8Array[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>450000){await reader.cancel();return fail('Ficha muito grande.',413)}chunks.push(value)}}catch{return fail('Envio incompleto.')}
 let b:Record<string,unknown>;try{b=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!b||typeof b!=='object'||Array.isArray(b))return fail('Dados inválidos.')}catch{return fail('Dados inválidos.')}
 const slug=str(b.slug,63),token=b.token,procedure=b.procedure;
 if(!slug||slug.length<3||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||typeof token!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)||(procedure!=='brow'&&procedure!=='lash'))return fail('Ficha inválida.');
 if(b.accepted!==true||b.privacyAccepted!==true||b.privacyVersion!==privacyVersion)return fail('Confirme o termo e o aviso de privacidade atualizado.',409);
 if(!b.answers||typeof b.answers!=='object'||Array.isArray(b.answers))return fail('Respostas inválidas.');
 const a=b.answers as Record<string,unknown>;
 const first=str(a.first,100),last=str(a.last,100),birth=str(a.birth,10),phone=str(a.phone,32)?.replace(/[\s()+.-]/g,'');
 if(!first||!last||!birth||!/^\d{4}-\d{2}-\d{2}$/.test(birth)||!phone||!/^\d{10,13}$/.test(phone))return fail('Confira os dados de identificação.');
 const dob=new Date(birth+'T00:00:00Z');if(!Number.isFinite(dob.getTime())||dob.toISOString().slice(0,10)!==birth)return fail('Data de nascimento inválida.');
 const today=new Date(Date.now()-3*3600000).toISOString().slice(0,10);let age=Number(today.slice(0,4))-Number(birth.slice(0,4));if(today.slice(5)<birth.slice(5))age--;if(age<18||age>120)return fail('Este formulário é destinado a pessoas adultas.');
 const db=hostDatabase();const {data:studio,error}=await db.from('establishments').select('id,owner_id,public_intake_enabled').eq('portal_slug',slug).maybeSingle();
 if(error||!studio||studio.owner_id===process.env.HOST_USER_ID||(preview?studio.owner_id!==previewOwner:!studio.public_intake_enabled))return fail('Recebimento indisponível.',503);
 let form;try{form=(await activeForms(studio.id))[procedure]}catch{return fail('Formulário indisponível.',503)}
 if(new Set(form.questions.map(q=>q.id)).size!==form.questions.length)return fail('Formulário indisponível.',503);
 if(!form.versionId||b.procedureId!==form.procedureId||b.versionId!==form.versionId||b.fingerprint!==form.fingerprint)return fail('A versão do formulário mudou. Reabra o link.',409);
 const answers:Record<string,string>=Object.create(null);
 for(const q of form.questions){const v=a[q.id];if(q.type==='text'){const value=str(v,2000);if(!value)return fail('Complete todos os campos obrigatórios.');answers[q.id]=value}else{if(v!=='Sim'&&v!=='Não')return fail('Responda todas as perguntas.');answers[q.id]=v}if(q.follow&&v==='Sim'){const value=str(a[q.id+'-follow'],2000);if(!value||(q.followYesNo&&value!=='Sim'&&value!=='Não'))return fail('Complete as perguntas adicionais.');answers[q.id+'-follow']=value}}
 const additional:Record<string,string>={};
 for(const [key,max] of Object.entries({email:254,instagram:100,address:500,document:40,healthDetail:2000})){
  if(a[key]==null||a[key]==='')continue;
  if(procedure!=='lash'&&['address','document','healthDetail'].includes(key))return fail('Campo não permitido.');
  const value=str(a[key],max);if(value===null)return fail('Confira os campos complementares.');
  if(key==='email'&&value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))return fail('E-mail inválido.');
  if(value)additional[key]=value;
 }
 const png=b.signature;if(typeof png!=='string'||png.length>400000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(png))return fail('Assinatura inválida.');
 const bytes=Buffer.from(png.split(',')[1],'base64');if(bytes.length<33||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||bytes.readUInt32BE(16)!==700||bytes.readUInt32BE(20)!==220)return fail('Imagem inválida.');
 if(preview){
 if(first!=='Teste'||last!=='Ficticio'||birth!=='1990-01-01'||phone!=='00000000000'||Object.keys(additional).length)return fail('Use apenas os dados fictícios indicados.');
 const fictitious:Record<string,string>=Object.create(null);
 for(const q of form.questions){fictitious[q.id]=q.type==='text'?'Teste':answers[q.id];if(q.follow&&answers[q.id]==='Sim')fictitious[q.id+'-follow']=q.followYesNo?answers[q.id+'-follow']:'Teste';}
 const saved=await db.rpc('save_test_anamnesis',{p_owner:previewOwner,p_slug:procedure==='brow'?'brow-lamination':'lash-design',p_token:token,p_identity:{first:'Teste',last:'Ficticio',birth:'1990-01-01',phone:'00000000000'},p_answers:fictitious,p_questions:form.questions,p_terms:{text:form.term},p_consents:{accepted:true,test:true,privacy:{accepted:true,version:privacyVersion,notice:privacyNotice,statement:privacyConsent,simulation:true,recorded_at:new Date().toISOString()},expected_form_version:form.versionId,photo:false,publicity:false},p_png:png});
 if(saved.error||!saved.data)return fail('Não foi possível salvar o teste.',503);
 return NextResponse.json({received:true,id:saved.data,procedure:procedure==='brow'?'Brow Lamination':'Lash Design',version:form.version},{headers:{'Cache-Control':'no-store'}});
 }
 const saved=await db.rpc('save_public_anamnesis',{p_establishment:studio.id,p_slug:procedure==='brow'?'brow-lamination':'lash-design',p_token:token,p_identity:{first,last,birth,phone,...additional},p_answers:answers,p_questions:form.questions,p_terms:{text:form.term},p_consents:{accepted:true,test:false,privacy:{accepted:true,version:privacyVersion,notice:privacyNotice,statement:privacyConsent,simulation:false,recorded_at:new Date().toISOString()},expected_form_version:form.versionId,photo:procedure==='lash'&&b.photo===true,publicity:procedure==='lash'&&b.photo===true&&b.publicity===true},p_png:png});
 if(saved.error||!saved.data){if(saved.error?.message.includes('Public rate limit exceeded'))return fail('Limite de envios atingido. Tente mais tarde.',429);return fail('Não foi possível confirmar o envio. Tente novamente.',503)}
 return NextResponse.json({received:true},{headers:{'Cache-Control':'no-store'}});
}
