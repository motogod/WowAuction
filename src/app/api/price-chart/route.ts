import {aggregateDaily} from '@/lib/price-series';
import {dailyPriceSeries,realPriceSeries} from '@/lib/chart-repository';
export const dynamic='force-dynamic';
function valid(market:unknown,item:unknown):market is string{return typeof market==='string'&&/^[a-z]{2}-house-\d+$/.test(market)&&Number.isSafeInteger(item)&&Number(item)>0;}
export async function GET(request:Request){
 const params=new URL(request.url).searchParams,market=params.get('market'),item=Number(params.get('item'));
 if(!valid(market,item))return Response.json({error:'請提供有效市場與物品編號。'},{status:400});
 try{
  const points=await realPriceSeries(market,item);
  const daily=params.get('daily')==='1'
   ? (process.env.STORAGE_DRIVER==='file'?aggregateDaily(points):await dailyPriceSeries(market,item))
   : undefined;
  return Response.json({source:'inferred',isSynthetic:false,points,daily});
 }catch{return Response.json({error:'無法讀取推估歷史。'},{status:503});}
}
