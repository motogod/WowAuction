import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareMarketRows,nextMarketSort,type MarketRow,type SortKey} from '../src/lib/market-sort';
import type {TradePeriod} from '../src/lib/model';
const row=(id:number,min:number,quantity:number,count:number):MarketRow=>{const item={id:String(id),itemId:id,name:`商品${id}`,english:'',category:'礦石',quantity,unitPrice:min,bid:null};return {item,min,quantity,list:Array.from({length:count},()=>item)};};
const rows=[row(1,100,30,2),row(2,300,10,4),row(3,200,20,1),row(4,Infinity,0,3)];
const period=(itemId:number,avgUnitPrice:number):TradePeriod=>({marketId:'tw-house-110',itemId,auctionType:'commodity',windowStart:'2026-11-30T01:00:00Z',windowEnd:'2026-11-30T02:00:00Z',quantity:1,value:avgUnitPrice,avgUnitPrice,minUnitPrice:avgUnitPrice,maxUnitPrice:avgUnitPrice,quantityDecreaseUnits:0,algorithm:'test'});
const estimates={'1':period(1,40),'2':period(2,20),'3':period(3,0)};
test('numeric columns toggle descending first and ascending second; switching columns starts descending',()=>{
 const first=nextMarketSort(null,'price');assert.equal(first.direction,'desc');
 const second=nextMarketSort(first,'price');assert.equal(second.direction,'asc');
 assert.equal(nextMarketSort(second,'price').direction,'desc');assert.deepEqual(nextMarketSort(first,'quantity'),{key:'quantity',direction:'desc'});
});
test('all numeric columns sort their displayed values',()=>{
 const expected:Record<SortKey,number[]>={price:[2,3,1,4],estimate:[1,2,3,4],lastTrade:[1,2,3,4],quantity:[1,3,2,4],listings:[2,4,1,3]};
 for(const key of Object.keys(expected) as SortKey[]){const desc=[...rows].sort((a,b)=>compareMarketRows(a,b,{key,direction:'desc'},estimates));assert.deepEqual(desc.map(r=>r.item.itemId),expected[key]);}
});
test('missing prices always remain last, and zero is a valid estimate',()=>{
 for(const key of ['price','estimate'] as const){const asc=[...rows].sort((a,b)=>compareMarketRows(a,b,{key,direction:'asc'},estimates));assert.equal(asc.at(-1)?.item.itemId,4);}
 assert.equal([...rows].sort((a,b)=>compareMarketRows(a,b,{key:'estimate',direction:'asc'},estimates))[0].item.itemId,3);
});

test('last inferred trade sorts by interval time, with missing records last in either direction',()=>{
 const records={...estimates,'1':{...estimates['1'],windowEnd:'2026-11-30T03:00:00Z'},'3':{...estimates['3'],windowEnd:'2026-11-30T01:00:00Z'}};
 for(const direction of ['asc','desc'] as const){assert.deepEqual([...rows].sort((a,b)=>compareMarketRows(a,b,{key:'lastTrade',direction},records)).map(r=>r.item.itemId),direction==='desc'?[1,2,3,4]:[3,2,1,4]);}
});

test('average column sorts rolling averages independently of latest-period prices',()=>{
 const averages={'1':{...estimates['1'],avgUnitPrice:10},'2':{...estimates['2'],avgUnitPrice:90}};
 assert.deepEqual([...rows].sort((a,b)=>compareMarketRows(a,b,{key:'estimate',direction:'desc'},estimates,averages)).map(r=>r.item.itemId),[2,1,3,4]);
 assert.deepEqual([...rows].sort((a,b)=>compareMarketRows(a,b,{key:'estimate',direction:'desc'},estimates,{})).map(r=>r.item.itemId),[1,2,3,4]);
});

test('mixed-market watch rows sort their own averages and latest periods without selector fallback',()=>{
 const a={...row(1,100,1,1),scoped:true,source:{mode:'live' as const,marketId:'tw-house-110',updatedAt:null,markets:[],listings:[],averages24h:{1:{...estimates['1'],avgUnitPrice:20}},estimates:{1:{...estimates['1'],windowEnd:'2026-12-01T01:00:00Z'}}}};
 const b={...row(1,100,1,1),scoped:true,source:{...a.source,marketId:'tw-house-113',averages24h:{1:{...estimates['1'],avgUnitPrice:90}},estimates:{1:{...estimates['1'],windowEnd:'2026-12-01T02:00:00Z'}}}};
 for(const key of ['estimate','lastTrade'] as const)assert.equal([a,b].sort((x,y)=>compareMarketRows(x,y,{key,direction:'desc'},estimates))[0],b);
 const missing={...a,source:undefined};
 assert.equal([missing,b].sort((x,y)=>compareMarketRows(x,y,{key:'estimate',direction:'desc'},estimates))[1],missing);
});
