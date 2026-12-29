import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseAuctionHouseIds} from '../src/lib/auction-house-config';

test('unset or blank house configuration selects all upstream houses',()=>{
 const houses=[{id:110},{id:113},{id:116}];
 for(const value of [undefined,'','  ',' , , ']){
  const requested=parseAuctionHouseIds(value);
  assert.deepEqual(houses.filter(h=>!requested.length||requested.includes(h.id)),houses);
  assert.deepEqual(requested,[]);
 }
});
test('explicit house IDs tolerate whitespace and empty separators',()=>{
 assert.deepEqual(parseAuctionHouseIds('110, 113,116'),[110,113,116]);
 assert.deepEqual(parseAuctionHouseIds('110, ,113,110,'),[110,113]);
});
test('malformed house IDs fail instead of silently syncing unintended markets',()=>{
 for(const value of ['0','-1','110,abc','1.5','Infinity','1e2','9007199254740992']){
  assert.throws(()=>parseAuctionHouseIds(value),/Invalid BLIZZARD_HOUSE_IDS/);
 }
});
