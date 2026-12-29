import {db} from '@/lib/db';
import {recipeDemand,type StapleData} from '@/lib/market-highlights';
import {loadCraftingCatalog} from '@/lib/crafting-repository';
import {loadGrowthCatalog} from '@/lib/growth-catalog';
import {loadItems,loadMarketIndex} from '@/lib/storage';
import {buildRecipeList,type RecipeList} from '@/lib/recipe-list';

export const dynamic='force-dynamic';
const cache=new Map<string,{until:number;task:Promise<StapleData>}>();
async function load(market:string,origin?:string):Promise<StapleData>{
 if(origin){
  const response=await fetch(new URL('/api/recipes',origin),{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error();
  return {demand:recipeDemand((await response.json() as RecipeList).recipes)};
 }
 const end=new Date(),start=new Date(+end-7*86400000);
 const [catalog,growth,items,rows]=await Promise.all([loadCraftingCatalog(),loadGrowthCatalog(),loadItems(),db()`
  SELECT item_id,sum(quantity) AS units,sum(value) AS revenue,
   count(DISTINCT floor(extract(epoch from (${end}::timestamptz-window_end))/86400)) AS days
  FROM inferred_trade_periods WHERE market_id=${market} AND window_end>${start}
   AND window_end<=${end} AND quantity>0 GROUP BY item_id`]);
 return {demand:recipeDemand(buildRecipeList(catalog,growth,items,'zh-TW').recipes),weekly:Object.fromEntries(rows.map(r=>[r.item_id,{
  quantity:Number(r.units),value:Number(r.revenue),activeDays:Number(r.days)
 }]))};
}
export async function GET(request:Request){
 const market=new URL(request.url).searchParams.get('market')??'';
 if(!/^[a-z]{2}-house-\d{1,5}$/.test(market))return new Response(null,{status:400});
 const origin=process.env.NODE_ENV==='development'?process.env.DEV_REMOTE_API_ORIGIN?.trim():undefined;
 const key=origin?'preview':market;
 try{
  let entry=cache.get(key);
  if(!entry||entry.until<=Date.now()){
   if(!origin&&!(await loadMarketIndex()).some(m=>m.id===market))return new Response(null,{status:404});
   entry={until:Date.now()+3600000,task:load(market,origin)};
   cache.set(key,entry);
  }
  return Response.json(await entry.task,{headers:{'Cache-Control':'private, max-age=300'}});
 }catch{cache.delete(key);return new Response(null,{status:503});}
}
