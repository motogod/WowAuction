import test from 'node:test';
import assert from 'node:assert/strict';
import {supplementBlackmawHold} from '../src/lib/blackmaw-hold';
import {buildDungeons,dungeonSearchMatches} from '../src/lib/dungeons';
import type {GrowthCatalog} from '../src/lib/growth-catalog';
const catalog:GrowthCatalog={version:1,checkedAt:'2026-12-10',build:'test',items:[{id:280062,n:'Test existing item',q:3},{id:280080,n:'Rare item',q:3}],sources:{280062:[{t:'drop',npc:247195,n:'NPC 247195',fv:true,seen:13,src:'forever'}],280080:[{t:'drop',npc:269104,n:'NPC 269104',src:'forever'}]},stats:{},dungeons:[],reputations:[]};
test('Blackmaw Hold uses existing drops, seven pictured main bosses, and a separate other-creature group',()=>{
 const before=JSON.stringify(catalog),merged=supplementBlackmawHold(catalog),d=buildDungeons(merged,[],'zh-TW').dungeons.find(d=>d.id===2974)!;
 assert.equal(d.name,'黑喉要塞');assert.equal(d.players,5);assert.deepEqual(d.range,[55,60]);
 assert.equal(d.bosses.filter(b=>!b.trash).length,7);assert.ok(d.bosses.filter(b=>!b.trash).every(b=>b.portrait));
 const boss=d.bosses.find(b=>b.key==='npc:247195')!;assert.equal(boss.items[0].id,280062);assert.equal(boss.items[0].confirmed,true);assert.equal(boss.items[0].rate,null);
 const behemoth=d.bosses.find(b=>b.key==='npc:247207')!;assert.equal(behemoth.name,'黑喉巨獸');assert.equal(behemoth.items.length,0);
 assert.equal(d.bosses.find(b=>b.trash)?.items[0].id,280080);
 assert.equal(dungeonSearchMatches([d],'280062').get(2974)?.count,1);assert.equal(JSON.stringify(catalog),before);
 assert.deepEqual(supplementBlackmawHold(merged),merged);
});
test('conflicting explicit instance IDs and unknown NPCs never become Blackmaw drops',()=>{
 const value={...catalog,sources:{280062:[{t:'drop',npc:247195,n:'Withermaw',inst:36},{t:'drop',npc:99999,n:'Withermaw'}]}};
 const merged=supplementBlackmawHold(value);assert.equal(merged.sources['280062'][0].inst,36);assert.equal(merged.sources['280062'][1].inst,undefined);
 assert.ok(buildDungeons(merged,[],'en').dungeons.find(d=>d.id===2974)?.bosses.every(b=>b.items.length===0));
});
test('a newer upstream Blackmaw roster retains its provenance and populated fields',()=>{
 const value={...catalog,checkedAt:'2030-01-01',dungeons:[{id:2974,n:'Blackmaw Hold',status:'forever',players:5,range:[55,60],bosses:['New verified boss'],bossEntries:[{id:999,name:'New verified boss'}]}]};
 const d=supplementBlackmawHold(value).dungeons[0];assert.deepEqual(d.bosses,['New verified boss']);assert.equal(d.bossEntries[0].id,999);
});
