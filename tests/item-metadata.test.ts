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
