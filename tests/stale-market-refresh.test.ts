import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isStaleMarket,StaleMarketRefreshGate,STALE_MARKET_AGE} from '../src/lib/stale-market-refresh';
import type {Snapshot} from '../src/lib/model';
const now=Date.parse('2026-12-18T10:00:00Z');
const snapshot=(patch:Partial<Snapshot>={}):Snapshot=>({mode:'live',marketId:'tw-house-110',updatedAt:new Date(now-STALE_MARKET_AGE-1).toISOString(),markets:[],listings:[],...patch});
test('refresh threshold matches the two hour warning and ignores demo or invalid timestamps',()=>{
 assert.equal(isStaleMarket(snapshot(),now),true);
 for(const data of [undefined,snapshot({mode:'demo'}),snapshot({updatedAt:null}),snapshot({updatedAt:'invalid'}),snapshot({updatedAt:new Date(now-STALE_MARKET_AGE).toISOString()}),snapshot({updatedAt:new Date(now+1000).toISOString()})])assert.equal(isStaleMarket(data,now),false);
});
test('rapid search and filter actions trigger once per market without looping on unchanged data',()=>{
 let time=now;const gate=new StaleMarketRefreshGate(()=>time);
 assert.equal(gate.request(snapshot()),true);assert.equal(gate.request(snapshot()),false);
 time+=59999;assert.equal(gate.request(snapshot()),false);time++;assert.equal(gate.request(snapshot()),true);
 assert.equal(gate.request(snapshot({marketId:'tw-house-113'})),true);
});
test('in-flight and fresh snapshots do not trigger or consume retry eligibility',()=>{
 const gate=new StaleMarketRefreshGate(()=>now);
 assert.equal(gate.request(snapshot(),true),false);assert.equal(gate.request(snapshot({updatedAt:new Date(now).toISOString()})),false);
 assert.equal(gate.request(snapshot()),true);
});
