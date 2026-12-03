import {db} from './db';
import {discordReady,discordHash,discordNoticePayload,discordRequest,DiscordError} from './discord';
import {ruleSignature,type AlertNotice} from './in-app-alerts';
import {parseWatchlist,watchKey} from './watchlist';
import {parseLocale} from './locales';
/** Enqueue in the same transaction as the alert latch: no dependence on the 3-item inbox. */
export async function enqueueDiscordNotices(tx:any,hash:string,notices:AlertNotice[]){
 if(!discordReady()||!notices.some(n=>!n.demo))return;
 const [binding]=await tx`SELECT discord_user_id,revision FROM discord_bindings WHERE token_hash=${hash} AND enabled`;
 if(!binding)return;
 for(const notice of notices.filter(n=>!n.demo)){
  const id=discordHash(`${binding.discord_user_id}:${notice.id}`);
  await tx`INSERT INTO discord_deliveries(id,token_hash,binding_revision,notice) VALUES(${id},${hash},${binding.revision},${tx.json(notice)}) ON CONFLICT DO NOTHING`;
 }
}
/** Durable leases permit web requests and the sync job to drain the same queue safely. */
export async function flushDiscordOutbox(limit=10,onlyHash?:string){
 if(!discordReady())return 0;
 const sql=db();let sent=0;
 for(let i=0;i<limit;i++){
  const [cooldown]=await sql`SELECT 1 FROM discord_transport_state WHERE singleton AND blocked_until>now()`;if(cooldown)break;
  const row=await sql.begin(async tx=>{
   const [entry]=await tx`SELECT d.*,b.channel_id,b.locale,b.revision,b.enabled FROM discord_deliveries d JOIN discord_bindings b USING(token_hash) WHERE (${onlyHash??null}::text IS NULL OR d.token_hash=${onlyHash??null}) AND d.delivered_at IS NULL AND NOT d.failed AND d.available_at<=now() AND (d.leased_until IS NULL OR d.leased_until<now()) ORDER BY d.available_at FOR UPDATE OF d SKIP LOCKED LIMIT 1`;
   if(!entry)return null;
   if(!entry.enabled||entry.revision!==entry.binding_revision){await tx`UPDATE discord_deliveries SET failed=true,last_error='binding_changed' WHERE id=${entry.id}`;return {skip:true};}
   await tx`UPDATE discord_deliveries SET leased_until=now()+interval '2 minutes',attempts=attempts+1 WHERE id=${entry.id}`;
   return entry;
  });
  if(!row)break;
  if(row.skip)continue;
  try{
   // Recheck consent immediately before transport, including after a queued disconnect.
   const [active]=await sql`SELECT u.items FROM discord_bindings b JOIN anonymous_alert_users u USING(token_hash) WHERE b.token_hash=${row.token_hash} AND b.enabled AND b.revision=${row.binding_revision}`;
   const notice=row.notice as AlertNotice;
   const currentRule=active&&parseWatchlist(JSON.stringify({version:2,items:active.items})).find(item=>watchKey(item)===`${notice.market.id}:${notice.item.itemId}`)?.priceAlert;
   if(!currentRule||ruleSignature(currentRule)!==ruleSignature(notice.rule)){await sql`UPDATE discord_deliveries SET failed=true,leased_until=NULL,last_error='reminder_changed' WHERE id=${row.id}`;continue;}
   await discordRequest(`/channels/${row.channel_id}/messages`,'POST',discordNoticePayload(row.notice as AlertNotice,parseLocale(row.locale),row.id));
   await sql`UPDATE discord_deliveries SET delivered_at=now(),leased_until=NULL,last_error=NULL WHERE id=${row.id}`;
   await sql`UPDATE discord_bindings SET last_error=NULL WHERE token_hash=${row.token_hash} AND revision=${row.binding_revision}`;
   sent++;
  }catch(error){
   const permanent=error instanceof DiscordError&&[400,401,403,404].includes(error.status);
   const label=error instanceof DiscordError?(error.code===50007?'dm_blocked':`discord_${error.status}`):'network_error';
   const delay=error instanceof DiscordError&&error.status===429?error.retryAfter:Math.min(3600,30*2**Math.min(row.attempts,7));
   await sql`UPDATE discord_deliveries SET leased_until=NULL,available_at=${new Date(Date.now()+delay*1000)},failed=${permanent||row.attempts>=7},last_error=${label} WHERE id=${row.id}`;
   await sql`UPDATE discord_bindings SET last_error=${label},enabled=CASE WHEN ${permanent} THEN false ELSE enabled END WHERE token_hash=${row.token_hash} AND revision=${row.binding_revision}`;
   if(error instanceof DiscordError&&error.status===429)await sql`UPDATE discord_transport_state SET blocked_until=greatest(blocked_until,${new Date(Date.now()+delay*1000)}) WHERE singleton`;
   if(error instanceof DiscordError&&[429,401].includes(error.status))break;
  }
 }
 // Sent/failed payloads are bounded by retention, independently from the user's inbox.
 await sql`DELETE FROM discord_deliveries WHERE (${onlyHash??null}::text IS NULL OR token_hash=${onlyHash??null}) AND created_at<now()-interval '7 days' AND (delivered_at IS NOT NULL OR failed)`;
 return sent;
}
