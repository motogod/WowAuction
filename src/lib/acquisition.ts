import type {ReputationRewardQuest} from './reputation-quest-rewards';
import type {CraftingAcquisition} from './crafting-acquisition';
export const ACQUISITION_DATASET='cmangos-classic-1.12.1';
export type SourcePlace={id:string;name:string;names?:Partial<Record<'zh-TW'|'en'|'ko',string>>;kind:'dungeon'|'zone';approximate:boolean};
export type DropCreature={id:number;name:string;names?:Partial<Record<'zh-TW'|'en'|'ko',string>>;nameLocale:'zh_TW'|'en_US'|'ko_KR';levelMin:number;levelMax:number;rank:number;locations:SourcePlace[]};
export type SourceVendor={id:number;name:string;names?:SourcePlace['names'];locations:SourcePlace[];stock:number;restockSeconds:number;conditionId:number};
export type Acquisition={reference?:boolean;vendors?:SourceVendor[];kind:'world_drop'|'creature_drop'|'vendor';sourceCount:number;levelMin:number;levelMax:number;locations:SourcePlace[];creatures:DropCreature[]};
export type QuestSource={id:number;name:string|null;level:number|null;side:'alliance'|'horde'|null;confirmed:boolean;url:string};
export type AcquisitionResult={reputationQuests?:{id:number;name:string;routes:ReputationRewardQuest[]}[];crafting?:CraftingAcquisition[];catalogSources?:CatalogAcquisitionSource[];quests?:QuestSource[];reputations?:{id:number;name:string;rank:number;reference:boolean;needsReview:boolean}[];status:'ready'|'unavailable';data:Acquisition|null;dataset?:{name:string;url:string;revision:string;gameVersion:string;mapBuild:string;importedAt:string;nameSource?:{name:string;revision:string;url:string}}};

/** Only explicit item-to-quest rewards; never reuse a crafted product's sources. */
export function questSources(entries:Record<string,unknown>[]):QuestSource[]{
 const result=new Map<number,QuestSource>();
 for(const entry of entries){
  if(entry.t!=='quest'||typeof entry.q!=='number'||!Number.isSafeInteger(entry.q)||entry.q<=0)continue;
  const name=typeof entry.n==='string'&&entry.n.trim()&&!/^Quest\s+\d+$/i.test(entry.n.trim())?entry.n.trim():null;
  const value:QuestSource={id:entry.q,name,level:typeof entry.lv==='number'&&Number.isInteger(entry.lv)&&entry.lv>0?entry.lv:null,side:entry.side==='Alliance'?'alliance':entry.side==='Horde'?'horde':null,confirmed:entry.fv===true,url:`https://foreverdb.net/quest/${entry.q}`};
  const old=result.get(value.id);if(!old||(!old.confirmed&&value.confirmed))result.set(value.id,value);
 }
 return [...result.values()];
}

/** Compact summaries of explicitly recorded classic sources; never infer a book from its product. */
export function acquisitionSummary(data:Acquisition,locale:import('./locales').Locale):{label:string;name?:string;reference:boolean;referenceLabel?:string}[]{
 const name=(value:{name:string;names?:SourcePlace['names']}|undefined)=>value?.names?.[locale]??value?.names?.en??value?.name;
 if(data.kind==='world_drop')return [{label:'世界掉落',reference:true,referenceLabel:'經典版參考'}];
 if(data.kind==='creature_drop')return [{label:'怪物掉落',name:name(data.creatures?.[0]),reference:true,referenceLabel:'經典版參考'}];
 if(data.kind==='vendor')return [{label:'商人販售',name:name(data.vendors?.[0]),reference:true,referenceLabel:'經典版參考'}];
 return [];
}

