import assert from 'node:assert/strict';
import {test} from 'node:test';
import {buildGrowthItems,type GrowthCatalog} from '../src/lib/growth-catalog';
import {growthEligible} from '../src/lib/growth';

test('quest-only equipment uses known class restrictions even when another quest source omits them',()=>{
 const item=(id:number,name:string)=>({id,n:name,q:4,il:62,rl:57,c:4,sc:3,inv:1,ic:133159,st:[[4,18]],ar:324});
 const catalog:GrowthCatalog={version:1,checkedAt:'',build:'',items:[item(20134,'Skyfury Helm'),item(20135,'Shared Helm')],reputations:[],dungeons:[],stats:{},sources:{
  '20134':[{t:'quest',q:97169,n:'Quest 97169',fv:true},{t:'quest',q:8258,n:'The Darkreaver Menace',cls:64}],
  '20135':[{t:'quest',q:90000,n:'Class quest',fv:true,cls:64},{t:'drop',npc:1,n:'World boss',fv:true}],
 }};
 const items=buildGrowthItems(catalog,[],[],'zh-TW');
 const skyfury=items.find(value=>value.id===20134)!;
 assert.equal(skyfury.classMask,64);
 assert.equal(growthEligible(skyfury,2,60,'head','alliance'),false);
 assert.equal(growthEligible(skyfury,7,60,'head','horde'),true);
 assert.equal(items.find(value=>value.id===20135)!.classMask,undefined);
});
