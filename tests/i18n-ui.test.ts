import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChakraProvider,defaultSystem} from '@chakra-ui/react';
import {I18nProvider} from '../src/components/i18n-provider';
import {MarketSelector} from '../src/components/market-selector';
import {ItemName} from '../src/components/item-name';
import {classifyMarket} from '../src/lib/markets';
import type {Locale} from '../src/lib/locales';
const markets=['tw','us','eu','kr'].flatMap(region=>[110,111,113,114,116,117].map(id=>classifyMarket({id:`${region}-house-${id}`,label:'',faction:'alliance'})));
const render=(locale:Locale)=>renderToStaticMarkup(h(ChakraProvider,{value:defaultSystem,children:h(I18nProvider,{initialLocale:locale,children:[h(MarketSelector,{key:'market',markets,current:markets[6],onChange:()=>{}}),h(ItemName,{key:'item',item:{name:'奧金錠',quality:'UNCOMMON',localized:{en:{name:'Arcanite Bar'},ko:{name:'아케이나이트 주괴'}}}})]})}));
test('English UI renders translated selectors and official English item identity',()=>{const html=render('en');assert(html.includes('Server type'));assert(!html.includes('aria-label="Region"'));assert(html.includes('Alliance'));assert(html.includes('Arcanite Bar'));assert(!html.includes('>聯盟<'));});
test('Korean UI renders translated selectors and official Korean item identity',()=>{const html=render('ko');assert(html.includes('서버 유형'));assert(html.includes('얼라이언스'));assert(html.includes('아케이나이트 주괴'));assert(!html.includes('>伺服器類型<'));});

test('auction page renders localized table instructions without changing the initial market state',async()=>{
 const {default:AuctionPage}=await import('../src/app/auctions/page');
 for(const [locale,heading,hint] of [['en','Auction prices','Click price to set alert'],['ko','경매 시세','가격을 눌러 알림 설정']] as const){
  const html=renderToStaticMarkup(h(ChakraProvider,{value:defaultSystem,children:h(I18nProvider,{initialLocale:locale,children:h(AuctionPage)})}));
  assert(!html.includes(`>${heading}<`));assert(html.includes(hint));assert(!html.includes('>點價格設提醒<'));
 }
});
