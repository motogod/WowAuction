import assert from 'node:assert/strict';
import {test} from 'node:test';
import {catalogItemFallback} from '../src/lib/auction-catalog-fallback';
import {craftingItemDetailFromCatalog} from '../src/lib/crafting-item-detail-fallback';
import type {GrowthCatalog} from '../src/lib/growth-catalog';

test('recipe output identity supplies a missing Chinese auction name and partial item details',()=>{
 const item={itemId:273940,name:'Demonheart Leggings',english:'Demonheart Leggings',icon:undefined,localized:{'zh-TW':{name:'Demonheart Leggings'}}};
 const listing=catalogItemFallback(item,{n:'Demonheart Leggings',ic:7583602,q:4,c:4,sc:1,inv:7});
 assert.equal(listing.name,'惡魔之心護腿');
 assert.equal(listing.localized['zh-TW'].name,'惡魔之心護腿');
 assert.equal(listing.quality,'EPIC');
 assert.equal(listing.category,'布甲');
 assert.deepEqual([listing.classification?.classId,listing.classification?.subclassId,listing.classification?.inventoryType],[4,1,'LEGS']);
 const official=catalogItemFallback({...item,name:'官方譯名',quality:'RARE' as const,category:'官方分類'}, {n:'Demonheart Leggings',q:4,c:4,sc:1,inv:7});
 assert.equal(official.quality,'RARE');
 assert.equal(official.category,'官方分類');
 const catalog:GrowthCatalog={version:1,checkedAt:'2026-12-08',build:'',items:[{id:273940,n:'Demonheart Leggings',q:4,il:60,rl:60,c:4,sc:1,inv:7,ic:7583602,st:[[7,16],[5,19]],ar:81,sell:28958}],reputations:[],dungeons:[],stats:{'7':'Stamina','5':'Intellect'},sources:{}};
 const detail=craftingItemDetailFromCatalog(273940,'zh-TW',catalog);
 assert.equal(detail?.name,'惡魔之心護腿');
 assert.equal(detail?.partial,'recipe');
 assert.deepEqual(detail?.lines.map(line=>line.text),['護甲 81','+16 耐力','+19 智力']);
 assert.equal(craftingItemDetailFromCatalog(273941,'zh-TW',catalog),undefined);
});
