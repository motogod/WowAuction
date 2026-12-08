import {loadReputationQuests} from './reputation-quests';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {loadItems} from './storage';
import {loadGrowthCatalog} from './growth-catalog';
import {itemDisplayName,type Locale} from './locales';
import type {CraftItem} from './crafting';
export type QuestItemEntry={item:CraftItem;quantity:number};
export type QuestItemReference={source:string;url:string;objective:string;required:QuestItemEntry[];provided:QuestItemEntry[];rewards:QuestItemEntry[];choices:QuestItemEntry[]};
let cached:{mtime:number;value:any}|undefined;
export async function loadQuestItemReference(id:number,locale:Locale):Promise<QuestItemReference|undefined>{
 const file=path.join(process.cwd(),'.data/growth/quest-item-reference.json');
 try{
  const info=await stat(file);if(!cached||cached.mtime!==info.mtimeMs)cached={mtime:info.mtimeMs,value:JSON.parse(await readFile(file,'utf8'))};
  const value=cached.value,row=value.quests?.[id];if(!row)return;
  const [metadata,catalog,questCatalog]=await Promise.all([loadItems(),loadGrowthCatalog(),loadReputationQuests()]);
  // Recheck identity against current catalog, not just the catalog used at extraction.
  const names=[...Object.values(questCatalog??{}).flat().filter(q=>q.id===id).map(q=>q.t),...(catalog?.reputations??[]).flatMap(f=>(f.quests?.top??[]).filter((q:any)=>q.id===id).map((q:any)=>q.t)),...(Object.values(catalog?.sources??{}).flat().filter((q:any)=>q.t==='quest'&&q.q===id).map((q:any)=>q.n))];
  if(!names.some(name=>typeof name==='string'&&name.trim().toLowerCase()===row.title.trim().toLowerCase()))return;
  const items=new Map(metadata.map(item=>[item.id,item])),raw=new Map((catalog?.items??[]).map(item=>[item.id,item]));
  const enrich=(entries:any[]):QuestItemEntry[]=>entries.filter(entry=>Number.isSafeInteger(entry.id)&&entry.id>0&&Number.isInteger(entry.quantity)&&entry.quantity>0).map(entry=>{
   const saved=items.get(entry.id),item=raw.get(entry.id);
   return {quantity:entry.quantity,item:{id:entry.id,name:saved?itemDisplayName(saved,locale):item?.n??`Item #${entry.id}`,english:saved?.english??item?.n,localized:saved?.localized,icon:saved?.icon??(item?.ic?`https://foreverdb.net/icons/${item.ic}.webp`:null),quality:saved?.quality}};
  });
  return {source:value.source,url:value.url,objective:row.objective??'',required:enrich(row.required??[]),provided:enrich(row.provided??[]),rewards:enrich(row.rewards??[]),choices:enrich(row.choices??[])};
 }catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')return;throw error;}
}
