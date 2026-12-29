import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveItem} from '../src/lib/item-metadata';
import {BlizzardError} from '../src/lib/blizzard';
test('missing Forever names use official Classic identity without importing Classic equipment category',async()=>{
 const versions:string[]=[];
 const client:Parameters<typeof resolveItem>[0]={region:'tw',async get(path,_kind,locale,version='forever'){
 versions.push(version);if(version==='forever')throw new BlizzardError(404,path);
 return {modified:null,data:path.includes('/media/')?{assets:[]}:{name:locale==='en_US'?'Taran Icebreaker':'碎冰者',item_subclass:{name:'單手錘'},quality:{type:'EPIC'}}};
 }};
 const item=await resolveItem(client,2915);
 assert.equal(item.name,'碎冰者');assert.equal(item.english,'Taran Icebreaker');assert.equal(item.nameSource,'classic1x');assert.equal(item.category,'未分類');assert.equal(item.quality,'EPIC');assert.equal(versions[0],'forever');
});
test('null Forever names fall back, but transient errors do not become cached missing items',async()=>{
 const client:Parameters<typeof resolveItem>[0]={region:'tw',async get(path,_kind,_locale,version='forever'){if(version==='forever')return {modified:null,data:{name:null}};throw new BlizzardError(404,path);}};
 assert.equal((await resolveItem(client,2915)).nameSource,'missing');
 client.get=async path=>{throw new BlizzardError(500,path);};await assert.rejects(resolveItem(client,2915),e=>e instanceof BlizzardError&&e.status===500);
});
test('missing English translation does not replace a valid Forever name with a Classic name',async()=>{
 const client:Parameters<typeof resolveItem>[0]={region:'tw',async get(path,_kind,locale,version='forever'){
 assert.equal(version,'forever');if(locale==='en_US'||path.includes('/media/'))throw new BlizzardError(404,path);
 return {modified:null,data:{name:'永恆名稱',item_subclass:{name:'雙手錘'}}};
 }};
 const item=await resolveItem(client,2915);assert.equal(item.name,'永恆名稱');assert.equal(item.nameSource,'forever');assert.equal(item.english,'');
});
test('missing item endpoint still preserves independently available official media',async()=>{
 const client:Parameters<typeof resolveItem>[0]={region:'tw',async get(path){
 if(path.includes('/media/'))return {modified:null,data:{assets:[{key:'icon',value:'https://render.worldofwarcraft.com/forever-tw/icons/56/133047.jpg'}]}};
 throw new BlizzardError(404,path);
 }};
 const item=await resolveItem(client,278991);
 assert.equal(item.nameSource,'missing');assert.equal(item.icon,'https://render.worldofwarcraft.com/forever-tw/icons/56/133047.jpg');
});
test('English-only items retain their translations, quality and independent icon',async()=>{
 const client:Parameters<typeof resolveItem>[0]={region:'tw',async get(path,_kind,_locale,version){
 if(version==='classic1x')throw new BlizzardError(404,path);
 return {modified:null,data:path.includes('/media/')?{assets:[{key:'icon',value:'https://example.com/item.jpg'}]}:{name:{en_US:'New Item'},quality:{type:'RARE'},item_class:{id:7,name:'商品'},item_subclass:{id:1,name:'零件'}}};
 }};
 const item=await resolveItem(client,999999);assert.equal(item.english,'New Item');assert.equal(item.localized?.en?.name,'New Item');assert.equal(item.quality,'RARE');assert.equal(item.icon,'https://example.com/item.jpg');assert.equal(item.nameSource,'missing');
});
