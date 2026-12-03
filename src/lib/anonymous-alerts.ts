import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {db} from './db';
import {enqueueDiscordNotices} from './discord-delivery';
import {loadAlertPrices} from './alert-prices';
import {evaluateAlerts,parseAlertRuntime,parseAlertTargets,ALERT_NOTICE_LIMIT,type AlertNotice} from './in-app-alerts';
import {parseWatchlist} from './watchlist';
import {classifyMarket} from './markets';
import type {Listing} from './model';
export const ANONYMOUS_COOKIE='wow-auction-anonymous';
export const newAnonymousToken=()=>randomBytes(32).toString('hex');
export const validAnonymousToken=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
export const anonymousTokenHash=(token:string)=>createHash('sha256').update(token).digest('hex');
export type AlertAction={action:'sync';items:Listing[]}|{action:'read';id?:string}|{action:'clear'}|{action:'check'}|{action:'preview'}|{action:'delete';id:string};
export function parseServerAlertItems(value:unknown):Listing[]|null{
 if(!Array.isArray(value)||value.length>200)return null;
 const parsed=parseWatchlist(JSON.stringify({version:2,items:value}));
 if(parsed.length!==value.length||parsed.some(item=>!item.watchMarket||!item.priceAlert))return null;
 if(parsed.length&&!parseAlertTargets({targets:parsed.map(item=>({marketId:item.watchMarket!.id,itemId:item.itemId}))}))return null;
 return parsed.map(item=>({...item,watchMarket:classifyMarket(item.watchMarket!)}));
}
export function createPreviewNotice():AlertNotice{
 const now=new Date().toISOString();
 return {id:`preview-${randomUUID()}`,demo:true,item:{id:'preview',itemId:12360,name:'奧金錠',english:'Arcanite Bar',category:'金屬與石頭',quality:'UNCOMMON',quantity:0,unitPrice:null,bid:null,localized:{'zh-TW':{name:'奧金錠'},en:{name:'Arcanite Bar'},ko:{name:'아케이나이트 주괴'}}},market:{id:'tw-house-110',label:'台服・PvP・聯盟',serverType:'pvp',faction:'alliance'},price:450000,rule:{condition:'below',price:500000,updatedAt:now,createdAt:now},createdAt:now,sourceUpdatedAt:now,read:false};
}
export async function updateAnonymousAlerts(hash:string,action:AlertAction){
 const sql=db();
 return sql.begin(async tx=>{
  await tx`INSERT INTO anonymous_alert_users(token_hash) VALUES(${hash}) ON CONFLICT DO NOTHING`;
  const [row]=await tx`SELECT * FROM anonymous_alert_users WHERE token_hash=${hash} FOR UPDATE`;
  const items=action.action==='sync'?action.items:row.items as Listing[];
  let runtime=parseAlertRuntime(JSON.stringify(row.runtime));
  let checkedAt=row.checked_at?.toISOString()??null,stale=false;
  if(action.action==='read')runtime={...runtime,notices:runtime.notices.map(n=>!action.id||n.id===action.id?{...n,read:true}:n)};
  else if(action.action==='delete')runtime={...runtime,notices:runtime.notices.filter(n=>n.id!==action.id)};
  else if(action.action==='clear')runtime={...runtime,notices:[]};
  else if(action.action==='preview')runtime={...runtime,notices:[createPreviewNotice(),...runtime.notices].slice(0,ALERT_NOTICE_LIMIT)};
  else {
   const quotes=await loadAlertPrices(items.map(item=>({marketId:item.watchMarket!.id,itemId:item.itemId})),tx);
   const now=Date.now(),evaluation=evaluateAlerts(items,quotes,runtime,now);runtime=evaluation.runtime;
   await enqueueDiscordNotices(tx,hash,evaluation.added);
   stale=quotes.some(q=>!q.sourceUpdatedAt||now-Date.parse(q.sourceUpdatedAt)>2*60*60*1000);
   checkedAt=new Date(now).toISOString();
  }
  await tx`UPDATE anonymous_alert_users SET items=${tx.json(items)},runtime=${tx.json(runtime)},checked_at=${checkedAt},updated_at=now() WHERE token_hash=${hash}`;
  return {runtime,checkedAt,stale};
 });
}
/** Called after a successful snapshot publish, including when every browser is closed. */
export async function evaluateAllAnonymousAlerts(){
 const sql=db();let count=0,cursor='';
 while(true){
  const rows=await sql`SELECT token_hash FROM anonymous_alert_users WHERE token_hash>${cursor} AND jsonb_array_length(items)>0 ORDER BY token_hash LIMIT 100`;
  if(!rows.length)break;
  for(const row of rows){await updateAnonymousAlerts(row.token_hash,{action:'check'});count++;}
  cursor=rows.at(-1)!.token_hash;
 }
 return count;
}
