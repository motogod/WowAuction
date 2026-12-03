import test from 'node:test';
import assert from 'node:assert/strict';
import {parseItemDetail} from '../src/lib/item-detail';
test('item tooltip preserves official armor, stats, effects and requirements without inventing attributes',()=>{
 const item=parseItemDetail({id:12640,name:'獅心頭盔',quality:{type:'EPIC'},level:61,required_level:56,is_equippable:true,inventory_type:{name:'頭部'},preview_item:{armor:{display:{display_string:'565點護甲'}},stats:[{display:{display_string:'+18力量'}},{is_equip_bonus:true,display:{display_string:'+20命中'}}],requirements:{level:{display_string:'需要等級 56'}},spells:[{description:'裝備：提高命中率。'}],description:'官方說明',sell_price:{value:21894}}},null,'forever');
 assert.equal(item.quality,'EPIC');assert.equal(item.slot,'頭部');assert.equal(item.sellPrice,21894);assert.deepEqual(item.lines.map(l=>l.text),['565點護甲','+18力量','+20命中','需要等級 56','裝備：提高命中率。','官方說明']);assert.equal(item.lines[2].kind,'bonus');
 const plain=parseItemDetail({id:2770,name:'銅礦石',is_equippable:false},null,'classic1x');assert.equal(plain.source,'classic1x');assert.equal(plain.level,null);assert.deepEqual(plain.lines,[]);assert.equal(plain.slot,'');
});
