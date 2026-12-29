import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChakraProvider,defaultSystem} from '@chakra-ui/react';
import {I18nProvider} from '../src/components/i18n-provider';
import {ItemSources} from '../src/components/item-sources';
import {itemSources} from '../src/lib/item-info-cache';
import {ReputationQuestRewards} from '../src/components/reputation-quest-rewards';
import {buildReputations} from '../src/lib/reputation';
import {reputationQuestRewards} from '../src/lib/reputation-quest-rewards-repository';
import {rankForReputation,rewardAtRank,rewardHasSource,visibleReputationFactions} from '../src/lib/reputation-quest-rewards';
import type {GrowthCatalog} from '../src/lib/growth-catalog';
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const catalog:GrowthCatalog=read('.data/growth/catalog.json'),reference=read('.data/growth/reputation-reference.json');
const old=buildReputations(catalog,[],'zh-TW',reference);
const result=buildReputations(catalog,[],'zh-TW',reference,undefined,reputationQuestRewards);
const argent=result.factions.find(f=>f.id===529)!;
const bag=argent.rewards.find(item=>item.id===22679)!;
test('reputation-gated Supply Bag appears once, blue and 18-slot, with all four distinct turn-in costs',()=>{
 assert.equal(argent.rewards.filter(item=>item.id===22679).length,1);
 assert.equal(bag.quality,'RARE');assert.equal(bag.bagSlots,18);assert.equal(bag.questReferenceOnly,true);assert.equal(bag.purchasePrice,null);assert.equal(bag.confirmed,false);
 assert.deepEqual(bag.questRewards?.map(row=>[row.minRank,row.costItems.map(entry=>entry.quantity)]),[[4,[30,30]],[5,[20,20]],[6,[7,7]],[7,[6,6]]]);
 for(const row of bag.questRewards!){assert.equal(row.choice,true);assert.equal(row.minimumLevel,55);assert(row.enders.some(npc=>npc.id===11536));assert.equal(row.confirmed,false);assert(row.questUrl.includes(String(row.id)));}
});
test('default reference switch preserves the original item set per faction; enabling it adds only recorded items',()=>{
 const visible=visibleReputationFactions(result.factions,false);
 for(const faction of old.factions){const rows=visible.find(f=>f.id===faction.id)?.rewards??[];for(const item of faction.rewards)assert(rows.some(row=>row.id===item.id));for(const added of rows.filter(row=>!faction.rewards.some(item=>item.id===row.id)))assert(added.questRewards?.some(route=>route.confirmed));}
 const full=visibleReputationFactions(result.factions,true);
 assert(full.find(f=>f.id===529)?.rewards.some(item=>item.id===22679));
 assert(!full.flatMap(f=>f.rewards).some(item=>item.id===19182));
});
test('quest stage filters match every available tier without adding the same card twice or assigning vendor sales',()=>{
 assert.equal(rewardAtRank(bag,3),false);
 for(const rank of [4,5,6,7])assert.equal(rewardAtRank(bag,rank),true);
 assert.equal(rewardHasSource(bag,'vendor'),false);assert.equal(rewardHasSource(bag,'quest'),true);assert.equal(rewardHasSource(bag,'all'),true);
 const vendor=argent.rewards.find(item=>item.id===13482)!;assert.equal(rewardHasSource(vendor,'vendor'),true);
 assert.equal(rankForReputation(8999),4);assert.equal(rankForReputation(9000),5);assert.equal(rankForReputation(-6001),0);
});
test('imported references are immutable; existing prices and gates survive and quest availability requires item-quest evidence',()=>{
 const before=JSON.stringify(catalog);buildReputations(catalog,[],'zh-TW',reference,undefined,reputationQuestRewards);assert.equal(JSON.stringify(catalog),before);
 const source={...catalog,sources:{...catalog.sources,22679:[{t:'quest',q:9227,fv:true}]}};
 const reward=buildReputations(source,[],'zh-TW',reference,undefined,reputationQuestRewards).factions.find(f=>f.id===529)!.rewards.find(i=>i.id===22679)!;
 assert.equal(reward.questRewards?.find(q=>q.id===9221)?.confirmed,false);assert.equal(reward.questRewards?.find(q=>q.id===9227)?.confirmed,true);assert.equal(reward.questReferenceOnly,false);
 assert.equal(argent.rewards.find(i=>i.id===13482)?.rank,old.factions.find(f=>f.id===529)?.rewards.find(i=>i.id===13482)?.rank);
});
test('exchange details render all tiers, exact counts, quest links and reference status inside a scrollable table',()=>{
 const content=h(ReputationQuestRewards,{groups:[{id:529,name:'銀色黎明',routes:bag.questRewards!}],onNavigate(){}});
 const html=renderToStaticMarkup(h(ChakraProvider,{value:defaultSystem,children:h(I18nProvider,{initialLocale:'zh-TW',children:content})}));
 assert(html.includes('rep-exchange-table-wrap'));assert(html.includes('多件獎勵擇一'));assert(html.includes('經典版參考'));assert(html.includes('軍需官米蘭達'));
 for(const id of [9221,9223,9226,9227])assert(html.includes(`https://foreverdb.net/quest/${id}`));
 for(const count of [30,20,7,6])assert(html.includes(`× ${count}`));
});

test('item source dialog shows exchange conditions without a contradictory unknown-acquisition message',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({status:'ready',data:null,reputations:[{id:529,name:'銀色黎明',rank:4,reference:true,needsReview:true}],reputationQuests:[{id:529,name:'銀色黎明',routes:bag.questRewards}]});
 try{await itemSources.get(22679,'zh-TW');const html=renderToStaticMarkup(h(ChakraProvider,{value:defaultSystem,children:h(I18nProvider,{initialLocale:'zh-TW',children:h(ItemSources,{itemId:22679,onNavigate(){}})})}));assert(html.includes('任務／兌換'));assert(!html.includes('具體取得方式尚待確認'));}finally{globalThis.fetch=original;}
});

test('quest reward cards and exchange materials use the selected official language',()=>{
 for(const [locale,expected] of [['zh-TW','無畏胸甲'],['en','Dreadnaught Breastplate'],['ko','무쌍의 가슴보호갑']] as const){
  const data=buildReputations(catalog,[],locale,reference,undefined,reputationQuestRewards);
  assert.equal(data.factions.find(f=>f.id===529)?.rewards.find(item=>item.id===22416)?.name,expected);
 }
});
