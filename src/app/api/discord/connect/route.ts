import {cookies} from 'next/headers';
import {db} from '@/lib/db';
import {ANONYMOUS_COOKIE,newAnonymousToken,validAnonymousToken,anonymousTokenHash} from '@/lib/anonymous-alerts';
import {discordReady,discordConfig,discordAuthorizeUrl,discordHash,DISCORD_FLOW_COOKIE,safeDiscordReturn} from '@/lib/discord';
import {parseLocale} from '@/lib/locales';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 if(!discordReady())return Response.json({error:'not_configured'},{status:503});
 const config=discordConfig();
 if(request.headers.get('origin')!==config.origin||request.headers.get('sec-fetch-site')==='cross-site')return Response.json({error:'Forbidden'},{status:403});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return Response.json({error:'JSON required'},{status:415});
 let body:any;try{const raw=await request.text();if(raw.length>4096)throw Error();body=JSON.parse(raw);}catch{return Response.json({error:'Invalid JSON'},{status:400});}
 try{
  const jar=await cookies(),previous=jar.get(ANONYMOUS_COOKIE)?.value,token=validAnonymousToken(previous)?previous:newAnonymousToken(),hash=anonymousTokenHash(token),state=newAnonymousToken();
  const sql=db();
  await sql.begin(async tx=>{
   await tx`INSERT INTO anonymous_alert_users(token_hash) VALUES(${hash}) ON CONFLICT DO NOTHING`;
   await tx`DELETE FROM discord_oauth_states WHERE token_hash=${hash} OR expires_at<now()`;
   await tx`INSERT INTO discord_oauth_states(state_hash,token_hash,locale,return_path,expires_at) VALUES(${discordHash(state)},${hash},${parseLocale(body.locale)},${safeDiscordReturn(body.returnPath)},now()+interval '10 minutes')`;
  });
  const cookie={httpOnly:true,sameSite:'lax' as const,secure:config.origin.startsWith('https:'),path:'/'};
  // Lax is required for Discord's top-level GET callback. Mutations also validate Origin.
  jar.set(ANONYMOUS_COOKIE,token,{...cookie,maxAge:365*24*60*60});
  jar.set(DISCORD_FLOW_COOKIE,state,{...cookie,maxAge:600});
  return Response.json({url:discordAuthorizeUrl(state)},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'unavailable'},{status:503});}
}
