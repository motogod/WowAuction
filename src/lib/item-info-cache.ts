import type {Locale} from './locales';
import type {QuestDetail} from './quest-detail';
import type {ItemDetail} from './item-detail';
import type {AcquisitionResult} from './acquisition';
import type {CraftRecipe} from './crafting';
export type CraftingInfo={status:'ready'|'unavailable';recipes:CraftRecipe[];usedIn:CraftRecipe[]};
export function createInfoCache<T>(fetcher:(id:number)=>Promise<T>,ttl=3600000){
 const saved=new Map<number,{value:T;at:number}>(),pending=new Map<number,Promise<T>>();
 const listeners=new Map<number,Set<(value:T)=>void>>();
 const subscribe=(id:number,listener:(value:T)=>void)=>{const group=listeners.get(id)??new Set();group.add(listener);listeners.set(id,group);return()=>{group.delete(listener);if(!group.size)listeners.delete(id);};};
 const peek=(id:number)=>{const entry=saved.get(id);return entry&&Date.now()-entry.at<ttl?entry.value:undefined;};
 const get=(id:number):Promise<T>=>{const cached=peek(id);if(cached!==undefined)return Promise.resolve(cached);const active=pending.get(id);if(active)return active;
 const task=fetcher(id).then(value=>{saved.delete(id);saved.set(id,{value,at:Date.now()});while(saved.size>150)saved.delete(saved.keys().next().value!);for(const listener of listeners.get(id)??[])listener(value);return value;}).finally(()=>pending.delete(id));pending.set(id,task);return task;};
 return {peek,get,subscribe};
}
async function read<T>(url:string):Promise<T>{const response=await fetch(url);const data=await response.json();if(!response.ok)throw Error(data.error??'資料暫時無法載入。');return data;}
function localeCache<T>(url:(id:number)=>string,ttl?:number){
 const caches=new Map<Locale,ReturnType<typeof createInfoCache<T>>>();
 const cache=(locale:Locale)=>{let found=caches.get(locale);if(!found){found=createInfoCache(id=>read<T>(`${url(id)}${url(id).includes('?')?'&':'?'}locale=${locale}`),ttl);caches.set(locale,found);}return found;};
 return {subscribe:(id:number,locale:Locale,listener:(value:T)=>void)=>cache(locale).subscribe(id,listener),get:(id:number,locale:Locale='zh-TW')=>cache(locale).get(id),peek:(id:number,locale:Locale='zh-TW')=>cache(locale).peek(id)};
}
export const itemDetails=localeCache<ItemDetail>(id=>`/api/items/${id}?v=forever-catalog-overlay-v2`);
export const itemCrafting=localeCache<CraftingInfo>(id=>`/api/items/${id}/crafting?v=alchemy-20261211-proxy`,300000);
export const itemSources=localeCache<AcquisitionResult>(id=>`/api/items/${id}/sources?v=reward-locales-20261216`,300000);
export function prefetchItemInfo(id:number,locale:Locale='zh-TW'){void Promise.allSettled([itemDetails.get(id,locale),itemCrafting.get(id,locale),itemSources.get(id,locale)]);}

export const questDetails=localeCache<QuestDetail>(id=>`/api/quests/${id}?v=items-v3`,300000);
