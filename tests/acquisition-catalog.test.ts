import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogAcquisitionSources,visibleCatalogSources,type AcquisitionResult} from '../src/lib/acquisition';
import {buildRecipeList} from '../src/lib/recipe-list';
import type {GrowthCatalog} from '../src/lib/growth-catalog';
const ironStove=[{t:'drop',npc:9736,n:'Quartermaster Zigris',src:'forever',fv:true,seen:2}];
test('Iron Stove book has the same confirmed drop source for its card and dialog without a classic payload',()=>{
 const sources=catalogAcquisitionSources(ironStove,'zh-TW');
 assert.deepEqual(sources,[{kind:'drop',label:'怪物掉落',id:9736,name:'Quartermaster Zigris',confirmed:true,reference:false}]);
 const catalog:GrowthCatalog={version:1,checkedAt:'',build:'test',stats:{},items:[{id:273115,n:'Plans: Iron Stove',c:9,sc:5}],reputations:[],dungeons:[],sources:{273115:ironStove}};
 const book=buildRecipeList(null,catalog,[],'en').recipes[0];
 assert.deepEqual(book.sources.map(source=>source.label),visibleCatalogSources({status:'ready',data:null,catalogSources:sources}).map(source=>source.label));
});
test('confirmed records outrank classic duplicates; mixed-source rates are not promoted to Forever facts',()=>{
 const sources=catalogAcquisitionSources([{t:'drop',npc:1,n:'Classic',src:'classic',pct:100},{t:'drop',npc:1,n:'Confirmed',fv:true,src:'classic',rateSrc:'classic',pct:100},{t:'world',src:'classic'},{t:'craft',spell:1},{t:'drop',npc:-1,n:'Invalid'}],'en');
 assert.equal(sources.length,2);assert.equal(sources[0].name,'Confirmed');assert.equal(sources[0].confirmed,true);
 assert.equal('pct' in sources[0],false);assert.equal(sources[1].referenceLabel,'經典版參考');
});
test('vendors, objects and containers remain distinct; unknown inventory or creature attributes are not invented',()=>{
 const sources=catalogAcquisitionSources([{t:'vendor',npc:3,n:'Vendor',src:'forever',fv:true},{t:'object',obj:4,n:'Chest',src:'classic'},{t:'container',item:5,n:'Bag',names:{ko:'가방'},src:'classic'}],'ko');
 assert.deepEqual(sources.map(source=>source.kind),['vendor','object','container']);
 assert.equal(sources[2].name,'가방');assert.equal('stock' in sources[0],false);assert.equal('levelMin' in sources[0],false);
});
test('classic duplicates are hidden only when details exist, while confirmed evidence remains visible',()=>{
 const sources=catalogAcquisitionSources([{t:'drop',npc:1,n:'Mob',src:'classic'},{t:'drop',npc:2,n:'New Mob',fv:true},{t:'world',src:'classic'}],'en');
 const result:AcquisitionResult={status:'ready',data:{kind:'world_drop',reference:true,sourceCount:1,levelMin:1,levelMax:2,locations:[],creatures:[{id:1,name:'Mob',nameLocale:'en_US',levelMin:1,levelMax:2,rank:0,locations:[]}]},catalogSources:sources};
 assert.deepEqual(visibleCatalogSources(result).map(source=>source.id),[2]);
 assert.equal(visibleCatalogSources({...result,data:null}).length,3);
});
