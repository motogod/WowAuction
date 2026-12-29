import {craftedOutputName} from './crafting-output-reference';
import {loadGrowthCatalog,type GrowthCatalog} from './growth-catalog';
import {growthStats} from './growth';
import type {ItemDetail} from './item-detail';
import type {Locale} from './locales';

const qualities=['POOR','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','ARTIFACT','HEIRLOOM'] as const;
const armorNames:Record<number,[string,string]>={1:['布甲','Cloth'],2:['皮甲','Leather'],3:['鎖甲','Mail'],4:['鎧甲','Plate']};
const slotNames:Record<number,[string,string]>={1:['頭部','Head'],3:['肩部','Shoulder'],5:['胸部','Chest'],6:['腰部','Waist'],7:['腿部','Legs'],8:['腳部','Feet'],9:['手腕','Wrist'],10:['手部','Hands'],16:['背部','Back']};

/** Use only fields present in the official catalog and the exact recipe output. */
export function craftingItemDetailFromCatalog(id:number,locale:Locale,catalog:GrowthCatalog|null):ItemDetail|undefined{
 const translated=craftedOutputName(id);
 if(!translated)return;
 const item=catalog?.items.find(row=>row.id===id);
 if(!item||typeof item.n!=='string')return;
 const chinese=locale==='zh-TW',name=chinese?translated:item.n;
 const lines:ItemDetail['lines']=[];
 if(Number.isFinite(item.ar)&&item.ar>0)lines.push({text:chinese?`護甲 ${item.ar}`:`${item.ar} Armor`,kind:'normal'});
 for(const stat of item.st??[]){
  if(!Array.isArray(stat)||!Number.isFinite(stat[0])||!Number.isFinite(stat[1]))continue;
  const label=chinese?growthStats[stat[0]]:catalog?.stats[String(stat[0])];
  if(label)lines.push({text:`+${stat[1]} ${label}`,kind:'normal'});
 }
 const quality=Number.isInteger(item.q)&&item.q>=0&&item.q<qualities.length?qualities[item.q]:null;
 const category=item.c===4?armorNames[item.sc]?.[chinese?0:1]??'':'';
 return {id,name,quality,icon:item.ic?`https://foreverdb.net/icons/${item.ic}.webp`:null,source:'forever',partial:'recipe',checkedAt:catalog?.checkedAt??'',level:Number.isFinite(item.il)?item.il:null,requiredLevel:Number.isFinite(item.rl)?item.rl:null,category,slot:slotNames[item.inv]?.[chinese?0:1]??'',binding:'',lines,sellPrice:Number.isFinite(item.sell)?item.sell:null,itemSet:null};
}
export async function craftingItemDetailFallback(id:number,locale:Locale):Promise<ItemDetail|undefined>{
 return craftingItemDetailFromCatalog(id,locale,await loadGrowthCatalog());
}
