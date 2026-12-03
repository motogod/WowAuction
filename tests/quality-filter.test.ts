import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchesQuality,toggleQuality} from '../src/lib/quality-filter';
test('all includes common, poor, legendary and unknown; selections are an OR of chosen qualities',()=>{
 for(const quality of ['COMMON','POOR','LEGENDARY',null,undefined] as const)assert(matchesQuality(quality,[]));
 const selected=toggleQuality(toggleQuality([],'EPIC'),'RARE');assert(matchesQuality('EPIC',selected));assert(matchesQuality('RARE',selected));assert(!matchesQuality('UNCOMMON',selected));assert(!matchesQuality(null,selected));
});
test('deselecting the last quality returns to all without leaving an empty result filter',()=>{
 const selected=toggleQuality([],'UNCOMMON');assert.deepEqual(toggleQuality(selected,'UNCOMMON'),[]);assert(matchesQuality('COMMON',toggleQuality(selected,'UNCOMMON')));
 assert.deepEqual(toggleQuality(['EPIC','RARE'],'EPIC'),['RARE']);
});
