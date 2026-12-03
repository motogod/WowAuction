import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chineseItemName,hasChineseName,MISSING_CHINESE_NAME} from '../src/lib/item-name';
test('Chinese titles retain real names and never expose ID or English fallback titles',()=>{
 assert.equal(chineseItemName('碎冰者'),'碎冰者');
 for(const name of ['物品 #2915','Taran Icebreaker','',null,MISSING_CHINESE_NAME]){
 assert.equal(chineseItemName(name),MISSING_CHINESE_NAME);assert.equal(hasChineseName(name),false);
 }
});
