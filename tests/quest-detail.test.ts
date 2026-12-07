import test from 'node:test';
import assert from 'node:assert/strict';
import {parseQuestDetail} from '../src/lib/quest-detail';
test('official quest text, area and faction are read without inventing missing level requirements',()=>{
 const result=parseQuestDetail({id:96622,title:'無痛歇息',description:'送交藥膏。\r\n\r\n找安荷與瑪露克。',area:{name:'古野村'},requirements:{faction:{type:'HORDE'}}},'zh-TW');
 assert.equal(result.title,'無痛歇息');assert.equal(result.description,'送交藥膏。\n\n找安荷與瑪露克。');assert.equal(result.area,'古野村');assert.equal(result.side,'horde');assert.equal(result.minimumLevel,null);assert.equal(result.locale,'zh-TW');
});
test('optional fields remain unknown, invalid identities and titles are rejected',()=>{
 const result=parseQuestDetail({id:1,title:'Quest'},'en');assert.equal(result.side,null);assert.equal(result.minimumLevel,null);assert.equal(result.description,'');
 assert.throws(()=>parseQuestDetail({id:-1,title:'Quest'},'en'));assert.throws(()=>parseQuestDetail({id:1,title:''},'en'));
 const alliance=parseQuestDetail({id:2,title:'Quest',requirements:{faction:{type:'ALLIANCE'},min_character_level:54}},'ko');assert.equal(alliance.side,'alliance');assert.equal(alliance.minimumLevel,54);
});


test('supplementary quest reference follows display locale and preserves source IDs and coordinates',async()=>{
 const {questReference}=await import('../src/lib/quest-reference');
 assert.equal(questReference(96622,'zh-TW')?.location,'海加爾山');
 assert.equal(questReference(96622,'zh-TW')?.prerequisite.name,'傷患與疲累之人的草藥');
 assert.equal(questReference(96622,'ko')?.starter,'오르탁');
 assert.equal(questReference(96622,'en')?.starter,'Ortak Lomgok');
 assert.equal(questReference(96622,'zh-TW')?.prerequisite.id,96616);
 assert.equal(questReference(96622,'zh-TW')?.coordinates,'13.0, 52.9');
 assert.equal(questReference(1,'zh-TW'),undefined);
});
