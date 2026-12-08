import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChakraProvider,defaultSystem} from '@chakra-ui/react';
import {I18nProvider} from '../src/components/i18n-provider';
import {ItemSources} from '../src/components/item-sources';
import {itemSources} from '../src/lib/item-info-cache';
import {catalogAcquisitionSources} from '../src/lib/acquisition';
test('dialog renders a recorded catalog drop even when no classic detail payload exists',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async()=>Response.json({status:'ready',data:null,quests:[],reputations:[],catalogSources:catalogAcquisitionSources([{t:'drop',npc:9736,n:'軍需官茲格雷斯',fv:true,src:'forever'}],'zh-TW')});
  await itemSources.get(273115,'zh-TW');
  const html=renderToStaticMarkup(h(ChakraProvider,{value:defaultSystem,children:h(I18nProvider,{initialLocale:'zh-TW',children:h(ItemSources,{itemId:273115})})}));
  assert(html.includes('怪物掉落'));assert(html.includes('軍需官茲格雷斯'));assert(html.includes('永恆已確認'));
  assert(!html.includes('目前尚未收錄此物品的取得來源'));assert(!html.includes('來源資料尚未同步'));
 }finally{globalThis.fetch=original;}
});
test('a crafted product shows its recipe route and book requirements instead of the missing-source message',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async()=>Response.json({status:'ready',data:null,crafting:[{recipeId:54830,profession:'鍛造',skill:300,source:'forever',book:{id:251470,name:'設計圖：爪狀匕首'},bookSources:{reputations:[{id:576,name:'木喉要塞',rank:6,reference:false,needsReview:false}],quests:[],catalogSources:[],summaries:[]}}]});
  await itemSources.get(250618,'zh-TW');
  const html=renderToStaticMarkup(h(ChakraProvider,{value:defaultSystem,children:h(I18nProvider,{initialLocale:'zh-TW',children:h(ItemSources,{itemId:250618})})}));
  assert(html.includes('製作取得'));assert(html.includes('鍛造'));assert(html.includes('300'));assert(html.includes('設計圖：爪狀匕首'));assert(html.includes('木喉要塞'));assert(html.includes('崇敬'));
  assert(html.indexOf('配方書取得方式與條件')<html.indexOf('聲望門檻'));assert(!html.includes('目前尚未收錄此物品的取得來源'));
 }finally{globalThis.fetch=original;}
});
test('many distinct drops share one type heading and compact names, while mixed evidence stays separate',async()=>{
 const {CatalogSourceGroups}=await import('../src/components/catalog-source-groups');
 const sources=catalogAcquisitionSources([
  {t:'drop',npc:1,n:'蟒藤',fv:true},
  {t:'drop',npc:2,n:'血瓣花鞭笞者',fv:true},
  {t:'drop',npc:3,n:'血瓣花摧擊者',fv:true},
  {t:'drop',npc:4,n:'參考怪物',src:'classic'},
  {t:'object',obj:1,n:'阿薩斯之淚',fv:true},
 ],'zh-TW');
 const html=renderToStaticMarkup(h(ChakraProvider,{value:defaultSystem,children:h(I18nProvider,{initialLocale:'zh-TW',children:h(CatalogSourceGroups,{sources})})}));
 assert.equal((html.match(/>怪物掉落</g)??[]).length,1);
 assert(html.includes('蟒藤、血瓣花鞭笞者、血瓣花摧擊者'));
 assert(html.includes('經典版參考'));assert(html.includes('參考怪物'));
 assert.equal((html.match(/>物件取得</g)??[]).length,1);
});
