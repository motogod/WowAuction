import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateDemoSeries,DEMO_START,DEMO_END,aggregateDaily,movingAverages,type PricePoint} from '../src/lib/price-series';
test('synthetic period includes all 32 Taipei calendar days and is reproducible per market/item',()=>{
 const points=generateDemoSeries('tw-house-110',2770,1000,20);assert.equal(points.length,768);assert.equal(points[0].time,Date.parse('2026-10-28T16:00:00Z'));assert.equal(points.at(-1)!.time,DEMO_END-3600000);
 assert.deepEqual(points,generateDemoSeries('tw-house-110',2770,1000,20));assert.notDeepEqual(points,generateDemoSeries('tw-house-111',2770,1000,20));
 assert(points.every(p=>p.price!>0&&p.quantity>0&&p.low!<=p.price!&&p.high!>=p.price!&&p.value===p.price!*p.quantity));assert.equal(aggregateDaily(points).length,32);
});
test('daily prices are quantity-weighted and Taipei midnight defines the boundary',()=>{
 const point=(time:number,price:number,quantity:number):PricePoint=>({time,price,quantity,value:price*quantity,low:price,high:price});
 const daily=aggregateDaily([point(DEMO_START,100,1),point(DEMO_START+3600000,200,3),point(DEMO_START+86400000,300,1)]);
 assert.equal(daily.length,2);assert.equal(daily[0].price,175);assert.equal(daily[0].time,DEMO_START);
});
test('moving averages warm up honestly and do not bridge absent prices or missing hours',()=>{
 const points=generateDemoSeries('test',1,1000,1).slice(0,5);const result=movingAverages(points,2,3,3600000);assert.equal(result[0].maShort,null);assert.equal(result[1].maLong,null);assert.equal(result[1].maShort,(points[0].price!+points[1].price!)/2);
 points[1].price=null;assert.equal(movingAverages(points,2,3,3600000)[2].maShort,null);
 const gap=[points[0],points[3]];assert.equal(movingAverages(gap,2,3,3600000)[1].maShort,null);
});

test('monthly hourly average requires 720 valid hourly prices',()=>{
 const points=generateDemoSeries('test',1,1000,1);const result=movingAverages(points,24,168,3600000,720);
 assert.equal(result[718].maMonth,null);
 assert.equal(result[719].maMonth,points.slice(0,720).reduce((sum,p)=>sum+p.price!,0)/720);
 points[700].price=null;assert.equal(movingAverages(points,24,168,3600000,720)[719].maMonth,null);
});
