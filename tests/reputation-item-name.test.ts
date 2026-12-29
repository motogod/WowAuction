import test from 'node:test';
import assert from 'node:assert/strict';
import {reputationItemName} from '../src/lib/reputation-item-name';
test('official localized supplements replace English fallback in Chinese and Korean modes',()=>{
 assert.equal(reputationItemName(22416,'zh-TW',['Dreadnaught Breastplate'],'Dreadnaught Breastplate'),'無畏胸甲');
 assert.equal(reputationItemName(22416,'ko',['無畏胸甲'],'Dreadnaught Breastplate'),'무쌍의 가슴보호갑');
 assert.equal(reputationItemName(22416,'en',['無畏胸甲'],'Dreadnaught Breastplate'),'Dreadnaught Breastplate');
});
test('current localized metadata wins; unavailable translations retain meaningful English',()=>{
 assert.equal(reputationItemName(22416,'zh-TW',['目前官方中文名'],'Dreadnaught Breastplate'),'目前官方中文名');
 assert.equal(reputationItemName(999999,'zh-TW',['中文名稱待補齊'],'Unknown reward'),'Unknown reward');
});
