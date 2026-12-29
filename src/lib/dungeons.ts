import {matchesItemSearch} from './item-search';
import {hasChineseName} from './item-name';
import {blackmawBossName} from './blackmaw-hold';
import {matchesReferencedBoss,supplementalBossImage} from './boss-image-reference';
import {resolveDungeonCreatureSource} from './dungeon-source-reference';
import {dungeonObjectSource} from './dungeon-object-sources';
import {equipmentType} from './equipment-types';
import type {GrowthCatalog} from './growth-catalog';
import type {ItemMetadata} from './storage';
import {itemDisplayName,type Locale} from './locales';
import type {ItemQuality} from './item-quality';
export type DungeonDropSource={referenceNotes?:string;associationReference?:string;id:number|null;name:string;rate:number|null;rateReference:boolean;confirmed:boolean};
export type DungeonDrop={nameTranslated?:boolean;sources?:DungeonDropSource[];type?:{id:string;label:string};id:number;name:string;english:string;icon:string;quality:ItemQuality|null;level:number|null;category:string;sourceName:string;rate:number|null;rateReference:boolean;confirmed:boolean};
export type DungeonArt=Record<string,{background?:string;portraits:Record<string,string>;source:string}>;
export type DungeonBoss={sourceType?:'object';portrait?:string;order:number|null;key:string;name:string;english:string;trash:boolean;items:DungeonDrop[]};
export type Dungeon={background?:string;id:number;name:string;english:string;kind:string;players:number|null;range:number[]|null;new:boolean;status:string;bosses:DungeonBoss[]};
export type DungeonData={raidLootReference?:{checkedAt:string;build:string};dungeons:Dungeon[];checkedAt:string;build:string};
export const names:Record<number,string>={2974:'黑喉要塞',2981:'海加爾山之巔',3052:'地深獸穴',33:'影牙城堡',34:'暴風城監獄',36:'死亡礦坑',43:'哀嚎洞穴',47:'剃刀沼澤',48:'黑暗深淵',70:'奧達曼',90:'諾姆瑞根',109:'沉沒的神廟',129:'剃刀高地',189:'血色修道院',209:'祖爾法拉克',229:'黑石塔',230:'黑石深淵',249:'奧妮克希亞的巢穴',269:'時光之穴',289:'通靈學院',309:'祖爾格拉布',329:'斯坦索姆',349:'瑪拉頓',389:'怒焰裂谷',409:'熔火之心',429:'厄運之槌',469:'黑翼之巢',509:'安其拉廢墟',531:'安其拉神廟',533:'納克薩瑪斯'};
const quality:ItemQuality[]=['POOR','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','ARTIFACT','HEIRLOOM'];
/** Explicit instance IDs or corroborated item/source pairs only; never invent a drop from names. */
export function buildDungeons(catalog:GrowthCatalog,metadata:ItemMetadata[],locale:Locale,npcNames:Map<number,string>=new Map(),art:DungeonArt={}):DungeonData{
 const local=new Map(metadata.map(i=>[i.id,i])),items=new Map(catalog.items.map(i=>[i.id,i]));
 const dungeons:Dungeon[]=catalog.dungeons.filter(d=>['classic','forever'].includes(d.status)).map(d=>({background:art[d.id]?.background,id:d.id,name:locale==='zh-TW'?names[d.id]??d.nameZhTW??d.n:d.n,english:d.n,kind:d.kind,players:Number.isFinite(d.players)?d.players:null,range:Array.isArray(d.range)?d.range:null,new:!!d.new,status:d.status??'',bosses:(d.bosses??[]).map((n:string,index:number)=>({order:index+1,portrait:art[d.id]?.portraits[n],key:d.bossEntries?.[index]?.id?`npc:${d.bossEntries[index].id}`:d.bossEntries?.[index]?.encounterId?`encounter:${d.bossEntries[index].encounterId}`:`name:${index}`,name:blackmawBossName(d.id,d.bossEntries?.[index]?.id,locale)??n,english:n,trash:false,items:[]}))}));
 const byId=new Map(dungeons.map(d=>[d.id,d]));
 for(const [itemId,rows]of Object.entries(catalog.sources))for(const original of rows){
  const association=resolveDungeonCreatureSource(original,Number(itemId));
  const row=association?{...original,inst:original.inst??association.instanceId,boss:original.boss??true}:original;
  const object=dungeonObjectSource(row,locale,Number(itemId));
  const npcName=npcNames.get(row.npc),sourceName=locale==='zh-TW'&&row.names?.['zh-TW']&&(!npcName||!hasChineseName(npcName))?row.names['zh-TW']:npcName??row.names?.[locale];
  if(!object&&(row.t!=='drop'||!Number.isSafeInteger(row.inst)))continue;
  const dungeon=byId.get(object?.instanceId??row.inst),raw=items.get(Number(itemId)),saved=local.get(Number(itemId));if(!dungeon||!raw||(/DEPRECATED/i.test(raw.n)||/^OLD\b/.test(raw.n)))continue;
  // Boss designation must be explicit or match this instance's published boss roster.
  const roster=dungeon.bosses.find(b=>(b.english===row.n||b.key===`npc:${row.npc}`||Number.isSafeInteger(row.npc)&&matchesReferencedBoss(dungeon.english,b.english,row.npc))&&!b.trash);
  const isBoss=!object&&(row.boss===true||!!roster),key=object?.key??(isBoss?Number.isSafeInteger(row.npc)?`npc:${row.npc}`:`boss:${row.n}`:'trash');
  let boss=dungeon.bosses.find(b=>b.key===key)??roster;
  if(!isBoss&&!object)boss=dungeon.bosses.find(b=>b.trash);
  if(!boss){boss={order:null,portrait:isBoss?art[dungeon.id]?.portraits[row.n]:undefined,key,name:object?.name??(isBoss?(sourceName??(locale==='zh-TW'?association?.zhTW:association?.english)??row.n??'Unknown boss'):'其他怪物掉落'),english:row.n??'',trash:!isBoss&&!object,...(object?{sourceType:'object' as const}:{}),items:[]};dungeon.bosses.push(boss);}
  if(isBoss){boss.key=key;boss.name=blackmawBossName(dungeon.id,row.npc,locale)??sourceName??(locale==='zh-TW'?association?.zhTW:undefined)??(locale==='zh-TW'?row.names?.['zh-TW']:undefined)??boss.name;}
  const rate=typeof row.pct==='number'&&Number.isFinite(row.pct)&&row.pct>=0&&row.pct<=100?row.pct:null;
  const classification=saved?.classification??(Number.isInteger(raw.c)&&Number.isInteger(raw.sc)?{classId:raw.c,subclassId:raw.sc,className:'',subclassName:'未分類',inventoryType:({2:'NECK',4:'BODY',11:'FINGER',12:'TRINKET',16:'CLOAK',19:'TABARD',23:'HOLDABLE'} as Record<number,string>)[raw.inv],source:'forever' as const}:null);
  let type=classification&&[2,4].includes(classification.classId)?equipmentType(classification):{id:`class:${raw.c??'unknown'}`,label:({0:'消耗品',1:'容器',5:'材料',6:'彈藥',7:'商品／材料',9:'配方',11:'箭袋／彈藥袋',12:'任務物品',13:'鑰匙',15:'其他物品'} as Record<number,string>)[raw.c]??'未分類'};
  if(classification?.classId===4&&[7,8,9].includes(classification.subclassId))type={id:`4:${classification.subclassId}`,label:({7:'聖契',8:'雕像',9:'圖騰'} as Record<number,string>)[classification.subclassId]};
  if(raw.c===6&&[2,3].includes(raw.sc))type={id:`6:${raw.sc}`,label:raw.sc===2?'箭':'子彈'};
  if(raw.c===11&&[2,3].includes(raw.sc))type={id:`11:${raw.sc}`,label:raw.sc===2?'箭袋':'彈藥袋'};
  type=canonicalDungeonType(type);
  const entry:DungeonDrop={nameTranslated:locale==='zh-TW'&&!!raw.referenceNameTranslated&&(!saved||!hasChineseName(itemDisplayName(saved,locale))),type,id:raw.id,name:locale==='zh-TW'&&raw.referenceNameZhTW&&(!saved||!hasChineseName(itemDisplayName(saved,locale)))?raw.referenceNameZhTW:saved?itemDisplayName(saved,locale):raw.n,english:raw.n,icon:saved?.icon||raw.referenceIcon||`https://foreverdb.net/icons/${Number(raw.ic)||134400}.webp`,quality:saved?.quality??(raw.referenceNameZhTW&&raw.q===null?null:quality[raw.q]??'COMMON'),level:raw.il??null,category:saved?.category??'',sourceName:object?.name??sourceName??row.names?.[locale]??row.n??'',rate,rateReference:row.rateSrc==='classic'||(row.rateSrc!=='forever'&&row.src==='classic'),confirmed:row.fv===true};
  entry.sources=[{referenceNotes:row.referenceNotes,associationReference:association?.reference??object?.reference??row.instanceReference,id:Number.isSafeInteger(row.npc)?row.npc:null,name:entry.sourceName,rate,rateReference:entry.rateReference,confirmed:entry.confirmed}];
  boss.items.push(entry);
 }
 for(const d of dungeons){for(const b of d.bosses)if(!b.portrait&&!b.trash&&!b.sourceType)b.portrait=supplementalBossImage(d.english,b.english,b.key);for(const b of d.bosses)b.items=mergeDungeonDrops(b.items).sort((a,b)=>(b.level??0)-(a.level??0)||a.id-b.id);d.bosses.sort((a,b)=>Number(a.trash)-Number(b.trash));}
 return {dungeons,checkedAt:catalog.checkedAt,build:catalog.build,...(catalog.raidLootReference?{raidLootReference:catalog.raidLootReference}:{})};
}
export function matchesDungeonDrop(item:DungeonDrop,query:string){return matchesItemSearch({name:item.name,english:item.english,itemId:item.id},query);}
export function dungeonSearchMatches(dungeons:Dungeon[],query:string){
 return new Map(dungeons.map(d=>{
  const bosses=d.bosses.filter(b=>b.items.some(i=>matchesDungeonDrop(i,query)));
  const count=new Set(bosses.flatMap(b=>b.items.filter(i=>matchesDungeonDrop(i,query)).map(i=>i.id))).size;
  return [d.id,{count,bosses:bosses.map(b=>b.key)}];
 }));
}

