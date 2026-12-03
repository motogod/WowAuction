import {cookies} from 'next/headers';
import {db} from '@/lib/db';
import {randomUUID} from 'node:crypto';
import {ANONYMOUS_COOKIE,validAnonymousToken,anonymousTokenHash} from '@/lib/anonymous-alerts';
import {DISCORD_FLOW_COOKIE,discordHash,discordConfig,discordRequest,exchangeDiscordCode,revokeDiscordToken,safeDiscordReturn,DiscordError} from '@/lib/discord';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 let origin:string;try{origin=discordConfig().origin;}catch{return new Response('Discord is not configured',{status:503});}
 const finish=(path:string,status:string)=>{const url=new URL(safeDiscordReturn(path),origin);url.searchParams.set('discord',status);return new Response(null,{status:303,headers:{Location:url.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});};
 const jar=await cookies(),p=new URL(request.url).searchParams,state=p.get('state'),flow=jar.get(DISCORD_FLOW_COOKIE)?.value,token=jar.get(ANONYMOUS_COOKIE)?.value;
 if(!state||!validAnonymousToken(state)||state!==flow||!validAnonymousToken(token))return finish('/auctions','invalid_state');
 jar.delete(DISCORD_FLOW_COOKIE);
 let returnPath='/auctions',accessToken:string|undefined;
 try{
  const sql=db(),hash=anonymousTokenHash(token);
  const [entry]=await sql`DELETE FROM discord_oauth_states WHERE state_hash=${discordHash(state)} AND token_hash=${hash} AND expires_at>now() RETURNING locale,return_path`;
  if(!entry)return finish(returnPath,'invalid_state');
  returnPath=entry.return_path;
  if(p.get('error'))return finish(returnPath,'cancelled');
  const code=p.get('code');if(!code||code.length>2048)return finish(returnPath,'failed');
  accessToken=await exchangeDiscordCode(code);
  const user=await discordRequest('/users/@me','GET',undefined,accessToken);
  if(!/^\d{17,22}$/.test(user?.id)||typeof user.username!=='string'||user.bot)throw Error('Invalid identity');
  const config=discordConfig();
  await discordRequest(`/guilds/${config.guildId}/members/${user.id}`,'PUT',{access_token:accessToken});
  const channel=await discordRequest('/users/@me/channels','POST',{recipient_id:user.id});
  if(!/^\d{17,22}$/.test(channel?.id))throw Error('Invalid DM channel');
  const texts=entry.locale==='en'?['Discord reminders connected','Price alerts set in this browser will be sent here. Disconnect in the website notification menu to stop.']:entry.locale==='ko'?['Discord 알림 연결 완료','이 브라우저에서 설정한 가격 알림을 여기로 보냅니다. 웹사이트 알림 메뉴에서 연결을 해제할 수 있습니다.']:['Discord 提醒已綁定','此瀏覽器設定的到價提醒將傳送至這裡。可在網站通知選單解除綁定，停止接收。'];
  // Confirm that DMs are actually permitted before marking the connection ready.
  await discordRequest(`/channels/${channel.id}/messages`,'POST',{content:texts.join('\n'),allowed_mentions:{parse:[]}});
  await sql.begin(async tx=>{
   await tx`DELETE FROM discord_deliveries WHERE token_hash=${hash} AND delivered_at IS NULL`;
   await tx`INSERT INTO discord_bindings(token_hash,discord_user_id,display_name,channel_id,locale,revision) VALUES(${hash},${user.id},${String(user.global_name||user.username).slice(0,100)},${channel.id},${entry.locale},${randomUUID()}) ON CONFLICT(token_hash) DO UPDATE SET discord_user_id=excluded.discord_user_id,display_name=excluded.display_name,channel_id=excluded.channel_id,locale=excluded.locale,revision=excluded.revision,enabled=true,last_error=NULL,updated_at=now()`;
  });
  return finish(returnPath,'connected');
 }catch(error){return finish(returnPath,error instanceof DiscordError&&error.code===50007?'dm_blocked':'failed');}
 finally{if(accessToken)await revokeDiscordToken(accessToken).catch(()=>{});}
}
