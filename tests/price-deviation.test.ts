import test from 'node:test';
import assert from 'node:assert/strict';
import {priceDeviation} from '../src/lib/price-deviation';
test('deviation compares current price with inferred average and preserves absent values',()=>{
 assert.ok(Math.abs(priceDeviation(49.98,40.7)!-22.8)<.01);
 assert.ok(Math.abs(priceDeviation(45,50)!+10)<1e-8);
 assert.equal(priceDeviation(50,50),0);
 for(const v of [null,undefined,0,-1,Infinity,NaN]){assert.equal(priceDeviation(v,50),null);assert.equal(priceDeviation(50,v),null);}
});
