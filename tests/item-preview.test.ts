import {test} from 'node:test';
import assert from 'node:assert/strict';
import {itemPreviewLines} from '../src/lib/item-preview';
import type {ItemDetail} from '../src/lib/item-detail';
const detail=(texts:string[]):ItemDetail=>({id:1,name:'測試',quality:'RARE',icon:null,source:'forever',checkedAt:'2026-12-18',level:60,requiredLevel:55,category:'手指',slot:'手指',binding:'拾取後綁定',sellPrice:null,lines:texts.map(text=>({text,kind:'normal'}))});
test('preview keeps real bonuses but removes repeated requirements, duplicates and durability',()=>{
 const lines=itemPreviewLines(detail(['+10 耐力','需要等級 55','耐久度 75 / 75','+10 耐力','命中 +1%','Requires Level 55','Durability 75 / 75','']));
 assert.deepEqual(lines.map(l=>l.text),['+10 耐力','命中 +1%']);
});
test('short previews retain skill descriptions without fabricating missing stats',()=>{
 assert.deepEqual(itemPreviewLines(detail([])),[]);
 const lines=Array.from({length:10},(_,n)=>`技能說明 ${n}`);assert.equal(itemPreviewLines(detail(lines)).length,7);assert.equal(itemPreviewLines(detail(lines),3).length,3);
});
