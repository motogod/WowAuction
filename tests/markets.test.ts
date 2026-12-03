import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classifyMarket,switchMarket,selectableMarkets,switchRegion,normalizeMarketId} from '../src/lib/markets';
import type {Market} from '../src/lib/model';
const ids=[110,111,112,113,114,115,116,117,118,119,120,121,123,124,125];
const markets=ids.map(id=>classifyMarket({id:`tw-house-${id}`,label:'legacy label',faction:'alliance'}));
test('house IDs classify PvP/PvE and each faction independently of API ruleset routes',()=>{
 for(const [id,type,faction] of [[110,'pvp','alliance'],[113,'pvp','horde'],[116,'pvp','neutral'],[111,'pve','alliance'],[114,'pve','horde'],[117,'pve','neutral']] as const){
 const m=markets.find(m=>m.id===`tw-house-${id}`)!;assert.equal(m.serverType,type);assert.equal(m.faction,faction);assert(!m.label.includes('#'));
 }
 const unknown=classifyMarket({id:'tw-house-999',label:'new',faction:'neutral'});assert.equal(unknown.serverType,'unknown');
});
test('switching server type preserves faction; switching faction preserves server type',()=>{
 for(const current of markets.filter(m=>m.serverType==='pvp'||m.serverType==='pve')){
 const next=switchMarket(markets,current,{serverType:current.serverType==='pvp'?'pve':'pvp'})!;
 assert.equal(next.faction,current.faction);assert.notEqual(next.id,current.id);
 for(const faction of ['alliance','horde','neutral'] as const){const target=switchMarket(markets,current,{faction})!;assert.equal(target.serverType,current.serverType);assert.equal(target.faction,faction);}
 }
});
test('Taiwan selector never exposes unsupported types, even when a legacy market was selected',()=>{
 const choices=selectableMarkets(markets,markets[0]);assert.equal(choices.length,6);
 for(const current of markets)assert(selectableMarkets(markets,current).every(m=>m.serverType==='pvp'||m.serverType==='pve'));
});
test('region switches reject legacy TW/KR roleplay markets while retaining supported types and factions',()=>{
 const all=['tw','us','eu','kr'].flatMap(region=>ids.map(id=>classifyMarket({id:`${region}-house-${id}`,label:'',faction:'alliance'})));
 for(const source of ['us','eu'])for(const target of ['tw','kr'] as const)for(const faction of ['alliance','horde','neutral'] as const){
  for(const serverType of ['rp','rppvp'] as const){const current=all.find(m=>m.id.startsWith(source+'-')&&m.serverType===serverType&&m.faction===faction)!;const next=switchRegion(all,current,target);assert.equal(next.serverType,'pvp');assert.equal(next.faction,faction);assert(next.id.startsWith(target+'-'));assert.deepEqual([...new Set(selectableMarkets(all,next).map(m=>m.serverType))],['pvp','pve']);}
  const current=all.find(m=>m.id.startsWith(source+'-')&&m.serverType==='pve'&&m.faction===faction)!;
  assert.equal(switchRegion(all,current,target).serverType,'pve');assert.equal(switchRegion([],current,target).serverType,'pve');assert.equal(switchRegion([],current,target).faction,faction);
 }
 const usRP=all.find(m=>m.id==='us-house-120')!;assert.equal(switchRegion(all,usRP,'eu').id,'eu-house-120');
});
test('old unsupported URLs/preferences normalize before displaying the selected market',()=>{
 assert.equal(normalizeMarketId('tw-house-120'),'tw-house-113');assert.equal(normalizeMarketId('kr-house-125'),'kr-house-116');assert.equal(normalizeMarketId('tw-house-114'),'tw-house-114');assert.equal(normalizeMarketId('us-house-119'),'us-house-119');assert.equal(normalizeMarketId(''),'');
});
