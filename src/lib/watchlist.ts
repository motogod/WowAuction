import type {Listing,Market,Snapshot,PriceAlertRule} from './model';
import {marketRows} from './market-rows';
import type {MarketRow} from './market-sort';
import {parseItemQuality} from './item-quality';
export const WATCHLIST_EVENT='wow-auction-watchlist-changed';
export const WATCHLIST_KEY='wow-auction-watchlist-v1';
// Saved metadata is only for identifying unavailable items; prices and stock are never persisted here.
export function watchMetadata(item:Listing):Listing{
 return {localized:item.localized,priceAlert:item.priceAlert,watchMarket:item.watchMarket,id:`watch-${item.itemId}`,itemId:item.itemId,name:item.name,english:item.english,category:item.category,icon:item.icon,quality:item.quality,classification:item.classification,nameSource:item.nameSource,quantity:0,unitPrice:null,bid:null};
}
export function parseWatchlist(raw:string|null):Listing[]{
 try{const data=JSON.parse(raw??'null');if(![1,2].includes(data?.version)||!Array.isArray(data.items))return [];
 const result=new Map<string,Listing>();
 for(const value of data.items){
 if(!Number.isSafeInteger(value?.itemId)||value.itemId<=0||typeof value.name!=='string'||!value.name.trim()||value.name.length>300)continue;
 const c=value.classification,classification=c&&Number.isInteger(c.classId)&&Number.isInteger(c.subclassId)&&typeof c.className==='string'&&typeof c.subclassName==='string'&&['forever','classic1x'].includes(c.source)?{classId:c.classId,subclassId:c.subclassId,className:c.className,subclassName:c.subclassName,source:c.source,inventoryType:typeof c.inventoryType==='string'?c.inventoryType:undefined}:null;
 let icon: string|undefined;try{if(typeof value.icon==='string'&&new URL(value.icon).protocol==='https:')icon=value.icon;}catch{}
 const m=value.watchMarket;
 const watchMarket:Market|undefined=m&&typeof m.id==='string'&&/^[a-z]{2}-house-\d+$/.test(m.id)&&typeof m.label==='string'&&['alliance','horde','neutral'].includes(m.faction)&&['pvp','pve','hardcore','rp','rppvp','unknown'].includes(m.serverType??'unknown')?{id:m.id,label:m.label,faction:m.faction,serverType:m.serverType}:undefined;
 const localized=typeof value.localized==='object'&&value.localized?Object.fromEntries(['zh-TW','en','ko'].flatMap(locale=>{const text=value.localized[locale];return typeof text?.name==='string'&&text.name.length<=300?[[locale,{name:text.name,category:typeof text.category==='string'?text.category:undefined}]]:[];})):undefined;
 const parsed=watchMetadata({localized,priceAlert:watchMarket?parsePriceAlert(value.priceAlert):undefined,watchMarket,itemId:value.itemId,name:value.name,english:typeof value.english==='string'?value.english:'',category:typeof value.category==='string'?value.category:'',icon,quality:parseItemQuality(value.quality),classification,id:'',quantity:0,unitPrice:null,bid:null});
 result.set(watchKey(parsed),parsed);
 }
 return [...result.values()];
 }catch{return [];}
}
export function watchKey(item:Pick<Listing,'itemId'|'watchMarket'>,market?:Market):string{return `${market?.id??item.watchMarket?.id??'unbound'}:${item.itemId}`;}
export function toggleWatched(items:Listing[],item:Listing,market?:Market):Listing[]{
 const scoped={...item,watchMarket:market??item.watchMarket},key=watchKey(scoped);
 return items.some(i=>watchKey(i)===key)?removeWatched(items,scoped):[...items,watchMetadata(scoped)];
}
/** Legacy records have no recoverable market; only bind them on an explicit user action. */
export function bindLegacyWatches(items:Listing[],market:Market):Listing[]{
 const result=new Map<string,Listing>();
 // Existing market-specific records (including alerts) win over a legacy duplicate.
 for(const item of [...items.filter(i=>!i.watchMarket),...items.filter(i=>i.watchMarket)]){const scoped=item.watchMarket?item:{...item,watchMarket:market};result.set(watchKey(scoped),scoped);}return [...result.values()];
}
export function scopedWatchRows(saved:Listing[],snapshots:Record<string,Snapshot>):MarketRow[]{
 const grouped=new Map<string,Map<number,MarketRow>>();
 for(const [id,snapshot] of Object.entries(snapshots))if(snapshot.marketId===id)grouped.set(id,new Map(marketRows(snapshot.listings,snapshot.catalog??[],true).map(row=>[row.item.itemId,row])));
 return saved.map(savedItem=>{
  const market=savedItem.watchMarket,source=market?snapshots[market.id]:undefined;
  const row=market?grouped.get(market.id)?.get(savedItem.itemId):undefined;
  return {...(row??{list:[],quantity:0,min:Infinity}),item:{...(row?.item??watchMetadata(savedItem)),watchMarket:market},source:source?.marketId===market?.id?source:undefined,scoped:true};
 });
}

