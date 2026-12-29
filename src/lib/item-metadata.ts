import {localizedItemFields,localizeBlizzard} from './locales';
import {parseClassification} from './item-categories';
import {parseItemQuality} from './item-quality';
import {hasChineseName,MISSING_CHINESE_NAME} from './item-name';
import {BlizzardError,createBlizzardClient} from './blizzard';
import type {ItemMetadata} from './storage';
type Client=Awaited<ReturnType<typeof createBlizzardClient>>;
export async function resolveItem(client:Client,id:number):Promise<ItemMetadata>{
 let result:ItemMetadata={id,name:MISSING_CHINESE_NAME,english:'',category:'未分類',icon:null,checkedAt:new Date().toISOString(),nameSource:'missing'};
 for(const version of ['forever','classic1x'] as const){
 let raw:any=null;
 try{({data:raw}=await client.get(`/data/wow/item/${id}`,'static',null,version));}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}
 // Item and media endpoints are independent, including when only English exists.
 if(!result.icon)try{const {data}=await client.get(`/data/wow/media/item/${id}`,'static','zh_TW',version);result.icon=data.assets?.find((a:{key:string})=>a.key==='icon')?.value??null;}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}
 if(!raw)continue;
 const localized=localizedItemFields(raw),tw=localizeBlizzard(raw,'zh-TW');
 let english=localized.en?.name??'';
 if(!english&&typeof raw.name==='string')try{const {data}=await client.get(`/data/wow/item/${id}`,'static','en_US',version);english=typeof data.name==='string'?data.name:'';}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}
 result={...result,localized:{...localized,...result.localized},english:result.english||english,quality:result.quality??parseItemQuality(raw.quality?.type),classification:result.classification??parseClassification(tw,version)};
 if(hasChineseName(tw.name))return {...result,name:tw.name,nameSource:version,category:version==='forever'?(tw.item_subclass?.name??tw.item_class?.name??'未分類'):'未分類',qualityCheckedAt:result.checkedAt,classificationCheckedAt:result.checkedAt};
 }
 return result;
}
/** Avoid erasing previously resolved data when an upstream record temporarily disappears. */
export function mergeItemMetadata(old:ItemMetadata|undefined,next:ItemMetadata):ItemMetadata{
 if(!old)return next;
 const keepName=hasChineseName(old.name)&&!hasChineseName(next.name);
 return {...next,name:keepName?old.name:next.name,nameSource:keepName?old.nameSource:next.nameSource,english:next.english||old.english,icon:next.icon||old.icon,localized:{...old.localized,...next.localized},quality:next.quality??old.quality,classification:next.classification??old.classification,category:next.category==='未分類'?old.category:next.category};
}
export function metadataNeedsRefresh(item:ItemMetadata|undefined,now=Date.now()):boolean{
 if(!item)return true;
 const incomplete=!hasChineseName(item.name)||!item.icon||!item.localized?.ko||!item.localized?.en;
 // Retry incomplete records daily; complete records weekly. Invalid timestamps retry immediately.
 const age=now-Date.parse(item.checkedAt);
 return !Number.isFinite(age)||age>=(incomplete?86400000:7*86400000);
}
