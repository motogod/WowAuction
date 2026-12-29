import {createAsyncRefreshCache} from '@/lib/async-refresh-cache';
import {equipmentClass,equipmentSpec} from '@/lib/equipment-classes';
import {growthData} from '@/lib/growth-catalog';
import {growthSlots,type GrowthSlot} from '@/lib/growth';
import {recommendEquipment,type EquipmentOptions} from '@/lib/equipment-recommender';
import {classifyMarket} from '@/lib/markets';
import {parseLocale} from '@/lib/locales';
export const dynamic='force-dynamic';
type MarketPrices={prices:Record<number,number>;updatedAt:string|null};
const remoteCache=createAsyncRefreshCache<MarketPrices>({freshMs:60000,staleMs:300000,limit:8});
async function remotePrices(origin:string,market:string):Promise<MarketPrices>{
 return remoteCache.get(`${origin}:${market}`,async()=>{
  const r=await fetch(new URL(`/api/auctions?market=${market}&compact=2`,origin),{cache:'no-store',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error();
  const snapshot=await r.json();if(snapshot.marketId!==market)throw Error();
  const prices:Record<number,number>={};for(const item of snapshot.listings??[])if(item.quantity>0&&Number.isFinite(item.unitPrice)&&item.unitPrice>0)prices[item.itemId]=Math.min(prices[item.itemId]??Infinity,item.unitPrice);
  return {prices,updatedAt:snapshot.updatedAt??null};
 });
}

export async function GET(request:Request){
 const p=new URL(request.url).searchParams,market=p.get('market')??'tw-house-110';
 const classId=Number(p.get('class')??1);
 const level=Number(p.get('level')??60),minLevel=Number(p.get('minLevel')??1),spec=p.get('spec')??'arms',purpose=p.get('purpose')??'dungeon',budget=p.get('budget')?Number(p.get('budget')):null;
 if(!/^(tw|us|eu|kr)-house-\d+$/.test(market)||!Number.isInteger(level)||level<1||level>60||!Number.isInteger(minLevel)||minLevel<1||minLevel>level||!equipmentClass(classId)||!equipmentSpec(classId,spec)||!['dungeon','battleground'].includes(purpose)||budget!==null&&(!Number.isFinite(budget)||budget<0))return Response.json({error:'請檢查等級、天賦與預算條件。'},{status:400});
 const hit={targetDifference:p.has('targetDiff')?Number(p.get('targetDiff')):undefined,weaponSkill:p.has('weaponSkill')?Number(p.get('weaponSkill')):undefined,externalHitPercent:p.has('hitBonus')?Number(p.get('hitBonus')):undefined,targetPercent:p.has('hitTarget')?Number(p.get('hitTarget')):undefined};
 if((hit.targetDifference!==undefined&&(!Number.isInteger(hit.targetDifference)||hit.targetDifference<0||hit.targetDifference>3||purpose==='battleground'&&hit.targetDifference!==0))||(hit.weaponSkill!==undefined&&(!Number.isInteger(hit.weaponSkill)||hit.weaponSkill<0||hit.weaponSkill>500))||[hit.externalHitPercent,hit.targetPercent].some(n=>n!==undefined&&(!Number.isFinite(n)||n<0||n>100)))return Response.json({error:'命中條件不正確；請確認目標、武器技能與百分比。'},{status:400});
 let locks:EquipmentOptions['locks']={};try{const raw=JSON.parse(p.get('locks')??'{}');if(!raw||typeof raw!=='object'||Array.isArray(raw)||JSON.stringify(raw).length>2000)throw Error();for(const [slot,id]of Object.entries(raw)){if(!growthSlots.some(s=>s.id===slot)||!Number.isSafeInteger(id)||Number(id)<=0)throw Error();locks[slot as GrowthSlot]=Number(id);}}catch{return Response.json({error:'鎖定裝備格式不正確。'},{status:400});}
 try{
 const remote=process.env.NODE_ENV==='development'?process.env.DEV_REMOTE_API_ORIGIN:undefined;
 const [data,remoteSnapshot]=await Promise.all([growthData(parseLocale(p.get('locale')),market,{includePrices:!remote}),remote?remotePrices(remote,market):Promise.resolve(null)]);
 if(!data)return Response.json({error:'裝備目錄尚未準備完成。'},{status:503});
 const prices=remoteSnapshot?.prices??data.prices,updatedAt=remoteSnapshot?.updatedAt??data.priceUpdatedAt;
 const faction=classifyMarket({id:market,label:'',faction:'alliance'}).faction;
 const result=recommendEquipment(data.items,prices,{hit,classId,level,minLevel,spec:spec as EquipmentOptions['spec'],purpose:purpose as EquipmentOptions['purpose'],faction,onlyBuyable:p.get('buyable')==='1',budget,locks});
 return Response.json({...result,classEligibilityVersion:3,prices:Object.fromEntries([...Object.values(result.candidates).flat(),...Object.values(result.selected),...Object.values(result.replacementPool??{}).flat()].map(i=>[i.id,prices[i.id]??null])),updatedAt,catalogAt:data.checkedAt??''},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'配裝資料暫時無法載入，請稍後重試。'},{status:502});}
}
