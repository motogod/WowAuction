import {test} from 'node:test';
import assert from 'node:assert/strict';
import {discordConfig,discordReady,discordAuthorizeUrl,safeDiscordReturn,exchangeDiscordCode,discordRequest,discordNoticePayload,DiscordError,discordHash} from '../src/lib/discord';
import {createPreviewNotice,newAnonymousToken,anonymousTokenHash} from '../src/lib/anonymous-alerts';
import {enqueueDiscordNotices,flushDiscordOutbox} from '../src/lib/discord-delivery';
import {db} from '../src/lib/db';
const config={APP_URL:'http://localhost:3000',DISCORD_CLIENT_ID:'123456789012345678',DISCORD_CLIENT_SECRET:'test-secret',DISCORD_BOT_TOKEN:'test-bot-token',DISCORD_GUILD_ID:'234567890123456789'};
async function configured(fn:()=>Promise<void>|void){const previous=Object.fromEntries(Object.keys(config).map(k=>[k,process.env[k]]));Object.assign(process.env,config);try{await fn();}finally{for(const [k,v] of Object.entries(previous)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}}
test('Discord OAuth requests identity and consented server membership without exposing secrets',async()=>configured(()=>{
 const url=new URL(discordAuthorizeUrl('a'.repeat(64)));
 assert.equal(url.origin,'https://discord.com');assert.equal(url.searchParams.get('scope'),'identify guilds.join');assert.equal(url.searchParams.get('redirect_uri'),'http://localhost:3000/api/discord/callback');assert.equal(url.searchParams.get('state'),'a'.repeat(64));
 assert(!url.href.includes(config.DISCORD_CLIENT_SECRET));assert(!url.href.includes(config.DISCORD_BOT_TOKEN));
 assert.equal(safeDiscordReturn('//evil.example'),'/auctions');assert.equal(safeDiscordReturn('https://evil.example/auctions'),'/auctions');assert.equal(safeDiscordReturn('/api/notifications'),'/auctions');assert.equal(safeDiscordReturn('/auctions?market=us-house-111&q=test'),'/auctions?market=us-house-111&q=test');
 process.env.APP_URL='http://public.example';assert.throws(()=>discordConfig());assert.equal(discordReady(),false);
}));
test('OAuth exchange uses form encoding and a server-side secret; bot requests obey Discord retry hints',async()=>configured(async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async(url,init)=>{assert.equal(String(url),'https://discord.com/api/oauth2/token');assert.equal(new Headers(init?.headers).get('content-type'),'application/x-www-form-urlencoded');assert.match(new Headers(init?.headers).get('authorization')??'',/^Basic /);const params=new URLSearchParams(String(init?.body));assert.equal(params.get('code'),'example-code');assert.equal(params.get('redirect_uri'),discordConfig().redirectUri);return Response.json({access_token:'temporary-user-token',scope:'identify guilds.join'});};
  assert.equal(await exchangeDiscordCode('example-code'),'temporary-user-token');
  globalThis.fetch=async(_url,init)=>{assert.equal(new Headers(init?.headers).get('authorization'),'Bot test-bot-token');return Response.json({retry_after:12.5},{status:429});};
  await assert.rejects(discordRequest('/channels/123/messages','POST',{}),(error:unknown)=>error instanceof DiscordError&&error.status===429&&error.retryAfter===12.5);
  globalThis.fetch=async()=>Response.json({code:50007},{status:403});
  await assert.rejects(discordRequest('/users/@me/channels','POST',{}),(error:unknown)=>error instanceof DiscordError&&error.code===50007);
 }finally{globalThis.fetch=original;}
}));
test('Discord notification suppresses mentions, carries the exact market and uses a stable deduplication nonce',async()=>configured(()=>{
 const notice={...createPreviewNotice(),demo:false};notice.market={id:'us-house-114',label:'US PvE Horde',faction:'horde',serverType:'pve'};
 const id=discordHash(notice.id),payload=discordNoticePayload(notice,'en',id);
 assert.deepEqual(payload.allowed_mentions,{parse:[]});assert.equal(payload.enforce_nonce,true);assert.equal(payload.nonce,id.slice(0,24));
 const link=new URL(payload.embeds[0].url);assert.equal(link.origin,config.APP_URL);assert.equal(link.searchParams.get('market'),'us-house-114');assert.equal(link.searchParams.get('q'),'Arcanite Bar');
}));
test('Discord queue persists every new event independently of inbox retention, deduplicates, and cancels revoked reminders',{skip:process.env.TEST_POSTGRES_DISCORD!=='1'},async()=>configured(async()=>{
 const sql=db(),hash=anonymousTokenHash(newAnonymousToken()),other=anonymousTokenHash(newAnonymousToken()),original=globalThis.fetch;
 const notice={...createPreviewNotice(),demo:false},revision=newAnonymousToken(),userId='345678901234567890';
 try{
  const items=[{...notice.item,watchMarket:notice.market,priceAlert:notice.rule}];
  for(const key of [hash,other]){await sql`INSERT INTO anonymous_alert_users(token_hash,items) VALUES(${key},${sql.json(items)})`;await sql`INSERT INTO discord_bindings(token_hash,discord_user_id,display_name,channel_id,locale,revision) VALUES(${key},${userId},'test','456789012345678901','en',${revision})`;}
  const notices=Array.from({length:5},(_,i)=>({...notice,id:`${hash}-${i}`}));
  await sql.begin(async tx=>{await enqueueDiscordNotices(tx,hash,notices);await enqueueDiscordNotices(tx,hash,notices);await enqueueDiscordNotices(tx,other,notices);await enqueueDiscordNotices(tx,hash,[{...notice,id:'demo-only',demo:true}]);});
  const [count]=await sql`SELECT count(*)::int AS count FROM discord_deliveries WHERE token_hash IN (${hash},${other})`;assert.equal(count.count,5);
  let sent=0;globalThis.fetch=async()=>{sent++;return Response.json({id:'message-id'});};
  const concurrent=await Promise.all([flushDiscordOutbox(1,hash),flushDiscordOutbox(1,hash)]);assert.equal(concurrent.reduce((sum,n)=>sum+n,0),2);assert.equal(sent,2);
  // Cancel the rule before transport: pending messages must not go out.
  await sql`UPDATE anonymous_alert_users SET items='[]'::jsonb WHERE token_hash=${hash}`;
  assert.equal(await flushDiscordOutbox(10,hash),0);assert.equal(sent,2);
  const [pending]=await sql`SELECT count(*)::int AS count FROM discord_deliveries WHERE token_hash=${hash} AND delivered_at IS NULL AND NOT failed`;assert.equal(pending.count,0);
  await sql`DELETE FROM discord_bindings WHERE token_hash=${hash}`;
  const [left]=await sql`SELECT count(*)::int AS count FROM discord_deliveries WHERE token_hash=${hash}`;assert.equal(left.count,0);
 }finally{globalThis.fetch=original;await sql`DELETE FROM anonymous_alert_users WHERE token_hash IN (${hash},${other})`;await sql.end({timeout:2});}
}));
