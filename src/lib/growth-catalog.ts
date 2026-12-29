import {createAsyncRefreshCache} from './async-refresh-cache';
import {supplementEquipmentReputationSources} from './equipment-reputation-sources';
import {loadReputationReference} from './reputation-reference';
import {dungeonItemNames} from './dungeon-item-names';
import {names as dungeonNames} from './dungeons';
import {supplementRaidLoot} from './raid-loot-reference';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {loadItems,loadSnapshots} from './storage';
import {loadCraftingCatalog} from './crafting-repository';
import {classifyMarket,regions,supportedServerTypes} from './markets';
import {itemDisplayName,type Locale} from './locales';
import type {CraftRecipe} from './crafting';
import type {GrowthItem,GrowthRoute,RepGate} from './growth';
export type GrowthCatalog={raidLootReference?:{checkedAt:string;build:string};version:1;checkedAt:string;build:string;items:any[];reputations:any[];dungeons:any[];stats:Record<string,string>;sources:Record<string,any[]>};
let cached:{mtime:number;data:GrowthCatalog}|undefined;
export async function loadGrowthCatalog():Promise<GrowthCatalog|null>{
 try{const file=path.join(process.cwd(),'.data/growth/catalog.json'),info=await stat(file);if(!cached||cached.mtime!==info.mtimeMs)cached={mtime:info.mtimeMs,data:supplementRaidLoot(JSON.parse(await readFile(file,'utf8')))};return cached.data;}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return null;throw error;}
}
const ranks=['Hated','Hostile','Unfriendly','Neutral','Friendly','Honored','Revered','Exalted'];
export function buildGrowthItems(catalog:GrowthCatalog,metadata:Awaited<ReturnType<typeof loadItems>>,recipes:CraftRecipe[],locale:Locale):GrowthItem[]{
 const local=new Map(metadata.map(item=>[item.id,item])),raw=new Map(catalog.items.map(item=>[item.id,item]));
 const name=(id:number,fallback:string)=>{const item=local.get(id);return item?itemDisplayName(item,locale):fallback;};
 const icon=(id:number,rawIcon:number)=>local.get(id)?.icon||`https://foreverdb.net/icons/${Number(rawIcon)||134400}.webp`;
 const repGate=(value:any):RepGate|undefined=>Array.isArray(value)&&Number.isSafeInteger(value[0])&&Number.isInteger(value[1])&&value[1]>=0&&value[1]<=7?{id:value[0],name:String(value[2]??catalog.reputations.find(r=>r.id===value[0])?.n??''),rank:value[1]}:undefined;
 const repItems=new Map<number,RepGate[]>();
 for(const faction of catalog.reputations)for(const [rank,rewards]of Object.entries(faction.ranks??{})){
  const index=ranks.indexOf(rank);if(index<0||!Array.isArray(rewards))continue;
  for(const reward of rewards)for(const id of new Set([reward.id,...(reward.ids??[])])){if(!Number.isSafeInteger(id))continue;const saved=repItems.get(id)??[];saved.push({id:faction.id,name:faction.n,rank:index,side:faction.side});repItems.set(id,saved);}
 }
 const routes=(id:number):GrowthRoute[]=>{
  const result:GrowthRoute[]=[];
  const gates=[...(repItems.get(id)??[]),...(repGate(raw.get(id)?.rep)?[repGate(raw.get(id)?.rep)!]:[])];
  for(const gate of gates)if(!result.some(r=>r.key===`rep:${gate.id}:${gate.rank}`))result.push({key:`rep:${gate.id}:${gate.rank}`,kind:'reputation',name:gate.name,rep:gate,confirmed:false,side:gate.side});
  for(const row of [...(catalog.sources[id]??[])].sort((a,b)=>Number(b.fv===true)-Number(a.fv===true))){
   const confirmed=row.fv===true,reference=!confirmed;let entry:GrowthRoute|undefined;
   if(row.t==='drop'){const dungeon=row.inst?catalog.dungeons.find(d=>d.id===row.inst):undefined;if(dungeon)entry={key:`dungeon:${row.inst}`,kind:'dungeon',name:locale==='zh-TW'?dungeonNames[dungeon.id]??dungeon.nameZhTW??dungeon.n:dungeon.n,detail:row.names?.[locale]??row.n,confirmed,reference};else if(row.n&&Number.isSafeInteger(row.npc)&&row.npc>0)entry={key:`drop:${row.npc}`,kind:'world',name:row.names?.[locale]??row.n,detail:'怪物掉落',confirmed,reference};}
   else if(row.t==='quest')entry={key:`quest:${row.q}`,kind:'quest',choice:row.choice===true,repeatable:row.repeatable===true,name:row.n||'任務來源',confirmed,reference,side:row.side};
   else if(row.t==='vendor'&&row.n)entry={key:`vendor:${row.npc??row.n}`,kind:'vendor',name:row.n,confirmed,reference};
   else if(row.t==='world')entry={key:'world',kind:'world',name:'世界掉落',confirmed,reference};
   if(entry&&!result.some(r=>r.key===entry!.key))result.push(entry);
  }
  return result;
 };
 const byOutput=new Map<number,CraftRecipe[]>();for(const recipe of recipes){const saved=byOutput.get(recipe.craftedItem.id)??[];saved.push(recipe);byOutput.set(recipe.craftedItem.id,saved);}
 return catalog.items.filter(item=>[2,4].includes(item.c)&&item.inv>0&&!item.spec?.length&&!item.ev&&item.q<=5&&item.rl<=60&&!/DEPRECATED|^OLD/i.test(item.n)).map(item=>{
  const paths=routes(item.id);
  for(const recipe of byOutput.get(item.id)??[]){
   const book=recipe.book,bookRaw=book?raw.get(book.id):undefined;
   const gate=repGate(bookRaw?.rep)??(book?repItems.get(book.id)?.[0]:undefined);
   paths.push({key:`craft:${recipe.id}`,kind:'craft',name:recipe.localized?.[locale]?.name??name(item.id,recipe.name),confirmed:recipe.source==='forever',reference:recipe.source!=='forever',recipe:{id:recipe.id,name:recipe.localized?.[locale]?.name??recipe.name,profession:recipe.profession,skill:recipe.skill,output:recipe.quantity,reagents:recipe.reagents.map(r=>({id:r.item.id,name:name(r.item.id,r.item.name),icon:r.item.icon||icon(r.item.id,raw.get(r.item.id)?.ic),quantity:r.quantity})),book:book?{id:book.id,name:name(book.id,book.name),icon:book.icon||icon(book.id,bookRaw?.ic),rep:gate,routes:routes(book.id)}:undefined}});
  }
  // A client-only crafting clue is not a complete material recipe.
  for(const row of catalog.sources[item.id]??[])if(row.t==='craft'&&!paths.some(r=>r.kind==='craft'))paths.push({key:`craft-clue:${row.spell}`,kind:'craft',name:row.prof||'製作取得',detail:'配方材料尚未收錄',confirmed:row.src==='forever'});
  paths.sort((a,b)=>Number(b.confirmed)-Number(a.confirmed));
  const questSources=(catalog.sources[item.id]??[]).filter(row=>row.t==='quest');
  const onlyClassQuests=paths.length>0&&paths.every(r=>r.kind==='quest')&&questSources.some(row=>Number.isInteger(row.cls)&&row.cls>0);
  const sourceClassMask=onlyClassQuests?questSources.reduce((mask,row)=>mask|row.cls,0):undefined;
  if(item.pvp)for(const route of paths)route.detail=[route.detail,'PvP：陣營與軍階需求請於遊戲內確認'].filter(Boolean).join(' · ');
  return {id:item.id,name:name(item.id,item.n),english:item.n,icon:icon(item.id,item.ic),quality:item.q,level:item.il,requiredLevel:Math.max(item.rl??0,item.el??0),classId:item.c,subclass:item.sc,inventory:item.inv,classMask:item.cls??sourceClassMask,side:item.side??(()=>{const sides=[...new Set((repItems.get(item.id)??[]).map(r=>r.side).filter(s=>s==='Alliance'||s==='Horde'))];return sides.length===1?(sides[0]==='Horde'?'h':'a'):undefined;})(),unique:!!item.u||(Array.isArray(item.lim)&&item.lim[1]===1),stats:(item.st??[]).filter((s:any)=>Array.isArray(s)&&s.length>=2&&Number.isFinite(s[0])&&Number.isFinite(s[1])).map((s:any)=>[s[0],s[1]] as [number,number]),armor:item.ar??0,dps:item.dmg&&item.spd>0?((item.dmg[0]+item.dmg[1])/2)/(item.spd/1000):0,effects:(item.sp??[]).map((s:any)=>s[2]).filter((s:any)=>typeof s==='string'&&s),rep:repGate(item.rep),routes:paths};
 });
}
const growthItemsCache=createAsyncRefreshCache<GrowthItem[]>({freshMs:60000,staleMs:300000,limit:4});
const identity=new WeakMap<object,number>();let nextIdentity=0;
const dataIdentity=(value:object|null|undefined)=>{if(!value)return 0;let id=identity.get(value);if(!id){id=++nextIdentity;identity.set(value,id);}return id;};
export async function growthData(locale:Locale,marketId:string,options:{includePrices?:boolean}={}){
 const catalog=await loadGrowthCatalog();if(!catalog)return null;
 const [crafting,reference]=await Promise.all([loadCraftingCatalog(),loadReputationReference()]);
 const key=`${locale}:${dataIdentity(catalog)}:${dataIdentity(crafting)}:${dataIdentity(reference)}`;
 const [items,snapshots]=await Promise.all([growthItemsCache.get(key,async()=>{
  const metadata=await loadItems().catch(()=>[]),names=await dungeonItemNames(catalog,metadata,locale,true);
  return supplementEquipmentReputationSources(buildGrowthItems(catalog,metadata,crafting?.recipes??[],locale).map(item=>({...item,name:names.get(item.id)??item.name})),catalog,metadata,locale,reference);
 }),options.includePrices===false?Promise.resolve([]):loadSnapshots(marketId).catch(()=>[])]);
 const prices:Record<number,number>={};const snapshot=snapshots.find(s=>s.market.id===marketId);
 for(const listing of snapshot?.listings??[]){if(listing.unitPrice!==null&&Number.isFinite(listing.unitPrice))prices[listing.itemId]=Math.min(prices[listing.itemId]??Infinity,listing.unitPrice);}
 return {items,markets:regions.flatMap(region=>[{type:'pvp',ids:[110,113,116]},{type:'pve',ids:[111,114,117]},{type:'rp',ids:[119,120,121]},{type:'rppvp',ids:[123,124,125]}].filter(group=>(supportedServerTypes(region) as string[]).includes(group.type)).flatMap(group=>group.ids.map(id=>classifyMarket({id:`${region}-house-${id}`,label:'',faction:'alliance'})))),prices,priceUpdatedAt:snapshot?.sourceUpdatedAt??snapshot?.capturedAt??null,checkedAt:catalog.checkedAt,build:catalog.build};
}
