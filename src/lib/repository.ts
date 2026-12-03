import {loadCraftingCatalog} from './crafting-repository';
import {buildTopicItems} from './item-topics';
import {buildCategoryTree} from './item-categories';
import {classifyMarket} from './markets';
import {chineseItemName} from './item-name';
import type {Snapshot} from './model';
import {loadSnapshots,loadMarketIndex,loadItems,loadLatestEstimates,loadMarketCatalog,load24hAverages} from './storage';
export async function getSnapshot(marketId?:string):Promise<Snapshot>{
 const available=(await loadMarketIndex()).map(classifyMarket).sort((a,b)=>a.id.localeCompare(b.id));
 const target=marketId??available.find(m=>m.id==='tw-house-110')?.id??available[0]?.id;
 const selected=target?(await loadSnapshots(target))[0]:undefined;
 const items=new Map((await loadItems()).map(i=>[i.id,i]));
 const decorate=(l:import('./model').Listing)=>{const i=items.get(l.itemId);return i?{...l,name:chineseItemName(i.name),english:i.english,localized:i.localized,category:i.category,icon:i.icon??undefined,nameSource:i.nameSource,quality:i.quality,classification:i.classification}:{...l,name:chineseItemName(l.name),nameSource:'missing' as const};};
 const catalog=selected?(await loadMarketCatalog(selected.market.id)).map(decorate):[];
 const estimates=selected?await loadLatestEstimates(selected.market.id):{};
 const averages24h=selected?await load24hAverages(selected.market.id):{};
 const crafting=await loadCraftingCatalog();
 return {mode:'live',topicItems:buildTopicItems([...items.values()],crafting?.recipes??[]),categoryStructure:buildCategoryTree([...items.values()].map(i=>({itemId:i.id,classification:i.classification}))),catalog,estimates,averages24h,marketId:selected?.market.id??target,updatedAt:selected?.sourceUpdatedAt??selected?.capturedAt??null,syncedAt:selected?.capturedAt,markets:available,listings:(selected?.listings??[]).map(decorate)};
}
