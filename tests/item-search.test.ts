import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchesItemSearch,compareSearchMatches} from '../src/lib/item-search';
const cloth={name:'符文布',english:'Runecloth',itemId:14047},bag={name:'附魔符文布包',english:'Enchanted Runecloth Bag',itemId:22248};
test('exact Chinese, English and numeric identities precede substring results',()=>{
 for(const term of ['符文布',' RUNEcloth ','１４０４７'])assert(compareSearchMatches(cloth,bag,term)<0);
 assert(matchesItemSearch(bag,'符文布'));assert(matchesItemSearch(cloth,'ＲＵＮＥＣＬＯＴＨ'));
 assert(!matchesItemSearch(bag,'奧金'));
});
test('other matches keep selected numeric ordering and empty searches do not change ranking',()=>{
 const items=[{...bag,price:100},{...cloth,price:1},{name:'符文布包',english:'Runecloth Bag',itemId:14046,price:50}];
 const result=items.sort((a,b)=>compareSearchMatches(a,b,'符文布')||b.price-a.price);
 assert.deepEqual(result.map(i=>i.name),['符文布','附魔符文布包','符文布包']);
 assert.equal(compareSearchMatches(cloth,bag,''),0);
});

test('target lock uses exact identities only, never empty or partial search terms',async()=>{
 const {exactItemSearch}=await import('../src/lib/item-search');
 assert(exactItemSearch(cloth,'符文布'));assert(exactItemSearch(cloth,' RUNEcloth '));assert(exactItemSearch(cloth,'１４０４７'));
 assert(!exactItemSearch(bag,'符文布'));assert(!exactItemSearch(cloth,'符文'));assert(!exactItemSearch(cloth,''));assert(!exactItemSearch(cloth,'  '));
});

test('item search ignores punctuation and spacing without joining unrelated name fields',()=>{
 const recipe={name:'配方：強效火焰防護藥水',english:'Recipe: Greater Fire Protection Potion',itemId:13494};
 for(const query of ['配方強效','配方 強效','配方:強效','配方： 強效','recipe greater fire','Ｒｅｃｉｐｅ：Ｇｒｅａｔｅｒ'])assert(matchesItemSearch(recipe,query),query);
 assert(!matchesItemSearch(recipe,'配方強效冰霜'));
 assert(!matchesItemSearch(recipe,'藥水Recipe'));
 assert(!matchesItemSearch(recipe,'：  '));
 assert(matchesItemSearch(recipe,'  '));
});
