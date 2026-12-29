import {loadGrowthCatalog} from './growth-catalog';
import {hasChineseName} from './item-name';
import {supplementAuctionItem} from './auction-item-reference';
import {craftedOutputName} from './crafting-output-reference';
import type {Listing,Snapshot} from './model';
import type {ItemClassification} from './item-categories';
import {parseItemQuality} from './item-quality';
import type {CompactSnapshot} from './snapshot-wire';

/** Fill identity fields from the existing client catalog; never replace official names or prices. */
const qualities=['POOR','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','ARTIFACT','HEIRLOOM'];
const classNames:Record<number,string>={0:'消耗品',1:'容器',2:'武器',4:'護甲',6:'彈藥',7:'商品／材料',9:'配方',11:'彈藥容器',12:'任務物品',15:'雜項'};
const armorNames:Record<number,string>={0:'其他',1:'布甲',2:'皮甲',3:'鎖甲',4:'鎧甲',6:'盾牌',7:'聖物',8:'聖物',9:'聖物'};
const inventoryNames:Record<number,string>={1:'HEAD',2:'NECK',3:'SHOULDER',4:'BODY',5:'CHEST',6:'WAIST',7:'LEGS',8:'FEET',9:'WRIST',10:'HAND',11:'FINGER',12:'TRINKET',13:'HOLDABLE',14:'SHIELD',15:'RANGED',16:'CLOAK',17:'TWO_HAND',19:'TABARD',20:'ROBE',21:'MAIN_HAND',22:'OFF_HAND'};
type CatalogReference={n?:string;ic?:number;q?:number;c?:number;sc?:number;inv?:number};
function catalogClassification(reference?:CatalogReference):ItemClassification|undefined{
 if(!Number.isSafeInteger(reference?.c)||!Number.isSafeInteger(reference?.sc))return;
 const classId=reference!.c!,subclassId=reference!.sc!;
 return {classId,subclassId,className:classNames[classId]??'其他',subclassName:classId===4?armorNames[subclassId]??'其他':classNames[classId]??'其他',inventoryType:inventoryNames[reference?.inv??-1],source:'forever'};
}
export function catalogItemFallback<T extends Pick<Listing,'itemId'|'name'|'english'|'icon'|'localized'> & Partial<Pick<Listing,'quality'|'classification'|'category'>>>(item:T,reference?:CatalogReference):T & Partial<Pick<Listing,'quality'|'classification'|'category'>>{
 const english=item.english||item.localized?.en?.name||reference?.n||'';
 const name=hasChineseName(item.localized?.['zh-TW']?.name)?item.localized!['zh-TW']!.name:hasChineseName(item.name)?item.name:craftedOutputName(item.itemId)??(english||`物品 #${item.itemId}`);
 const icon=item.icon||(Number.isSafeInteger(reference?.ic)&&reference!.ic!>0?`https://foreverdb.net/icons/${reference!.ic}.webp`:undefined);
 const localized=hasChineseName(name)&&!hasChineseName(item.localized?.['zh-TW']?.name)?{...item.localized,'zh-TW':{...item.localized?.['zh-TW'],name}}:item.localized;
 const classification=item.classification??catalogClassification(reference);
 const quality=item.quality??parseItemQuality(qualities[reference?.q??-1]);
 const category=item.category&&item.category!=='未分類'?item.category:classification?.subclassName??item.category;
 return supplementAuctionItem({...item,name,english,icon,localized,classification,quality,category});
}
export async function supplementCatalogSnapshot(snapshot:Snapshot|CompactSnapshot):Promise<Snapshot|CompactSnapshot>{
 const catalog=await loadGrowthCatalog();
 const reference=new Map((catalog?.items??[]).map(item=>[item.id,item]));
 const fill=(item:Listing)=>catalogItemFallback(item,reference.get(item.itemId));
 if('itemMetadata' in snapshot&&snapshot.itemMetadata){
  return {...snapshot,itemMetadata:Object.fromEntries(Object.entries(snapshot.itemMetadata).map(([id,item])=>[id,catalogItemFallback(item,reference.get(Number(id)))]))};
 }
 return {...snapshot,listings:snapshot.listings.map(fill),catalog:snapshot.catalog?.map(fill)};
}