/** Boundaries belong to the higher band: 20 -> 20–30; level 60 stays in 50–60. */
export function groupDungeonsByLevel(dungeons:Dungeon[]){
 const minimum=(d:Dungeon)=>{const value=d.range?.[0];return typeof value==='number'&&Number.isFinite(value)&&value>=10&&value<=60?value:null;};
 const band=(d:Dungeon)=>{const value=minimum(d);return value===null?null:Math.min(50,Math.floor(value/10)*10);};
 return [50,40,30,20,10,null].map(level=>({level,dungeons:dungeons.filter(d=>band(d)===level).sort((a,b)=>(minimum(b)??0)-(minimum(a)??0)||a.id-b.id)})).filter(group=>group.dungeons.length>0);
}

export function dungeonOverviewGroups(dungeons:Dungeon[],query:string,matches:ReturnType<typeof dungeonSearchMatches>){
 const searching=!!query.trim(),matched=searching?dungeons.filter(d=>(matches.get(d.id)?.count??0)>0):[];
 const matchedIds=new Set(matched.map(d=>d.id));
 return [
  ...(searching?[{key:'search',label:query.trim(),level:null as number|null,dungeons:matched}]:[]),
  ...groupDungeonsByLevel(dungeons.filter(d=>!matchedIds.has(d.id))).map(group=>({...group,key:`level:${group.level??'unknown'}`,label:''})),
 ];
}

