import {db} from '@/lib/db';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const p=new URL(request.url).searchParams;
 if(p.get('source')==='demo')return Response.json({error:'Only live data is available'},{status:400});
 const market=p.get('market')??'',ids=(p.get('items')??'').split(',').map(Number);
 if(!/^[a-z]{2}-house-\d+$/.test(market)||!ids.length||ids.length>50||ids.some(id=>!Number.isSafeInteger(id)||id<=0))return Response.json({error:'無效查詢'},{status:400});
 try{
 const sql=db();const series:Record<string,{time:number;price:number|null}[]>={};
 const now=Date.now(),start=Math.floor((now+28800000)/86400000)*86400000-28800000;
 const rows=await sql`SELECT item_id, floor(extract(epoch from window_end)/3600)*3600000 AS time,sum(value)/sum(quantity) AS price FROM inferred_trade_periods WHERE market_id=${market} AND item_id IN ${sql(ids)} AND window_end>=${new Date(start)} AND window_end<=${new Date(now)} GROUP BY item_id,time ORDER BY time`;
 for(const row of rows){const key=String(row.item_id);(series[key]??=[]).push({time:Number(row.time),price:Number(row.price)});}
 const end=Date.now();
 const averages=await sql`SELECT item_id,sum(value)/sum(quantity) AS price FROM inferred_trade_periods WHERE market_id=${market} AND item_id IN ${sql(ids)} AND window_end>${new Date(end-7*86400000)} AND window_end<=${new Date(end)} GROUP BY item_id HAVING sum(quantity)>0`;
 const weeklyAverages=Object.fromEntries(averages.map(r=>[String(r.item_id),Number(r.price)]));
 return Response.json({series,weeklyAverages,isSynthetic:false},{headers:{'Cache-Control':'private, max-age=300'}});
 }catch{return Response.json({error:'無法讀取日線'},{status:503});}
}
