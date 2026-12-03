import {createHash} from 'node:crypto';
import type {AlertNotice} from './in-app-alerts';
import type {Locale} from './locales';
import {systemNotificationPayload} from './system-notifications';
export const DISCORD_FLOW_COOKIE='wow-discord-oauth';
export const discordHash=(value:string)=>createHash('sha256').update(value).digest('hex');
export function discordConfig(){
 const {DISCORD_CLIENT_ID:clientId,DISCORD_CLIENT_SECRET:clientSecret,DISCORD_BOT_TOKEN:botToken,DISCORD_GUILD_ID:guildId,APP_URL}=process.env;
 if(!clientId||!clientSecret||!botToken||!guildId||!APP_URL)throw Error('Discord is not configured');
 if(!/^\d{17,22}$/.test(clientId)||!/^\d{17,22}$/.test(guildId))throw Error('Invalid Discord configuration');
 const origin=new URL(APP_URL).origin;
 if(!origin.startsWith('https://')&&!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))throw Error('HTTPS is required');
 return {clientId,clientSecret,botToken,guildId,origin,redirectUri:`${origin}/api/discord/callback`};
}
export function discordReady(){try{discordConfig();return true;}catch{return false;}}
export function safeDiscordReturn(value:unknown){
 if(typeof value!=='string'||value.length>2000)return '/auctions';
 try{const url=new URL(value,'https://local.invalid');return url.origin==='https://local.invalid'&&['/','/auctions'].includes(url.pathname)?url.pathname+url.search:'/auctions';}catch{return '/auctions';}
}
export function discordAuthorizeUrl(state:string){
 const config=discordConfig();
 return `https://discord.com/oauth2/authorize?${new URLSearchParams({client_id:config.clientId,redirect_uri:config.redirectUri,response_type:'code',scope:'identify guilds.join',state,prompt:'consent'})}`;
}
export class DiscordError extends Error{
 constructor(public status:number,public code:number,public retryAfter=60){super('Discord request failed');}
}
export async function discordRequest(path:string,method:string,body?:unknown,bearer?:string){
 const auth=bearer?`Bearer ${bearer}`:`Bot ${discordConfig().botToken}`;
 const response=await fetch(`https://discord.com/api/v10${path}`,{method,headers:{Authorization:auth,'Content-Type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(8000),cache:'no-store'});
 const data=response.status===204?null:await response.json().catch(()=>null);
 if(!response.ok)throw new DiscordError(response.status,Number(data?.code)||0,Math.max(1,Number(data?.retry_after)||60));
 return data;
}
export async function exchangeDiscordCode(code:string){
 const c=discordConfig();
 const response=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:`Basic ${Buffer.from(`${c.clientId}:${c.clientSecret}`).toString('base64')}`},body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:c.redirectUri}),signal:AbortSignal.timeout(8000),cache:'no-store'});
 const data=await response.json().catch(()=>null);
 if(!response.ok||typeof data?.access_token!=='string'||!['identify','guilds.join'].every(scope=>String(data.scope).split(' ').includes(scope)))throw Error('Discord authorization failed');
 return data.access_token as string;
}
export async function revokeDiscordToken(token:string){
 const c=discordConfig();
 await fetch('https://discord.com/api/oauth2/token/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:`Basic ${Buffer.from(`${c.clientId}:${c.clientSecret}`).toString('base64')}`},body:new URLSearchParams({token,token_type_hint:'access_token'}),signal:AbortSignal.timeout(8000),cache:'no-store'});
}
export function discordNoticePayload(notice:AlertNotice,locale:Locale,id:string){
 const c=discordConfig(),payload=systemNotificationPayload(notice,locale);
 return {allowed_mentions:{parse:[]},nonce:id.slice(0,24),enforce_nonce:true,embeds:[{title:payload.title.slice(0,256),description:payload.body.slice(0,4000),url:new URL(payload.url,c.origin).href,color:0x2a9d8f,timestamp:notice.createdAt}]};
}