export function parsePriceAlert(value:unknown):PriceAlertRule|undefined{
 if(!value||typeof value!=='object')return;
 const alert=value as Partial<PriceAlertRule>;
 if(!['below','above'].includes(alert.condition??'')||!Number.isSafeInteger(alert.price)||alert.price!<0||typeof alert.updatedAt!=='string'||!Number.isFinite(Date.parse(alert.updatedAt)))return;
 return {condition:alert.condition!,price:alert.price!,updatedAt:alert.updatedAt,...(typeof alert.createdAt==='string'&&Number.isFinite(Date.parse(alert.createdAt))?{createdAt:alert.createdAt}:{})};
}
export function priceFromUnits(gold:string,silver:string,copper:string):number|null{
 if(![gold,silver,copper].every(value=>/^\d+$/.test(value)))return null;
 const [g,s,c]=[gold,silver,copper].map(Number),total=g*10000+s*100+c;
 return s<=99&&c<=99&&Number.isSafeInteger(total)?total:null;
}
export function samePriceAlert(a:PriceAlertRule|undefined,b:PriceAlertRule|undefined):boolean{
 return !!a&&!!b&&a.condition===b.condition&&a.price===b.price;
}
export function saveWatchAlert(items:Listing[],item:Listing,market:Market,rule:PriceAlertRule,rearm=false):Listing[]{
 const alert=parsePriceAlert(rule);if(!alert)throw Error('提醒金額或條件不正確');
 const scoped=watchMetadata({...item,watchMarket:market}),key=watchKey(scoped),existing=items.find(i=>watchKey(i)===key);
 if(!rearm&&samePriceAlert(existing?.priceAlert,alert))return items;
 if(rearm&&existing?.priceAlert?.updatedAt===alert.updatedAt)alert.updatedAt=new Date(Math.max(Date.now(),Date.parse(alert.updatedAt)+1)).toISOString();
 if(existing?.priceAlert){if(existing.priceAlert.createdAt)alert.createdAt=existing.priceAlert.createdAt;else delete alert.createdAt;}
 return existing?items.map(i=>watchKey(i)===key?{...i,priceAlert:alert}:i):[...items,{...scoped,priceAlert:alert}];
}
export function cancelWatchAlert(items:Listing[],item:Listing):Listing[]{
 const key=watchKey(item);return items.map(i=>watchKey(i)===key?{...i,priceAlert:undefined}:i);
}
export function removeWatched(items:Listing[],item:Listing,confirmed=false):Listing[]{
 const key=watchKey(item),existing=items.find(i=>watchKey(i)===key);
 if(existing?.priceAlert&&!confirmed)return items;
 return items.filter(i=>watchKey(i)!==key);
}
