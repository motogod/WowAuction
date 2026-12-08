import test from 'node:test';
import assert from 'node:assert/strict';
import {localizeItemSourceNames} from '../src/lib/acquisition-names';
import {catalogAcquisitionSources} from '../src/lib/acquisition';
import type {ItemMetadata} from '../src/lib/storage';
const lotus:ItemMetadata={id:13468,name:'黑蓮花',english:'Black Lotus',category:'草藥',icon:null,checkedAt:'',localized:{en:{name:'Black Lotus'},'zh-TW':{name:'黑蓮花'},ko:{name:'검은 연꽃'}}};
test('object source labels follow verified item translations in each display locale',()=>{
 const sources=catalogAcquisitionSources([{t:'object',obj:176589,n:'Black Lotus',fv:true},{t:'drop',npc:11447,n:'Mushgog'}],'en');
 for(const [locale,name] of [['zh-TW','黑蓮花'],['en','Black Lotus'],['ko','검은 연꽃']] as const){
  const localized=localizeItemSourceNames(sources,locale,[lotus]);
  assert.equal(localized[0].name,name);assert.equal(localized[1].name,'Mushgog');
 }
});
test('missing, partial and ambiguous translations retain the recorded name',()=>{
 const sources=catalogAcquisitionSources([{t:'object',obj:1,n:'Black Lotus'},{t:'object',obj:2,n:'Large Black Lotus'}],'en');
 assert.equal(localizeItemSourceNames(sources,'zh-TW',[lotus,{...lotus,id:2,name:'另一譯名',localized:{}}])[0].name,'Black Lotus');
 assert.equal(localizeItemSourceNames(sources,'zh-TW',[lotus])[1].name,'Large Black Lotus');
 assert.equal(localizeItemSourceNames(sources,'ko',[{...lotus,localized:{}}])[0].name,'Black Lotus');
});
