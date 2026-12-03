import {loadTradeHistory} from '@/lib/storage';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const params=new URL(request.url).searchParams;
 const market=params.get('market')??'',item=Number(params.get('item'));
 const end=params.get('to')?Date.parse(params.get('to')!):Date.now();
 const start=params.get('from')?Date.parse(params.get('from')!):end-30*86400000;
 if(!/^[a-z]{2}-house-\d+$/.test(market)||!Number.isSafeInteger(item)||item<=0||!Number.isFinite(start)||!Number.isFinite(end)||start>end||end-start>366*86400000)return Response.json({error:'請提供有效市場、物品編號及最長 366 天的時間範圍。'},{status:400});
 try{const points=process.env.DATA_MODE==='live'?await loadTradeHistory(market,item,new Date(start).toISOString(),new Date(end).toISOString()):[];return Response.json({marketId:market,itemId:item,kind:'inferred',priceBasis:'quantity_weighted_mean',limit:1000,points});}
 catch{return Response.json({error:'暫時無法讀取推估成交紀錄。'},{status:503});}
}
