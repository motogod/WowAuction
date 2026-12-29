import {reputationQuestRewards} from './reputation-quest-rewards-repository';
import {craftingForItem} from './crafting-repository';
import {craftingAcquisition,type BookAcquisition} from './crafting-acquisition';
import {localizeCatalogSourceNames} from './acquisition-names';
import {fileStorage} from './storage';
import type {Locale} from './locales';
import type {SourcePlace} from './acquisition';
import {db} from './db';
import {loadGrowthCatalog} from './growth-catalog';
import {buildReputations} from './reputation';
import {loadReputationReference} from './reputation-reference';
import {ACQUISITION_DATASET,questSources,catalogAcquisitionSources,type AcquisitionResult} from './acquisition';
export async function loadAcquisition(id:number,locale:Locale='zh-TW'):Promise<AcquisitionResult>{
 const sql=fileStorage()?null:db();const rows=sql?await sql`SELECT d.*,s.payload FROM acquisition_datasets d LEFT JOIN item_acquisition_sources s ON s.dataset_id=d.id AND s.item_id=${id} WHERE d.id=${ACQUISITION_DATASET}`:[];
 const [catalog,reference,craftingInfo]=await Promise.all([loadGrowthCatalog(),loadReputationReference(),craftingForItem(id,locale,'outputs')]);
 const factions=catalog?buildReputations(catalog,[],locale,reference,undefined,reputationQuestRewards).factions:[];
 const reputationFor=(itemId:number)=>factions.flatMap(faction=>{const reward=faction.rewards.find(reward=>reward.id===itemId);return reward?[{id:faction.id,name:faction.name,rank:reward.rank,reference:reward.rankReference,needsReview:reward.needsReview}]:[];});
 const reputations=reputationFor(id);
 const reputationQuests=factions.flatMap(faction=>{const reward=faction.rewards.find(item=>item.id===id);return reward?.questRewards?.length?[{id:faction.id,name:faction.name,routes:reward.questRewards}]:[];});
 const bookIds=[...new Set(craftingInfo.recipes.filter(recipe=>recipe.craftedItem.id===id&&recipe.book?.id!==id).flatMap(recipe=>recipe.book?[recipe.book.id]:[]))];
 const summaries=await loadRecipeSourceSummaries(bookIds,locale);
 const bookSources=new Map<number,BookAcquisition>();
 await Promise.all(bookIds.map(async bookId=>{
  const clues=catalog?.sources[bookId]??[];
  const sources=await localizeCatalogSourceNames(catalogAcquisitionSources(clues,locale),locale);
  const vendors=(reference?.vendors??[]).filter(vendor=>reference?.rewards.some(reward=>reward.itemId===bookId&&reward.vendorIds.includes(vendor.id)));
  const extra=vendors.filter(vendor=>!sources.some(source=>source.kind==='vendor'&&source.id===vendor.id)).map(vendor=>({label:'商人販售',name:vendor.localized?.[locale]??vendor.name,reference:!vendor.confirmed}));
  bookSources.set(bookId,{reputations:reputationFor(bookId),quests:questSources(clues),catalogSources:sources,summaries:[...(summaries.get(bookId)??[]),...extra]});
 }));
 const crafting=craftingAcquisition(id,craftingInfo.recipes,bookSources);
 const quests=questSources(catalog?.sources[id]??[]);
 const catalogSources=await localizeCatalogSourceNames(catalogAcquisitionSources(catalog?.sources[id]??[],locale),locale);
 const row=rows[0];
 const place=(p:SourcePlace)=>({...p,name:p.names?.[locale]??p.names?.en??p.name});
 let data:AcquisitionResult['data']=row?.payload?{...row.payload,reference:true,vendors:(row.payload.vendors??[]).map((v:any)=>({...v,name:v.names?.[locale]??v.names?.en??v.name,locations:v.locations.map(place)})),locations:row.payload.locations.map(place),creatures:row.payload.creatures.map((c:any)=>({...c,name:c.names?.[locale]??c.names?.en??c.name,locations:c.locations.map(place)}))}:null;
 if(!data){
  const rewards=reference?.rewards.filter(reward=>reward.itemId===id)??[];
  const ids=new Set(rewards.flatMap(reward=>reward.vendorIds));
  const vendors=(reference?.vendors??[]).filter(vendor=>ids.has(vendor.id)).map(vendor=>({id:vendor.id,name:vendor.localized?.[locale]??vendor.name,locations:[],stock:-1,restockSeconds:0,conditionId:rewards.find(reward=>reward.vendorIds.includes(vendor.id))?.conditionIds.find(condition=>condition>0)??0}));
  if(vendors.length)data={kind:'vendor',reference:true,sourceCount:vendors.length,levelMin:0,levelMax:0,locations:[],creatures:[],vendors};
 }
 return {reputationQuests,status:row||data||quests.length||reputations.length||catalogSources.length||crafting.length?'ready':'unavailable',data,reputations,quests,catalogSources,crafting,...(row?{dataset:{name:row.source_name,url:row.source_url,revision:row.source_revision,gameVersion:row.game_version,mapBuild:row.map_build,importedAt:row.imported_at.toISOString(),nameSource:row.stats?.nameSource}}:{})};
}

/** One batch query, returning only the first named source rather than full drop tables. */
export async function loadRecipeSourceSummaries(ids:number[],locale:Locale):Promise<Map<number,import('./recipe-list').RecipeEntry['sources']>>{
 const {fileStorage}=await import('./storage');
 if(fileStorage()||!ids.length)return new Map();
 const sql=db();
 const rows=await sql`SELECT item_id,jsonb_build_object('kind',payload->'kind','creatures',jsonb_build_array(payload->'creatures'->0),'vendors',jsonb_build_array(payload->'vendors'->0)) AS summary FROM item_acquisition_sources WHERE dataset_id=${ACQUISITION_DATASET} AND item_id=ANY(${ids}::bigint[])`;
 const {acquisitionSummary}=await import('./acquisition');
 return new Map(rows.map(row=>[Number(row.item_id),acquisitionSummary(row.summary,locale)]));
}
