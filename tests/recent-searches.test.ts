import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRecentSearches,rememberRecentSearch,cleanRecentSearch} from '../src/lib/recent-searches';
test('recent searches preserve localized text, put latest first, deduplicate identity and cap the list',()=>{
 assert.deepEqual(rememberRecentSearch(['鐵礦','Runecloth','皮革'],'  Ｒｕｎｅｃｌｏｔｈ  '),['Runecloth','鐵礦','皮革']);
 assert.deepEqual(rememberRecentSearch(['a','b','c','d','e','f'],'g'),['g','a','b','c','d','e']);
 assert.deepEqual(rememberRecentSearch(['철광석'],'符文布'),['符文布','철광석']);
 assert.deepEqual(rememberRecentSearch(['a'],'   '),['a']);
});
test('browser data rejects malformed entries and keeps valid bounded deduplicated strings',()=>{
 assert.deepEqual(parseRecentSearches('{bad'),[]);
 assert.deepEqual(parseRecentSearches(JSON.stringify({version:2,terms:['a']})),[]);
 assert.deepEqual(parseRecentSearches(JSON.stringify({version:1,terms:[null,42,{},'','A','ａ','  符文布  ','x'.repeat(81)]})),['A','符文布']);
 assert.equal(cleanRecentSearch('  Moon   Cloth  '),'Moon Cloth');
 assert.equal(parseRecentSearches(JSON.stringify({version:1,terms:['a','b','c','d','e','f','g']})).length,6);
});
