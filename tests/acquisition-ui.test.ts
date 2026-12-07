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
