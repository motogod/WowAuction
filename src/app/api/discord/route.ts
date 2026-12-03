import {cookies} from 'next/headers';
import {db} from '@/lib/db';
import {ANONYMOUS_COOKIE,validAnonymousToken,anonymousTokenHash} from '@/lib/anonymous-alerts';
import {discordReady,discordConfig} from '@/lib/discord';
export const dynamic='force-dynamic';
export async function GET(){
 const configured=discordReady(),jar=await cookies(),token=jar.get(ANONYMOUS_COOKIE)?.value;
 if(!validAnonymousToken(token))return Response.json({configured,binding:null},{headers:{'Cache-Control':'no-store'}});
 try{
  const [row]=await db()`SELECT display_name,enabled,last_error FROM discord_bindings WHERE token_hash=${anonymousTokenHash(token)}`;
  return Response.json({configured,binding:row?{name:row.display_name,enabled:row.enabled,error:row.last_error}:null},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
export async function DELETE(request:Request){
 let expected:string;try{expected=discordConfig().origin;}catch{expected=new URL(request.url).origin;}
 if(request.headers.get('origin')!==expected||request.headers.get('sec-fetch-site')==='cross-site')return Response.json({error:'Forbidden'},{status:403});
 const jar=await cookies(),token=jar.get(ANONYMOUS_COOKIE)?.value;
 if(validAnonymousToken(token)){
  try{const sql=db(),hash=anonymousTokenHash(token);await sql.begin(async tx=>{await tx`DELETE FROM discord_oauth_states WHERE token_hash=${hash}`;await tx`DELETE FROM discord_bindings WHERE token_hash=${hash}`;});}catch{return Response.json({error:'unavailable'},{status:503});}
 }
 return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}});
}