/** Promote one selected boss without hiding or duplicating the remaining roster. */
export function promoteDungeonBoss(bosses:DungeonBoss[],selected:string):DungeonBoss[]{
 const chosen=bosses.find(b=>b.key===selected);
 return chosen?[chosen,...bosses.filter(b=>b.key!==selected)]:bosses;
}

export function dungeonTypeOptions(items:DungeonDrop[]){
 const options=new Map<string,{value:string;label:string;ids:Set<number>}>();
 for(const item of items){const type=canonicalDungeonType(item.type),entry=options.get(type.id)??{value:type.id,label:type.label,ids:new Set<number>()};entry.ids.add(item.id);options.set(type.id,entry);}
 return [...options.values()].map(({ids,...option})=>({...option,count:ids.size})).sort((a,b)=>a.label.localeCompare(b.label,'zh-TW'));
}

export function canonicalDungeonType(type?:{id:string;label:string}){
 if(!type?.label?.trim()||['未分類','其他','Unknown','Uncategorized','Miscellaneous','기타'].includes(type.label))return {id:'unknown',label:'未分類'};
 if(type.label==='其他物品')return {id:'class:15',label:'其他物品'};
 return type;
}
/** One list row per item within a boss, retaining distinct NPC/rate evidence underneath. */
export function mergeDungeonDrops(items:DungeonDrop[]):DungeonDrop[]{
 const groups=new Map<number,DungeonDrop>();
 for(const item of items){
  const old=groups.get(item.id),sources=item.sources??[{id:null,name:item.sourceName,rate:item.rate,rateReference:item.rateReference,confirmed:item.confirmed}];
  if(!old){groups.set(item.id,{...item,sources:sources.map(source=>({...source}))});continue;}
  for(const source of sources){const duplicate=old.sources!.find(s=>(source.id!==null?s.id===source.id:s.id===null&&s.name===source.name)&&s.rate===source.rate&&s.rateReference===source.rateReference);if(duplicate)duplicate.confirmed ||=source.confirmed;else old.sources!.push({...source});}
 }
 for(const item of groups.values()){
  const sources=item.sources!,rates=new Set(sources.map(s=>s.rate)),references=new Set(sources.map(s=>s.rateReference));
  item.confirmed=sources.some(s=>s.confirmed);item.rateReference=sources.every(s=>s.rateReference);
  item.rate=rates.size===1&&references.size===1?sources[0].rate:null;
  item.sourceName=new Set(sources.map(s=>s.name)).size===1?sources[0].name:'';
 }
 return [...groups.values()];
}
export function dungeonDropRate(item:DungeonDrop){
 const sources=item.sources??[{rate:item.rate,rateReference:item.rateReference}],rates=sources.flatMap(s=>s.rate===null?[]:[s.rate]);
 return {min:rates.length?Math.min(...rates):null,max:rates.length?Math.max(...rates):null,reference:sources.every(s=>s.rateReference)?'classic':sources.some(s=>s.rateReference)?'mixed':'source',missing:sources.some(s=>s.rate===null)};
}

/** Select a single matching source while leaving multi-source searches unscoped. */
export function dungeonSearchBoss(bosses:DungeonBoss[],query:string):string{
 if(!query.trim())return 'all';
 const matches=bosses.filter(b=>b.items.some(item=>matchesDungeonDrop(item,query)));
 return matches.length===1?matches[0].key:'all';
}
