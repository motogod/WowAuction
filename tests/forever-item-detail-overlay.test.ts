import assert from 'node:assert/strict';
import test from 'node:test';
import {loadGrowthCatalog} from '../src/lib/growth-catalog';
import {overlayForeverItemDetail} from '../src/lib/forever-item-detail-overlay';
import type {ItemDetail} from '../src/lib/item-detail';

const stale=(id:number):ItemDetail=>({id,name:'old',quality:'RARE',icon:null,source:'classic1x',checkedAt:'',level:0,requiredLevel:0,category:'',slot:'',binding:'',lines:[{text:'old poison effect',kind:'bonus'}],sellPrice:null});

test('Forever catalog replaces stale Classic stats and effects for changed trinkets',async()=>{
 const catalog=await loadGrowthCatalog();
 assert(catalog);
 const eye=overlayForeverItemDetail(stale(13213),'zh-TW',catalog);
 assert.equal(eye.source,'forever');
 assert.equal(eye.partial,'catalog');
 assert(eye.lines.some(line=>line.text==='+10 命中等級'));
 assert(eye.lines.some(line=>line.text==='+5 自然抗性'));
 assert(eye.lines.some(line=>line.text.includes('移除目標友方的一個繳械效果')));
 assert(!eye.lines.some(line=>line.text.includes('old poison')));
 const hand=overlayForeverItemDetail(stale(11815),'zh-TW',catalog);
 assert(hand.lines.some(line=>line.text==='+12 攻擊強度'));
 assert(hand.lines.some(line=>line.text.includes('近戰命中時有 1% 機率')));
 const english=overlayForeverItemDetail(stale(11815),'en',catalog);
 assert(english.lines.some(line=>line.text.includes('1% chance on Melee hit')));
 const korean=overlayForeverItemDetail(stale(11815),'ko',catalog);
 assert(korean.lines.some(line=>line.text.includes('근접 공격 적중 시 1% 확률')));
 assert(!hand.lines.some(line=>line.text.includes('old poison')));
});

test('an existing Forever tooltip stays authoritative',async()=>{
 const catalog=await loadGrowthCatalog();
 const detail={...stale(13213),source:'forever' as const};
 assert.equal(overlayForeverItemDetail(detail,'zh-TW',catalog),detail);
});
