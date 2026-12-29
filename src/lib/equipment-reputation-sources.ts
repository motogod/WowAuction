import {buildReputations,reputationRankNames,type ReputationReference} from './reputation';
import type {GrowthCatalog} from './growth-catalog';
import type {GrowthItem,GrowthRoute} from './growth';
import type {ItemMetadata} from './storage';
import type {Locale} from './locales';
/** Documented vendor relationships remain distinct from Forever-confirmed drops. */
export function supplementEquipmentReputationSources(items:GrowthItem[],catalog:GrowthCatalog,metadata:ItemMetadata[],locale:Locale,reference?:ReputationReference):GrowthItem[]{
 const additions=new Map<number,{routes:GrowthRoute[];name:string}>();
 for(const faction of buildReputations(catalog,metadata,locale,reference).factions)for(const reward of faction.rewards){
  if(reward.category!=='equipment'||reward.needsReview||reward.rank<0||reward.rank>7)continue;
  const exactVendor=reference?.rewards.some(row=>row.itemId===reward.id&&row.factionId===faction.id&&row.rank===reward.rank&&row.vendorIds.some(id=>Number.isSafeInteger(id)&&id>0));
  const documented=!!(exactVendor&&reference?.official[reward.id]?.source==='forever');
  if(!reward.confirmed&&!documented)continue;
  const entry=additions.get(reward.id)??{routes:[],name:reward.name};
  entry.routes.push({key:`rep:${faction.id}:${reward.rank}`,kind:'reputation',name:faction.name,rep:{id:faction.id,name:faction.name,rank:reward.rank,side:faction.side},side:faction.side,confirmed:reward.confirmed,documented,reference:!reward.confirmed,detail:`${reputationRankNames[reward.rank]}${reward.rankReference?'（聲望門檻：經典版參考）':''}`});
  additions.set(reward.id,entry);
 }
 return items.map(item=>{const extra=additions.get(item.id);if(!extra)return item;const keys=new Set(extra.routes.map(r=>r.key));return {...item,name:item.name===item.english?extra.name:item.name,routes:[...extra.routes,...item.routes.filter(r=>!keys.has(r.key))]};});
}
