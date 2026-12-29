import raidReference from '../data/raid-loot-reference.json';
import dungeonReference from '../data/new-dungeon-loot-reference.json';
const reference={...raidReference,dungeons:[...raidReference.dungeons,...dungeonReference.dungeons],items:[...raidReference.items,...dungeonReference.items]};
import type {GrowthCatalog} from './growth-catalog';
import type {ItemDetail} from './item-detail';
import type {Locale} from './locales';
export const raidLootReference=raidReference;
export const newDungeonLootReference=dungeonReference;
const qualityNames=['POOR','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','ARTIFACT','HEIRLOOM'] as const;
/** Read-only community overlay: preserve raw files, newer builds, existing sources and official metadata. */
export function supplementRaidLoot(catalog:GrowthCatalog):GrowthCatalog {
 const items=[...catalog.items],sources={...catalog.sources},dungeons=[...catalog.dungeons];
 const positions=new Map(items.map((item,index)=>[item.id,index]));
 const buildNumber=(value:string)=>Number(value.split('.').at(-1))||0;
 const catalogBuild=buildNumber(catalog.build);
 const instanceIds=new Map<number,number>();
 for(const dungeon of reference.dungeons){
  const existing=dungeons.find(row=>row.n===dungeon.n);
  if(existing){instanceIds.set(dungeon.id,existing.id);continue;}
  if(dungeons.some(row=>row.id===dungeon.id))throw Error('Community instance ID collision');
  dungeons.push(dungeon);instanceIds.set(dungeon.id,dungeon.id);
 }
 for(const row of reference.items){
  const instanceId=instanceIds.get(row.instanceId)??row.instanceId;
  const index=positions.get(row.id),old=index===undefined?undefined:items[index];
  const newer=catalogBuild>=buildNumber('referenceBuild' in row&&row.referenceBuild||reference.build);
  const raw={id:row.id,n:row.english,q:row.quality===null?null:qualityNames.indexOf(row.quality as typeof qualityNames[number]),il:row.level,rl:row.requiredLevel,c:row.classId,sc:row.subclassId,inv:row.inventoryType,ic:134400,referenceNameZhTW:row.name,referenceNameTranslated:row.nameSource==='translated',referenceIcon:row.icon};
  if(old){
   items[index!]={...raw,...old,...(!newer&&row.level!==null?{il:row.level}:{}),referenceNameZhTW:row.name,referenceNameTranslated:row.nameSource==='translated',referenceIcon:row.icon};
  }else{positions.set(row.id,items.length);items.push(raw);}
  const previous=sources[row.id]??[];
  // Never demote or replace an existing confirmed drop, nor infer a drop rate.
  const exists=previous.some(source=>source.t==='drop'&&source.inst===instanceId&&(row.npcId?source.npc===row.npcId:source.n===row.boss));
  if(!exists)sources[row.id]=[...previous,{t:'drop',inst:instanceId,...(row.npcId?{npc:row.npcId}:{}),boss:true,n:row.boss,names:{en:row.boss,'zh-TW':row.bossZhTW},src:'community-raid-reference',fv:false,referenceNotes:row.notes,instanceReference:`${row.sourceUrl} · ${row.idSource}`}];
 }
 return {...catalog,items,sources,dungeons,raidLootReference:{checkedAt:reference.checkedAt,build:reference.build}};
}
/** Imported tooltips are a labelled fallback, never written into the official item cache. */
export function raidLootItemDetail(id:number,locale:Locale):ItemDetail|undefined {
 const row=reference.items.find(item=>item.id===id);if(!row)return;
 const tooltip=row.tooltip;
 if(!tooltip)return;
 const setLines=new Set(tooltip.set_bonuses);
 const lines=tooltip.lines.filter(line=>!setLines.has(line)&&(!tooltip.set_name||!line.startsWith(tooltip.set_name+' ('))&&line!==row.english&&!/^Item level\b|^Requires Level\b|^Sell Price:/.test(line)&&line!==tooltip.binding&&line!==[tooltip.slot,tooltip.armor_type].filter(Boolean).join(' ')).map(text=>({text,kind:/^(Equip:|Use:|Chance on hit:|Set:|\(\d+\))/.test(text)?'bonus' as const:'normal' as const}));
 const price=tooltip.sell_price?.match(/^(?:(\d+)g\s*)?(?:(\d+)s\s*)?(?:(\d+)c\s*)?$/);
 return {itemSet:tooltip.set_name?{id:null,name:tooltip.set_name,items:[],effects:tooltip.set_bonuses.map(text=>({requiredCount:Number(text.match(/^\((\d+)\)/)?.[1])||null,text}))}:null,id,name:locale==='zh-TW'?row.name:row.english,quality:row.quality as ItemDetail['quality'],icon:row.icon,source:'community',checkedAt:reference.checkedAt,level:row.level,requiredLevel:row.requiredLevel,category:tooltip.armor_type??'',slot:tooltip.slot??'',binding:tooltip.binding??'',lines,sellPrice:price?Number(price[1]??0)*10000+Number(price[2]??0)*100+Number(price[3]??0):null,reference:{url:row.tooltipSourceUrl,build:'referenceBuild' in row&&row.referenceBuild||reference.build,translated:locale==='zh-TW'&&row.nameSource==='translated',notes:row.notes,partial:'tooltipComplete' in row&&!row.tooltipComplete}};
}
