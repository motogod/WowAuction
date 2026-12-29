import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChakraProvider,defaultSystem} from '@chakra-ui/react';
import {AppRouterContext,type AppRouterInstance} from 'next/dist/shared/lib/app-router-context.shared-runtime';
import {I18nProvider} from '../src/components/i18n-provider';
import {HomeIntroduction} from '../src/components/home-introduction';
import MarketOverview from '../src/app/market/page';
import type {Locale} from '../src/lib/locales';
const router:AppRouterInstance={bfcacheId:"test",back(){},forward(){},refresh(){},push(){},replace(){},prefetch(){}};
function render(Page:typeof HomeIntroduction|typeof MarketOverview,locale:Locale='zh-TW'){
 return renderToStaticMarkup(h(AppRouterContext.Provider,{value:router,children:h(ChakraProvider,{value:defaultSystem,children:h(I18nProvider,{initialLocale:locale,children:h(Page)})})}));
}
test('the moved market overview no longer contains the author section',()=>{
 const html=render(MarketOverview);
 assert(!html.includes('about-author-title'));
 for(const title of ['成交金額排行','交易活躍排行','配方淨利排行']) assert(html.includes(title),title);
});
