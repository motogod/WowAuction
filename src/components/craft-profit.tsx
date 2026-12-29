'use client';
import {useEffect,useState} from 'react';
import {Flex,Stack,Text} from '@chakra-ui/react';
import {craftProfit} from '@/lib/craft-profit';
import {materialPriceCache} from '@/lib/material-price-cache';
import type {RecipeEntry} from '@/lib/recipe-list';
import {useI18n} from './i18n-provider';
import {Price} from './price';

type Props={recipe:Pick<RecipeEntry,'craftedItem'|'reagents'|'quantity'|'quantityMax'>;market:string};
const labels={
 'zh-TW':['材料粗估現價','成品拍賣現價','拍賣手續費','預估淨利','無法估算','目前無刊登價格','產量不固定或未知'],
 en:['Material cost','Auction price','Auction fee','Est. profit','Unavailable','No listing','Variable or unknown yield'],
 ko:['재료 예상 비용','완제품 경매가','경매 수수료','예상 순이익','계산 불가','등록된 가격 없음','생산량 변동 또는 미상'],
};
export function CraftProfit({recipe,market,prices}:Props&{prices:ReadonlyMap<number,number>}){
 const {locale}=useI18n();
 const [materials,product,cut,profit,unknown,missing,yieldNote]=labels[locale];
 const {rate,unit,known,cost,fee,net,percent}=craftProfit(recipe,prices,market);
 const sign=net===null||net===0?'':net>0?'+':'−';
 const count=recipe.reagents.length;
 const partial=locale==='en'?'materials priced':locale==='ko'?'재료 가격 확인':'種材料有價格，缺價材料未計入';
 return <Stack gap="1.5" borderTopWidth="1px" pt="2" fontSize="sm" fontVariantNumeric="tabular-nums">
  <Flex justify="space-between" gap="2"><span>{materials}</span>{known?<Price value={cost}/>:unknown}</Flex>
  {known<count&&<Text fontSize="xs" color="fg.muted">{known} / {count} {partial}</Text>}
  {recipe.craftedItem&&<>
   <Flex justify="space-between" gap="2" wrap="wrap"><span>{product}</span>{unit&&unit>0?<span><Price value={unit}/>{recipe.quantity&&recipe.quantity>1&&fee!==null?' × '+recipe.quantity:''}</span>:missing}</Flex>
   <Flex justify="space-between" gap="2" wrap="wrap"><span>{cut} ({rate}%)</span>{fee!==null?<Price value={fee}/>:unit?yieldNote:unknown}</Flex>
   <Flex justify="space-between" align="center" gap="1" wrap="wrap" pt="1.5" borderTopWidth="1px" fontWeight="600">
    <span>{profit}</span>
    {net!==null&&percent!==null?<Flex ml="auto" align="center" gap="2">
     <Text as="span" fontSize="xs" color={net>0?'red.fg':net<0?'green.fg':'fg'}>{sign}{Number(Math.abs(percent).toFixed(2))}%</Text>
     <span><Price value={Math.abs(net)}/></span>
    </Flex>:unknown}
   </Flex>
  </>}
 </Stack>;
}

export function RecipeProfit({recipe,market}:Props){
 const {t}=useI18n();
 const [prices,setPrices]=useState<Map<number,number>|null|undefined>(()=>materialPriceCache.peek(market));
 useEffect(()=>{
  let active=true;
  materialPriceCache.get(market).then(value=>{if(active)setPrices(value);},()=>{if(active)setPrices(null);});
  return ()=>{active=false;};
 },[market]);
 return prices?<CraftProfit recipe={recipe} market={market} prices={prices}/>:<Text fontSize="xs" className={prices===undefined?'material-price-loading':undefined}>{t(prices===null?'材料價格暫時無法載入。':'材料價格載入中…')}</Text>;
}