export type CatalogAcquisitionSource={kind:'drop'|'world'|'vendor'|'object'|'container';label:string;id:number|null;name:string|null;confirmed:boolean;reference:boolean;referenceLabel?:string};
/** Shared item-level source parsing for cards and the detail dialog. No product/book inference. */
export function catalogAcquisitionSources(entries:Record<string,unknown>[],locale:import('./locales').Locale):CatalogAcquisitionSource[]{
 const definitions={drop:{label:'怪物掉落',id:'npc'},world:{label:'世界掉落',id:null},vendor:{label:'商人販售',id:'npc'},object:{label:'物件取得',id:'obj'},container:{label:'容器取得',id:'item'}} as const;
 const result=new Map<string,CatalogAcquisitionSource>();
 for(const entry of entries){
  if(typeof entry.t!=='string'||!Object.hasOwn(definitions,entry.t))continue;
  const kind=entry.t as CatalogAcquisitionSource['kind'],definition=definitions[kind];
  const rawId=definition.id?entry[definition.id]:undefined;
  if(rawId!==undefined&&(typeof rawId!=='number'||!Number.isSafeInteger(rawId)||rawId<=0))continue;
  const id=typeof rawId==='number'?rawId:null;
  const names=entry.names as SourcePlace['names']|undefined;
  const rawName=names?.[locale]??names?.en??entry.n;
  const name=typeof rawName==='string'&&rawName.trim()?rawName.trim():null;
  if(kind!=='world'&&id===null&&!name)continue;
  const confirmed=entry.fv===true;
  const value:CatalogAcquisitionSource={kind,label:definition.label,id,name,confirmed,reference:!confirmed,...(!confirmed?{referenceLabel:entry.src==='classic'?'經典版參考':'來源參考'}:{})};
  const key=`${kind}:${id??name??''}`,previous=result.get(key);
  if(!previous||(!previous.confirmed&&confirmed))result.set(key,value);
 }
 // A name-only clue can identify an existing source only if its name maps
 // unambiguously to one ID. Distinct IDs with identical names stay distinct.
 const values=[...result.values()];
 const normalize=(name:string|null)=>(name??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('en');
 return values.filter(source=>{
  if(source.id!==null||!source.name)return true;
  const matches=values.filter(other=>other.kind===source.kind&&other.id!==null&&normalize(other.name)===normalize(source.name));
  if(matches.length!==1)return true;
  if(source.confirmed){matches[0].confirmed=true;matches[0].reference=false;delete matches[0].referenceLabel;}
  return false;
 }).sort((a,b)=>Number(b.confirmed)-Number(a.confirmed));
}
/** Do not repeat a classic clue already represented by detailed classic rows. */
export function visibleCatalogSources(result:AcquisitionResult):CatalogAcquisitionSource[]{
 const data=result.data;
 return (result.catalogSources??[]).filter(source=>{
  if(source.confirmed||!data)return true;
  if(source.kind==='world')return data.kind!=='world_drop';
  if(source.kind==='drop')return !data.creatures.some(creature=>creature.id===source.id);
  if(source.kind==='vendor')return !data.vendors?.some(vendor=>vendor.id===source.id);
  return true;
 });
}

/** Display names may represent several object IDs; list the name only once.
 * Keep the underlying ID-level evidence intact for other consumers. */
export function catalogSourcesForDisplay(sources:CatalogAcquisitionSource[]):CatalogAcquisitionSource[]{
 const result=new Map<string,CatalogAcquisitionSource>();
 for(const source of sources){
  const name=source.name?.normalize('NFKC').trim().replace(/\s+/g,' ')??'';
  if(source.kind!=='world'&&(!name||/^(?:(?:an?|the)\s+)?(?:object|unknown(?: object)?|gameobject|game object|container|npc|creature|vendor)$/i.test(name)))continue;
  const key=`${source.kind}:${name.toLocaleLowerCase('en')}`;
  const previous=result.get(key);
  if(!previous||(!previous.confirmed&&source.confirmed))result.set(key,{...source,name:name||null});
 }
 return [...result.values()];
}
