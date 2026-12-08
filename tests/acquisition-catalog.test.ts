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
test('name-only classic object clues merge into the identified object, preserving confirmed evidence',()=>{
 const sources=catalogAcquisitionSources([{t:'object',obj:176589,n:'Black Lotus',fv:true},{t:'object',n:' Black Lotus ',src:'classic'},{t:'drop',npc:11447,n:'Mushgog',src:'classic'}],'zh-TW');
 assert.equal(sources.filter(source=>source.kind==='object').length,1);
 assert.equal(sources[0].id,176589);assert.equal(sources[0].confirmed,true);
 const reverse=catalogAcquisitionSources([{t:'object',n:'Chest',fv:true},{t:'object',obj:1,n:'Chest',src:'classic'}],'en');
 assert.equal(reverse.length,1);assert.equal(reverse[0].confirmed,true);assert.equal(reverse[0].reference,false);
});
test('ambiguous named objects and different source kinds are not collapsed',()=>{
 const sources=catalogAcquisitionSources([{t:'object',obj:1,n:'Chest'},{t:'object',obj:2,n:'Chest'},{t:'object',n:'Chest'},{t:'container',item:1,n:'Chest'}],'en');
 assert.equal(sources.length,4);
});
test('display suppresses unresolved placeholders and repeated localized object names without discarding ID evidence',async()=>{
 const {catalogSourcesForDisplay}=await import('../src/lib/acquisition');
 const sources=catalogAcquisitionSources([
  {t:'object',obj:1,n:'an object',fv:true},
  {t:'object',obj:2,n:'阿薩斯之淚',src:'classic'},
  {t:'object',obj:3,n:'阿薩斯之淚',fv:true},
  {t:'object',obj:4},
  {t:'container',item:5,n:'Scum Covered Bag',src:'classic'},
  {t:'world',src:'classic'},
 ],'zh-TW');
 const displayed=catalogSourcesForDisplay(sources);
 assert.equal(sources.filter(s=>s.name==='阿薩斯之淚').length,2);
 assert.equal(displayed.filter(s=>s.kind==='object').length,1);
 assert.equal(displayed[0].name,'阿薩斯之淚');assert.equal(displayed[0].confirmed,true);
 assert(displayed.some(s=>s.name==='Scum Covered Bag'));assert(displayed.some(s=>s.kind==='world'));
});
