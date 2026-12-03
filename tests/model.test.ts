import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalize,money} from '../src/lib/model';
test('normalizes stack buyouts and commodity unit prices independently',()=>{assert.equal(normalize({id:1,item:{id:2770},quantity:20,buyout:10000}).unitPrice,500);assert.equal(normalize({id:2,item:{id:2770},quantity:20,unit_price:750}).unitPrice,750);});
test('bid-only listings are not treated as free items',()=>{assert.equal(normalize({id:1,item:{id:1},quantity:1,bid:200}).unitPrice,null);assert.throws(()=>normalize({id:1,item:{id:1},quantity:0,buyout:200}));});
test('copper formatting carries correctly',()=>{assert.equal(money(10101),'1 金 1 銀 1 銅');});
test('rejects malformed identifiers and negative prices',()=>{assert.throws(()=>normalize({id:1,item:{id:-3},quantity:1,buyout:20}));assert.throws(()=>normalize({id:1,item:{id:2770},quantity:1,unit_price:-1}));});
