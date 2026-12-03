import {db} from './db';
import type postgres from 'postgres';
import {fileStorage,loadSnapshots} from './storage';
import type {AlertTarget,AlertQuote} from './in-app-alerts';
/** Small, targeted reads from stored snapshots. This endpoint never calls Blizzard. */
export async function loadAlertPrices(targets:AlertTarget[],connection?:postgres.Sql|postgres.TransactionSql):Promise<AlertQuote[]>{
 const groups=new Map<string,number[]>();for(const target of targets)(groups.get(target.marketId)??(groups.set(target.marketId,[]),groups.get(target.marketId)!)).push(target.itemId);
 const result:AlertQuote[]=[];
 for(const [marketId,ids] of groups){
  let sourceUpdatedAt:string|null=null,capturedAt:string|null=null;const prices=new Map<number,{price:number;quantity:number}>();
  if(fileStorage()){
   const snapshot=(await loadSnapshots(marketId))[0];sourceUpdatedAt=snapshot?.sourceUpdatedAt??null;capturedAt=snapshot?.capturedAt??null;
   for(const listing of snapshot?.listings??[]){if(!ids.includes(listing.itemId)||listing.unitPrice===null||listing.quantity<=0||!Number.isFinite(listing.unitPrice)||listing.unitPrice<0)continue;const existing=prices.get(listing.itemId);prices.set(listing.itemId,{price:Math.min(existing?.price??Infinity,listing.unitPrice),quantity:(existing?.quantity??0)+listing.quantity});}
  }else{
   const sql=connection??db();const latest=await sql`SELECT id,source_updated_at,captured_at FROM snapshots WHERE market_id=${marketId} ORDER BY captured_at DESC,id DESC LIMIT 1`;
   if(latest[0]){
    sourceUpdatedAt=latest[0].source_updated_at?.toISOString()??null;capturedAt=latest[0].captured_at.toISOString();
    const rows=await sql`SELECT (item->>'itemId')::bigint AS item_id,min((item->>'unitPrice')::numeric) AS price,sum((item->>'quantity')::bigint) AS quantity FROM snapshots s CROSS JOIN LATERAL jsonb_array_elements(s.listings) item WHERE s.id=${latest[0].id} AND (item->>'itemId')::bigint=ANY(${ids}::bigint[]) AND item->>'unitPrice' IS NOT NULL AND (item->>'unitPrice')::numeric>=0 AND (item->>'quantity')::bigint>0 GROUP BY (item->>'itemId')::bigint`;
    for(const row of rows)prices.set(Number(row.item_id),{price:Number(row.price),quantity:Number(row.quantity)});
   }
  }
  for(const itemId of ids){const quote=prices.get(itemId);result.push({marketId,itemId,price:quote?.price??null,quantity:quote?.quantity??0,sourceUpdatedAt,capturedAt});}
 }
 return result;
}
