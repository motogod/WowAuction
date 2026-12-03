import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ALERT_MAX_AGE_MS,alertWasNotified,emptyAlertRuntime,evaluateAlerts,parseAlertRuntime,parseAlertTargets,type AlertQuote} from '../src/lib/in-app-alerts';
import type {Listing,Market,PriceAlertRule} from '../src/lib/model';
const now=Date.parse('2026-12-02T10:00:00Z');
const alliance:Market={id:'tw-house-110',label:'台服 PvP 聯盟',faction:'alliance',serverType:'pvp'};
const horde:Market={id:'tw-house-113',label:'台服 PvP 部落',faction:'horde',serverType:'pvp'};
const rule:PriceAlertRule={condition:'below',price:100,updatedAt:'2026-12-02T09:00:00Z'};
const item=(market=alliance,alert=rule):Listing=>({id:'1',itemId:1,name:'材料',english:'Material',category:'材料',quantity:0,unitPrice:null,bid:null,watchMarket:market,priceAlert:alert});
const quote=(price:number|null,extra:Partial<AlertQuote>={}):AlertQuote=>({marketId:alliance.id,itemId:1,price,quantity:1,sourceUpdatedAt:new Date(now-60000).toISOString(),capturedAt:new Date(now-30000).toISOString(),...extra});
test('already-matching alerts trigger once, including after reload and clearing the inbox',()=>{
 const first=evaluateAlerts([item()],[quote(99)],emptyAlertRuntime(),now);assert.equal(first.added.length,1);assert.equal(first.added[0].market.id,alliance.id);assert.equal(first.added[0].price,99);
 const restored=parseAlertRuntime(JSON.stringify(first.runtime));
 assert.equal(evaluateAlerts([item()],[quote(90)],restored,now).added.length,0);
 assert.equal(evaluateAlerts([item()],[quote(90)],{...restored,notices:[]},now).added.length,0);
});
test('leaving a condition re-arms it; reaching it again emits one new notice',()=>{
 const first=evaluateAlerts([item()],[quote(90)],emptyAlertRuntime(),now);
 const outside=evaluateAlerts([item()],[quote(110,{capturedAt:new Date(now).toISOString()})],first.runtime,now);
 assert.equal(outside.added.length,0);
 const again=evaluateAlerts([item()],[quote(80,{capturedAt:new Date(now+1000).toISOString()})],outside.runtime,now+1000);
 assert.equal(again.added.length,1);assert.equal(again.runtime.notices.length,2);
});
test('strict above/below rules use displayed copper amounts and do not trigger at equality',()=>{
 assert.equal(evaluateAlerts([item()],[quote(100)],emptyAlertRuntime(),now).added.length,0);
 const above=item(alliance,{...rule,condition:'above'});
 assert.equal(evaluateAlerts([above],[quote(101)],emptyAlertRuntime(),now).added.length,1);
 assert.equal(evaluateAlerts([above],[quote(99)],emptyAlertRuntime(),now).added.length,0);
 assert.equal(evaluateAlerts([item()],[quote(99.9)],emptyAlertRuntime(),now).added.length,0);
 assert.equal(evaluateAlerts([item()],[quote(0)],emptyAlertRuntime(),now).added.length,1);
});
test('market identity is isolated even for the same item; missing prices do not re-arm',()=>{
 const rules=[item(),item(horde)],first=evaluateAlerts(rules,[quote(99),quote(200,{marketId:horde.id})],emptyAlertRuntime(),now);
 assert.equal(first.added.length,1);assert.equal(first.added[0].market.faction,'alliance');
 const missing=evaluateAlerts(rules,[quote(null,{quantity:0})],first.runtime,now);
 assert.equal(evaluateAlerts(rules,[quote(90)],missing.runtime,now).added.length,0);
});
test('stale, failed, empty, future and out-of-order data cannot produce or re-arm a notification',()=>{
 for(const invalid of [quote(null),quote(90,{quantity:0}),quote(NaN),quote(Infinity),quote(-1),quote(90,{sourceUpdatedAt:null}),quote(90,{capturedAt:null}),quote(90,{sourceUpdatedAt:new Date(now-ALERT_MAX_AGE_MS-1).toISOString()}),quote(90,{sourceUpdatedAt:new Date(now+10*60000).toISOString()})])assert.equal(evaluateAlerts([item()],[invalid],emptyAlertRuntime(),now).added.length,0);
 const first=evaluateAlerts([item()],[quote(90)],emptyAlertRuntime(),now);
 const old=evaluateAlerts([item()],[quote(110,{capturedAt:new Date(now-120000).toISOString()})],first.runtime,now);
 assert.equal(evaluateAlerts([item()],[quote(90)],old.runtime,now).added.length,0);
});
test('editing a rule creates a new evaluation; cancelling it prunes its latch but keeps history',()=>{
 const first=evaluateAlerts([item()],[quote(90)],emptyAlertRuntime(),now);
 const edited=item(alliance,{...rule,price:110,updatedAt:new Date(now).toISOString()});
 assert.equal(evaluateAlerts([edited],[quote(90)],first.runtime,now).added.length,1);
 const cancelled=evaluateAlerts([],[],first.runtime,now);assert.deepEqual(cancelled.runtime.states,{});assert.equal(cancelled.runtime.notices.length,1);
});
test('corrupt runtime and malformed API targets are rejected without evaluating prices',()=>{
 for(const raw of [null,'broken','{}','{"version":2}'])assert.deepEqual(parseAlertRuntime(raw),emptyAlertRuntime());
 assert.equal(parseAlertTargets({targets:[{marketId:alliance.id,itemId:-1}]}),null);
 assert.equal(parseAlertTargets({targets:[{marketId:'https://evil.test',itemId:1}]}),null);
 assert.equal(parseAlertTargets({targets:Array.from({length:201},()=>({marketId:alliance.id,itemId:1}))}),null);
 assert.deepEqual(parseAlertTargets({targets:[{marketId:alliance.id,itemId:1},{marketId:alliance.id,itemId:1}]}),[{marketId:alliance.id,itemId:1}]);
});

