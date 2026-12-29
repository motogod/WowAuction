import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogItemFallback} from '../src/lib/auction-catalog-fallback';
import {metadataNeedsRefresh,mergeItemMetadata} from '../src/lib/item-metadata';
import type {ItemMetadata} from '../src/lib/storage';
test('catalog fills arbitrary missing identities, preserving Chinese metadata and prices',()=>{
 const row={itemId:999999,name:'中文名稱待補齊',english:'',icon:undefined,unitPrice:123,quantity:2};
 const result=catalogItemFallback(row,{n:'Catalog Item',ic:133057});
 assert.equal(result.name,'Catalog Item');assert.equal(result.icon,'https://foreverdb.net/icons/133057.webp');assert.equal(result.unitPrice,123);
 assert.equal(catalogItemFallback({...row,name:'官方名稱',icon:'official'},{n:'Catalog Item',ic:133057}).name,'官方名稱');
 assert.equal(catalogItemFallback(row).name,'物品 #999999');
});
test('missing names retry daily and temporary missing records preserve prior fields',()=>{
 const now=Date.now(),old:ItemMetadata={id:1,name:'正式名稱',english:'Official',category:'材料',icon:'official',checkedAt:new Date(now).toISOString(),nameSource:'forever',localized:{en:{name:'Official'},ko:{name:'이름'}}};
 assert.equal(metadataNeedsRefresh(old,now),false);
 const missing={...old,name:'中文名稱待補齊',icon:null,nameSource:'missing' as const};
 assert.equal(metadataNeedsRefresh(missing,now+86400000),true);
 assert.equal(metadataNeedsRefresh(missing,now+1000),false);
 const merged=mergeItemMetadata(old,{...missing,english:'',localized:{}});
 assert.equal(merged.name,old.name);assert.equal(merged.icon,old.icon);assert.equal(merged.english,old.english);assert.equal(merged.nameSource,'forever');
});
