import {db} from './db';
import {loadLatestEstimates,loadTradeHistory} from './storage';
import {DEMO_DATASET,DEMO_START,DEMO_END,generateDemoSeries,type PricePoint} from './price-series';
export async function ensureDemoSeries(marketId:string,itemId:number):Promise<PricePoint[]>{
 const sql=db();const existing=await sql`SELECT points FROM demo_price_series WHERE dataset=${DEMO_DATASET} AND market_id=${marketId} AND item_id=${itemId}`;
 if(existing[0])return existing[0].points;
 const latest=await sql`SELECT listings FROM snapshots WHERE market_id=${marketId} ORDER BY captured_at DESC,id DESC LIMIT 1`;
 const listings=((latest[0]?.listings??[]) as import('./model').Listing[]).filter(l=>l.itemId===itemId&&l.unitPrice!==null&&l.unitPrice>0);
 if(!listings.length)throw Error('NO_REFERENCE_PRICE');
 const estimate=(await loadLatestEstimates(marketId))[itemId];
 const base=estimate?.avgUnitPrice??Math.min(...listings.map(l=>l.unitPrice!));
 const quantity=estimate?.quantity??Math.max(1,Math.round(listings.reduce((s,l)=>s+l.quantity,0)/100));
 const points=generateDemoSeries(marketId,itemId,base,quantity);
 const inserted=await sql`INSERT INTO demo_price_series(dataset,market_id,item_id,start_at,end_exclusive,reference_price,points) VALUES(${DEMO_DATASET},${marketId},${itemId},${new Date(DEMO_START)},${new Date(DEMO_END)},${base},${sql.json(points)}) ON CONFLICT DO NOTHING RETURNING points`;
 if(inserted[0])return inserted[0].points;
 return (await sql`SELECT points FROM demo_price_series WHERE dataset=${DEMO_DATASET} AND market_id=${marketId} AND item_id=${itemId}`)[0].points;
}
export async function realPriceSeries(marketId:string,itemId:number):Promise<PricePoint[]>{
 const end=Date.now(),start=end-30*86400000;
 const records=await loadTradeHistory(marketId,itemId,new Date(start).toISOString(),new Date(end).toISOString());
 if(!records.length)return [];
 const buckets=new Map<number,PricePoint>();
 for(const r of records){const time=Math.floor((Date.parse(r.windowEnd)-1)/3600000)*3600000;const old=buckets.get(time);if(old){old.quantity+=r.quantity;old.value+=r.value;old.price=old.value/old.quantity;old.low=Math.min(old.low!,r.minUnitPrice);old.high=Math.max(old.high!,r.maxUnitPrice);}else buckets.set(time,{time,price:r.avgUnitPrice,quantity:r.quantity,value:r.value,low:r.minUnitPrice,high:r.maxUnitPrice});}
 const first=Math.min(...buckets.keys()),last=Math.max(...buckets.keys()),points:PricePoint[]=[];
 for(let time=first;time<=last;time+=3600000)points.push(buckets.get(time)??{time,price:null,quantity:0,value:0,low:null,high:null});
 return points;
}

// Read the archive and not-yet-rolled periods in one database snapshot so a
// concurrent retention run can neither double count nor hide a transaction.
export async function dailyPriceSeries(market:string,item:number):Promise<PricePoint[]>{
 const sql=db();
 const rows=await sql`
  WITH contributions AS (
   SELECT day,quantity,value,low,high FROM market_daily WHERE market_id=${market} AND item_id=${item}
   UNION ALL
   SELECT ((p.window_end-interval '1 millisecond') AT TIME ZONE 'Asia/Taipei')::date,
          p.quantity,p.value,p.min_unit_price,p.max_unit_price
   FROM inferred_trade_periods p
   WHERE p.market_id=${market} AND p.item_id=${item}
     AND NOT EXISTS(SELECT FROM market_rollups r WHERE r.snapshot_id=p.snapshot_id)
  )
  SELECT day::timestamp AT TIME ZONE 'Asia/Taipei' AS start_at,
         sum(quantity) AS quantity,sum(value) AS value,min(low) AS low,max(high) AS high
  FROM contributions GROUP BY day ORDER BY day`;
 return rows.map(row=>{
  const quantity=Number(row.quantity),value=Number(row.value);
  return {time:row.start_at.getTime(),quantity,value,price:value/quantity,low:Number(row.low),high:Number(row.high)};
 });
}
