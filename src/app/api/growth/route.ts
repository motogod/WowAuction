import {growthData} from '@/lib/growth-catalog';
import {growthEligible,growthSlots,growthClasses} from '@/lib/growth';
import {parseLocale} from '@/lib/locales';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 const params=new URL(request.url).searchParams,locale=parseLocale(params.get('locale')),market=params.get('market')??'tw-house-110';
 const classId=Number(params.get('class')??1),level=Number(params.get('level')??60),slot=growthSlots.find(s=>s.id===params.get('slot'))?.id??'head';
 if(!/^(tw|us|eu|kr)-house-\d+$/.test(market)||!growthClasses.some(c=>c.id===classId)||!Number.isInteger(level)||level<1||level>60)return Response.json({error:'查詢條件不正確'},{status:400});
 const ids=(params.get('ids')??'').split(',').filter(Boolean).map(Number);if(ids.length>60||ids.some(id=>!Number.isSafeInteger(id)||id<=0))return Response.json({error:'物品條件不正確'},{status:400});
 try{
  const data=await growthData(locale,market);if(!data)return Response.json({error:'成長計畫資料尚未準備，請先執行 npm run sync:growth'},{status:503});
  const faction=data.markets.find(m=>m.id===market)?.faction??(['alliance','horde','neutral'][[110,111,119,123].includes(Number(market.split('-').at(-1)))?0:[113,114,120,124].includes(Number(market.split('-').at(-1)))?1:2]);
  const candidates=data.items.filter(item=>growthEligible(item,classId,level,slot,faction));
  const idsSet=new Set(ids),saved=data.items.filter(item=>idsSet.has(item.id));
  const included=new Set([...candidates,...saved].flatMap(item=>[item.id,...item.routes.flatMap(r=>r.recipe?.reagents.map(m=>m.id)??[])]));
  const prices=Object.fromEntries(Object.entries(data.prices).filter(([id])=>included.has(Number(id))));
  return Response.json({...data,items:candidates,saved,prices,total:candidates.length},{headers:{'Cache-Control':'private, max-age=60'}});
 }catch{return Response.json({error:'成長計畫暫時無法載入，請稍後重試'},{status:503});}
}
