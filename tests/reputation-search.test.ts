import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesReputationReward,reputationSearchCounts} from '../src/lib/reputation-search';
test('global reward search finds all matching factions without combining selected states',()=>{
 const reward={id:1,name:'設計圖：長劍',english:'Plans: Longsword'};
 const factions=[{id:10,rewards:[reward,{id:2,name:'長劍',english:'Longsword'}]},{id:20,rewards:[reward]},{id:30,rewards:[{id:3,name:'布甲',english:'Cloth Armor'}]}];
 assert.deepEqual([...reputationSearchCounts(factions,'長劍')],[[10,2],[20,1],[30,0]]);
 assert.deepEqual([...reputationSearchCounts(factions,'missing')],[[10,0],[20,0],[30,0]]);
 assert.equal(matchesReputationReward(reward,' ＰＬＡＮＳ '),true);
 assert.equal(matchesReputationReward(reward,'1'),true);
 assert.deepEqual([...reputationSearchCounts(factions,'')],[[10,2],[20,1],[30,1]]);
});

test('global counts and individual rewards ignore punctuation, whitespace and width like auction search',()=>{
 const item={id:13494,name:'配方：強效火焰防護藥水',english:'Recipe: Greater Fire Protection Potion'};
 for(const term of ['配方強效','配方 強效','配方:強效','ＲＥＣＩＰＥ ＧＲＥＡＴＥＲ']){
  assert(matchesReputationReward(item,term),term);
  assert.equal(reputationSearchCounts([{id:529,rewards:[item]}],term).get(529),1);
 }
 assert(!matchesReputationReward(item,'配方強效冰霜'));
 assert(!matchesReputationReward(item,'：'));
});
