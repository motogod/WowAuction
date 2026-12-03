import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindLegacyWatches,cancelWatchAlert,parsePriceAlert,parseWatchlist,priceFromUnits,removeWatched,saveWatchAlert,samePriceAlert,toggleWatched,watchKey} from '../src/lib/watchlist';
import type {Listing,Market,PriceAlertRule} from '../src/lib/model';
const alliance:Market={id:'tw-house-110',label:'台服 PvP 聯盟',faction:'alliance',serverType:'pvp'};
const horde:Market={id:'tw-house-113',label:'台服 PvP 部落',faction:'horde',serverType:'pvp'};
const item:Listing={id:'123',itemId:123,name:'材料',english:'Material',category:'材料',quantity:20,unitPrice:50000,bid:null};
const rule:PriceAlertRule={condition:'below',price:40000,updatedAt:'2026-12-02T00:00:00Z'};
test('saving an alert automatically follows the exact market and persists after reopening',()=>{
 const saved=saveWatchAlert([],item,alliance,rule);
 assert.equal(saved.length,1);assert.equal(saved[0].watchMarket?.id,alliance.id);assert.deepEqual(saved[0].priceAlert,rule);
 assert.equal(saved[0].quantity,0);assert.equal(saved[0].unitPrice,null);
 const restored=parseWatchlist(JSON.stringify({version:2,items:saved}));
 assert.deepEqual(restored[0].priceAlert,rule);assert.equal(watchKey(restored[0]),`${alliance.id}:123`);
});
test('editing an alert does not duplicate a watch or change another market rule',()=>{
 let saved=saveWatchAlert([],item,alliance,rule);saved=saveWatchAlert(saved,item,horde,{...rule,price:60000});
 saved=saveWatchAlert(saved,item,alliance,{...rule,condition:'above',price:80000});
 assert.equal(saved.length,2);assert.equal(saved[0].priceAlert?.price,80000);assert.equal(saved[0].priceAlert?.condition,'above');assert.equal(saved[1].priceAlert?.price,60000);
});
test('cancelling an alert preserves its watch; removing an active-alert watch needs confirmation',()=>{
 const saved=saveWatchAlert([],item,alliance,rule),watched=saved[0];
 assert.deepEqual(removeWatched(saved,watched),saved);
 assert.deepEqual(toggleWatched(saved,item,alliance),saved);
 assert.deepEqual(removeWatched(saved,watched,true),[]);
 const cancelled=cancelWatchAlert(saved,watched);assert.equal(cancelled.length,1);assert.equal(cancelled[0].watchMarket?.id,alliance.id);assert.equal(cancelled[0].priceAlert,undefined);
 assert.equal(removeWatched(cancelled,watched).length,0);
});
test('cancelling one market does not affect the other market and re-saving does not duplicate',()=>{
 const saved=saveWatchAlert(saveWatchAlert([],item,alliance,rule),item,horde,rule);
 const cancelled=cancelWatchAlert(saved,saved[0]);assert.equal(cancelled[1].priceAlert?.price,rule.price);
 const reenabled=saveWatchAlert(cancelled,item,alliance,rule);assert.equal(reenabled.length,2);assert.deepEqual(reenabled[0].priceAlert,rule);
});
test('alert amounts are safe whole copper values with valid silver/copper ranges',()=>{
 assert.equal(priceFromUnits('12','34','56'),123456);assert.equal(priceFromUnits('0','0','0'),0);
 for(const values of [['1','100','0'],['1','0','100'],['-1','0','0'],['1.5','0','0'],['','0','0'],['9007199254740991','0','0'],['NaN','0','0']])assert.equal(priceFromUnits(...values as [string,string,string]),null);
 for(const bad of [null,{}, {...rule,condition:'bad'},{...rule,price:-1},{...rule,price:1.2},{...rule,price:Number.MAX_SAFE_INTEGER+1},{...rule,updatedAt:'invalid'}])assert.equal(parsePriceAlert(bad),undefined);
 assert.throws(()=>saveWatchAlert([],item,alliance,{...rule,price:-1}));
});
test('corrupt stored alerts are discarded without dropping valid watches',()=>{
 const parsed=parseWatchlist(JSON.stringify({version:2,items:[{...item,watchMarket:alliance,priceAlert:{...rule,price:-1}}]}));
 assert.equal(parsed.length,1);assert.equal(parsed[0].priceAlert,undefined);
});

test('binding a legacy duplicate cannot overwrite an existing market alert',()=>{
 const saved=saveWatchAlert([],item,alliance,rule);
 const bound=bindLegacyWatches([...saved,item],alliance);
 assert.equal(bound.length,1);assert.deepEqual(bound[0].priceAlert,rule);
});

test('unchanged alert saves are no-ops even with a different timestamp',()=>{
 const saved=saveWatchAlert([],item,alliance,rule);
 const unchanged={...rule,updatedAt:'2026-12-02T01:00:00Z'};
 assert.equal(samePriceAlert(rule,unchanged),true);
 assert.equal(saveWatchAlert(saved,item,alliance,unchanged),saved);
 assert.equal(saved[0].priceAlert?.updatedAt,rule.updatedAt);
 assert.equal(samePriceAlert(rule,{...rule,condition:'above'}),false);
 assert.equal(samePriceAlert(rule,{...rule,price:rule.price+1}),false);
 assert.equal(samePriceAlert(undefined,rule),false);
 assert.notEqual(saveWatchAlert(saved,item,alliance,{...rule,price:rule.price+1}),saved);
});
test('reminder creation time survives edits and reloads; legacy rules are not assigned invented dates',()=>{
 const createdAt='2026-12-03T01:00:00Z';
 let saved=saveWatchAlert([],item,alliance,{...rule,createdAt});
 saved=saveWatchAlert(saved,item,alliance,{...rule,price:50000,updatedAt:'2026-12-03T02:00:00Z',createdAt:'2026-12-03T02:00:00Z'});
 const restored=parseWatchlist(JSON.stringify({version:2,items:saved}));
 assert.equal(restored[0].priceAlert?.createdAt,createdAt);assert.equal(restored[0].priceAlert?.updatedAt,'2026-12-03T02:00:00Z');
 const legacy=saveWatchAlert([],item,alliance,rule);
 const edited=saveWatchAlert(legacy,item,alliance,{...rule,price:50000,createdAt});assert.equal(edited[0].priceAlert?.createdAt,undefined);
});
test('explicit re-save re-arms an unchanged notified reminder while preserving its creation time',()=>{
 const createdAt='2026-12-03T01:00:00Z',original={...rule,createdAt};
 const saved=saveWatchAlert([],item,alliance,original);
 const rearmed=saveWatchAlert(saved,item,alliance,original,true);
 assert.notEqual(rearmed,saved);assert.notEqual(rearmed[0].priceAlert?.updatedAt,original.updatedAt);
 assert.equal(rearmed[0].priceAlert?.price,original.price);assert.equal(rearmed[0].priceAlert?.condition,original.condition);assert.equal(rearmed[0].priceAlert?.createdAt,createdAt);
 assert.equal(saveWatchAlert(saved,item,alliance,original),saved);
});
