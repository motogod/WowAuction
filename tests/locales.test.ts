import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localizeBlizzard,localizedItemFields,itemDisplayName,parseLocale} from '../src/lib/locales';
import {messages,translate} from '../src/lib/translations';
import {classifyMarket,selectableMarkets,switchMarket,switchRegion} from '../src/lib/markets';
import {compactSnapshot,expandSnapshot} from '../src/lib/snapshot-wire';
import {matchesItemSearch,exactItemSearch} from '../src/lib/item-search';
import type {Listing,Snapshot} from '../src/lib/model';
const localized={'zh-TW':{name:'奧金錠'},en:{name:'Arcanite Bar'},ko:{name:'아케이나이트 주괴'}};
const item:Listing={id:'1',itemId:12360,name:'奧金錠',english:'Arcanite Bar',localized,category:'金屬與石頭',quantity:1,unitPrice:100,bid:null};
test('translation dictionary has no empty phrases or missing locale values',()=>{
 for(const [source,translations] of Object.entries(messages)){
  assert(source.trim().length>0);
  assert.equal(translations.length,2);
  for(const value of translations)assert.equal(typeof value,'string',source);
 }
});
test('partial translations preserve unknown text and separators without inserting undefined',()=>{
 for(const locale of ['en','ko'] as const){
  assert.equal(translate('軍團',locale),'軍團');
  const weapon=locale==='en'?'One-handed weapons':'한손 무기';
  const mace=locale==='en'?'Maces':'둔기';
  assert.equal(translate('單手武器 · 錘',locale),`${weapon} · ${mace}`);
  assert.equal(translate('所有武器',locale),locale==='en'?'All Weapons':'전체 무기');
 }
});
test('official locale dictionaries are flattened recursively without changing item identity or stats',()=>{
 const raw={id:12360,name:{zh_TW:'奧金錠',en_US:'Arcanite Bar',ko_KR:'아케이나이트 주괴'},preview_item:{stats:[{value:3,display:{display_string:{zh_TW:'+3 力量',en_US:'+3 Strength',ko_KR:'힘 +3'}}}]}};
 const ko=localizeBlizzard(raw,'ko');assert.equal(ko.name,'아케이나이트 주괴');assert.equal(ko.id,12360);assert.equal(ko.preview_item.stats[0].value,3);assert.equal(ko.preview_item.stats[0].display.display_string,'힘 +3');assert.equal(localizedItemFields(raw).en?.name,'Arcanite Bar');
 assert.equal(localizeBlizzard({name:{en_US:'Fallback'}},'ko').name,'Fallback');
});
test('display locale is independent of region and search accepts all official names',()=>{
 assert.equal(itemDisplayName(item,'en'),'Arcanite Bar');assert.equal(itemDisplayName(item,'ko'),'아케이나이트 주괴');assert.equal(itemDisplayName(item,'zh-TW'),'奧金錠');
 for(const name of ['奧金錠','Arcanite Bar','아케이나이트 주괴']){assert.equal(matchesItemSearch(item,name),true);assert.equal(exactItemSearch(item,name),true);}
 assert.equal(parseLocale('invalid'),'zh-TW');
});
test('four regions do not duplicate faction tabs and type changes never leak into another region',()=>{
 const markets=['tw','us','eu','kr'].flatMap(region=>[110,111,113,114,116,117].map(id=>classifyMarket({id:`${region}-house-${id}`,label:'',faction:'alliance'})));
 const tw=markets[0],us=switchRegion(markets,tw,'us');assert.equal(us.id,'us-house-110');assert.equal(selectableMarkets(markets,us).length,6);
 assert.equal(switchMarket(markets,us,{faction:'horde'})?.id,'us-house-113');assert.equal(switchMarket(markets,us,{serverType:'pve'})?.id,'us-house-111');
 assert.equal(switchRegion(markets,switchMarket(markets,us,{faction:'horde'}),'kr').id,'kr-house-113');
});
test('UI language translates key workflows and numeric text without changing prices',()=>{
 assert.equal(translate('我的追蹤','en'),'My watchlist');assert.equal(translate('我的追蹤','ko'),'관심 목록');assert.equal(translate('儲存提醒','en'),'Save alert');assert.equal(translate('12 小時前','ko'),'12시간 전');assert.equal(translate('第 1–50 件，共 123 件','en'),'1–50 of 123 items');assert.equal(translate('123,456','ko'),'123,456');assert.equal(translate('目前單件現價','zh-TW'),'目前單件現價');
});
test('compact snapshots round-trip localized metadata while preserving distinct auction prices',()=>{
 const snapshot:Snapshot={mode:'live',marketId:'us-house-110',updatedAt:null,markets:[],listings:[item,{...item,id:'2',quantity:3,unitPrice:200}],catalog:[item]};
 const packed=compactSnapshot(snapshot),expanded=expandSnapshot(JSON.parse(JSON.stringify(packed)));
 assert.equal(Object.keys(packed.itemMetadata??{}).length,1);assert.equal(packed.listings[1].localized,undefined);
 assert.deepEqual(expanded.listings.map(l=>[l.id,l.unitPrice,l.localized]),snapshot.listings.map(l=>[l.id,l.unitPrice,l.localized]));assert.deepEqual(expanded.catalog?.[0].localized,localized);assert.equal(expanded.marketId,'us-house-110');
});

test('aggregated transport preserves visible supply and lowest price while keeping bid-only listings',()=>{
 const other={...item,id:'2',quantity:5},higher={...item,id:'3',quantity:3,unitPrice:200},bid={...item,id:'4',quantity:2,unitPrice:null,bid:50};
 const snapshot:Snapshot={mode:'live',marketId:'us-house-110',updatedAt:null,markets:[],listings:[item,other,higher,bid]};
 const expanded=expandSnapshot(compactSnapshot(snapshot,true));
 assert.equal(expanded.listings.length,3);assert.equal(expanded.listings.reduce((n,l)=>n+l.quantity,0),11);
 assert.equal(Math.min(...expanded.listings.filter(l=>l.unitPrice!==null).map(l=>l.unitPrice!)),100);
 assert.equal(expanded.listings.find(l=>l.unitPrice===null)?.bid,50);
 assert.equal(expanded.listings.find(l=>l.unitPrice===100)?.quantity,6);
});
