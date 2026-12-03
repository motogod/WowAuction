import {localizedItemFields,localizeBlizzard} from './locales';
import {parseClassification} from './item-categories';
import {parseItemQuality} from './item-quality';
import {hasChineseName,MISSING_CHINESE_NAME} from './item-name';
import {BlizzardError,createBlizzardClient} from './blizzard';
import type {ItemMetadata} from './storage';
type Client=Awaited<ReturnType<typeof createBlizzardClient>>;
export async function resolveItem(client:Client,id:number):Promise<ItemMetadata>{
 for(const version of ['forever','classic1x'] as const){
 try{
 const {data:raw}=await client.get(`/data/wow/item/${id}`,'static',null,version);
 const tw=localizeBlizzard(raw,'zh-TW');
 if(!hasChineseName(tw.name))continue;
 const localized=localizedItemFields(raw);
 let english=localized.en?.name??'';
 if(!english&&typeof raw.name!=='object')try{const {data:en}=await client.get(`/data/wow/item/${id}`,'static','en_US',version);english=typeof en.name==='string'?en.name:'';}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}
 let icon:string|null=null;
 try{const {data}=await client.get(`/data/wow/media/item/${id}`,'static','zh_TW',version);icon=data.assets?.find((a:{key:string})=>a.key==='icon')?.value??null;}catch(e){if(!(e instanceof BlizzardError&&e.status===404))throw e;}
 return {id,localized,classification:parseClassification(tw,version),classificationCheckedAt:new Date().toISOString(),quality:parseItemQuality(tw.quality?.type),qualityCheckedAt:new Date().toISOString(),name:tw.name,english,category:version==='forever'?(tw.item_subclass?.name??tw.item_class?.name??'未分類'):'未分類',icon,checkedAt:new Date().toISOString(),nameSource:version};
 }catch(e){if(e instanceof BlizzardError&&e.status===404)continue;throw e;}
 }
 return {id,name:MISSING_CHINESE_NAME,english:'',category:'未分類',icon:null,checkedAt:new Date().toISOString(),nameSource:'missing'};
}
