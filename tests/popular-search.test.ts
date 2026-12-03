import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSearch} from '../src/lib/popular-search';
test('popular searches normalize case, full width and spacing without guessing item identity',()=>{
 assert.equal(normalizeSearch('  奧金  錠  '),'奧金 錠');assert.equal(normalizeSearch(' ＡＲＣＡＮＩＴＥ '),'arcanite');assert.equal(normalizeSearch('奧'),'奧');
});
test('empty, oversized and control-character terms are not recorded',()=>{
 for(const value of ['', '   ', 'a'.repeat(61),'foo\u0000bar',null,{},123])assert.equal(normalizeSearch(value),null);
});