test('only the newest three notices survive incoming alerts and reload without resetting latches',()=>{
 let runtime=emptyAlertRuntime();
 for(let i=0;i<4;i++){
  const changed=item(alliance,{...rule,updatedAt:new Date(now+i*1000).toISOString()});
  runtime=evaluateAlerts([changed],[quote(80,{capturedAt:new Date(now+i*1000).toISOString()})],runtime,now+i*1000).runtime;
 }
 assert.equal(runtime.notices.length,3);assert.equal(runtime.notices[0].rule.updatedAt,new Date(now+3000).toISOString());assert.equal(runtime.notices[2].rule.updatedAt,new Date(now+1000).toISOString());
 const restored=parseAlertRuntime(JSON.stringify(runtime));assert.equal(restored.notices.length,3);assert.deepEqual(restored.states,runtime.states);
});

test('notified indicator persists when price leaves the condition and resets for edited rules',()=>{
 const first=evaluateAlerts([item()],[quote(90)],emptyAlertRuntime(),now);
 const key=`${alliance.id}:1`;
 assert.equal(alertWasNotified(first.runtime.states,key,rule),true);
 const outside=evaluateAlerts([item()],[quote(110,{capturedAt:new Date(now+1000).toISOString()})],first.runtime,now+1000);
 const restored=parseAlertRuntime(JSON.stringify({...outside.runtime,notices:[]}));
 assert.equal(restored.states[key].matched,false);assert.equal(alertWasNotified(restored.states,key,rule),true);
 assert.equal(alertWasNotified(restored.states,key,{...rule,updatedAt:new Date(now+2000).toISOString()}),false);
 assert.equal(alertWasNotified(restored.states,'tw-house-113:1',rule),false);
});
