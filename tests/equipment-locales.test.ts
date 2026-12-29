import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {dungeonItemNames} from '../src/lib/dungeon-item-names';
import {buildGrowthItems,type GrowthCatalog} from '../src/lib/growth-catalog';
test('equipment reuses exact-ID translations for quest gear, ignores null names, and localizes dungeon routes',async()=>{
 const original=process.cwd(),directory=await mkdtemp(path.join(os.tmpdir(),'equipment-locales-'));
 try{
  process.chdir(directory);await mkdir('.data/multilang-cache',{recursive:true});await mkdir('.data/item-details',{recursive:true});
  await writeFile('.data/multilang-cache/forever-_data_wow_item_1.json',JSON.stringify({data:{id:1,name:null}}));
  await writeFile('.data/item-details/tw-zh-TW-1.json',JSON.stringify({id:1,name:'中文任務裝備'}));
  const catalog:GrowthCatalog={version:1,checkedAt:'test',build:'test',items:[{id:1,n:'English item',c:4,sc:1,inv:1,q:3,rl:1}],reputations:[],dungeons:[{id:209,n:"Zul’Farrak"}],stats:{},sources:{1:[{t:'quest',q:1,n:'Quest',fv:true}]}};
  assert.equal((await dungeonItemNames(catalog,[],'zh-TW',true)).get(1),'中文任務裝備');
  assert.equal((await dungeonItemNames(catalog,[],'en',true)).has(1),false);
  catalog.sources[1]=[{t:'drop',npc:1,inst:209,n:'Boss',fv:true}];
  assert.equal(buildGrowthItems(catalog,[],[],'zh-TW')[0].routes[0].name,'祖爾法拉克');
  assert.equal(buildGrowthItems(catalog,[],[],'en')[0].routes[0].name,"Zul’Farrak");
 }finally{process.chdir(original);await rm(directory,{recursive:true,force:true});}
});
