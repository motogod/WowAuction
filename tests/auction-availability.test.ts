import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseAuctionAvailability} from '../src/hooks/use-auction-availability';
test('availability accepts listed IDs including bid-only items and deduplicates',()=>{
 const value=parseAuctionAvailability('tw-house-113',{marketId:'tw-house-113',itemIds:[1,2,1]});assert.deepEqual([...value.ids],[1,2]);
});
test('availability rejects another market and malformed records',()=>{
 for(const data of [{marketId:'tw-house-110',itemIds:[1]},{marketId:'tw-house-113',itemIds:[0]},{marketId:'tw-house-113',itemIds:['1']},null])assert.throws(()=>parseAuctionAvailability('tw-house-113',data));
});
