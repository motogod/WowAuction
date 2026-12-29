'use client';
import {CraftProfit} from './craft-profit';
import {useI18n} from '@/components/i18n-provider';
import {useEffect,useState} from 'react';
import {Badge,Box,Button,Collapsible,Flex,HStack,Separator,Skeleton,Stack,Text} from '@chakra-ui/react';
import {ItemTypeMenu} from './item-type-menu';
import {ItemName} from './item-name';
import {PackageSearch} from 'lucide-react';
import {iconCandidates} from '@/lib/crafting-icons';
import {craftingType} from '@/lib/crafting-types';
import type {CraftItem,CraftRecipe} from '@/lib/crafting';
import {itemCrafting,prefetchItemInfo,type CraftingInfo as Data} from '@/lib/item-info-cache';
import {Price} from './price';
import {materialPriceCache} from '@/lib/material-price-cache';
function CraftIcon({item}:{item:CraftItem}){
 const {t:ui,locale:language}=useI18n();

 const [attempt,setAttempt]=useState(0);useEffect(()=>setAttempt(0),[item.icon]);const candidates=iconCandidates(item.icon),src=candidates[attempt];
 return <Box boxSize="7" flexShrink={0} borderWidth="1px" borderRadius="sm" overflow="hidden" bg="bg.muted" display="grid" placeItems="center">{ui(src?<img key={src} onError={()=>setAttempt(n=>n+1)} src={src} alt="" width={28} height={28} loading="lazy"/>:<PackageSearch size={15}/>)}</Box>;
}

function ItemLink({item,onNavigate,children,materialQuantity,endContent}:{item:CraftItem;onNavigate:(item:CraftItem)=>void;children?:React.ReactNode;materialQuantity?:number;endContent?:React.ReactNode}){
 const {t:ui,locale:language}=useI18n();

 const material=materialQuantity!==undefined;
 const interactiveRow=material||endContent!==undefined;
 return <Button className={interactiveRow?'craft-material-link':undefined} w={interactiveRow?'full':undefined} variant="plain" h="auto" minH="8" p={interactiveRow?'1.5':'0'} justifyContent="start" textAlign="start" fontWeight="normal" whiteSpace="normal" aria-label={ui(`查看${item.name}物品介紹`)} onPointerEnter={()=>prefetchItemInfo(item.id,language)} onFocus={()=>prefetchItemInfo(item.id,language)} onClick={()=>onNavigate(item)}><CraftIcon item={item}/>{ui(children??<Text minW="0"><ItemName item={item}/></Text>)}{ui(interactiveRow&&<><Text as="span" className="craft-material-hint" ml="auto" fontSize="xs" color="teal.fg" flexShrink={0} aria-hidden="true">{ui(material?'查看材料':'查看物品')}</Text><Text as="span" fontVariantNumeric="tabular-nums" flexShrink={0}>{ui(material?`× ${materialQuantity}`:endContent)}</Text></>)}</Button>;
}
function RecipeCard({recipe,itemId,onNavigate,prices,priceStatus,marketId}:{marketId?:string;recipe:CraftRecipe;itemId:number;onNavigate:(item:CraftItem)=>void;prices:Map<number,number>;priceStatus:'loading'|'ready'|'error'|'unavailable'}){
 const {t:ui,locale:language}=useI18n();
 return <Box borderWidth="1px" borderRadius="md" p="3"><Stack gap="3"><Flex justify="space-between" gap="2" wrap="wrap"><Text fontWeight="600">{ui(recipe.name===recipe.craftedItem.name?<ItemName item={recipe.craftedItem}/>:recipe.name)}</Text><Badge>{ui(recipe.profession)}{ui(recipe.skill!==null?` ${recipe.skill}`:'')}</Badge></Flex>{ui(recipe.craftedItem.id!==itemId&&<ItemLink item={recipe.craftedItem} onNavigate={onNavigate}><Text>{ui("產物：")}<ItemName item={recipe.craftedItem}/></Text></ItemLink>)}{ui(recipe.skill===null&&<Text color="fg.muted" fontSize="xs">{ui("官方尚未提供技能門檻。")}</Text>)}{ui(recipe.quantity!==null&&<Text color="fg.muted" fontSize="xs">{ui("每次製作")}{ui(recipe.quantity)}{ui(recipe.quantityMax&&recipe.quantityMax!==recipe.quantity?`～${recipe.quantityMax}`:'')}{ui("件")}</Text>)}{ui(recipe.book?<ItemLink item={recipe.book} onNavigate={onNavigate}><Box><Text color="fg.muted" fontSize="xs">{ui("學習配方書")}</Text><Text><ItemName item={recipe.book}/></Text></Box></ItemLink>:<Text fontSize="xs" color="fg.muted">{ui("尚未收錄對應配方書；學習方式可能為訓練師、任務或其他來源。")}</Text>)}{ui(recipe.description&&<Text fontSize="xs" color="fg.muted">{ui(recipe.description)}</Text>)}<Box><Text fontSize="xs" color="fg.muted" mb="2">{ui("合成材料")}</Text>{ui(recipe.reagents.length?<Stack gap="2">{ui(recipe.reagents.map((reagent,i)=><Box key={i}><ItemLink item={reagent.item} onNavigate={onNavigate} materialQuantity={reagent.quantity}/>{ui(priceStatus==='ready'&&<Text className="material-price-reveal" fontSize="xs" color="fg.muted" ml="9">{ui(prices.has(reagent.item.id)?<>{ui('現價')} <Price value={prices.get(reagent.item.id)!}/> × {reagent.quantity} = <Price value={prices.get(reagent.item.id)!*reagent.quantity}/></>:ui('目前無刊登價格'))}</Text>)}</Box>))}{priceStatus==='ready'&&marketId&&<CraftProfit recipe={recipe} market={marketId} prices={prices}/>}{ui(priceStatus==='loading'&&<Text className="material-price-loading" fontSize="xs" color="fg.muted">{ui('材料價格載入中…')}</Text>)}{ui(priceStatus==='unavailable'&&<Text fontSize="xs" color="fg.muted">{ui('尚未選擇市場，無法估算材料價格。')}</Text>)}{ui(priceStatus==='error'&&<Text fontSize="xs" color="fg.muted">{ui('材料價格暫時無法載入。')}</Text>)}</Stack>:<Text color="fg.muted">{ui("官方未提供材料明細。")}</Text>)}</Box></Stack></Box>;
}
function UsedInRecipes({recipes,itemId,onNavigate}:{recipes:CraftRecipe[];itemId:number;onNavigate:(item:CraftItem)=>void}){
 const {t:ui,locale:language}=useI18n();

 const [type,setType]=useState('all'),[expanded,setExpanded]=useState(false);
 const counts=new Map<string,number>();for(const recipe of recipes){const label=craftingType(recipe.craftedItem);counts.set(label,(counts.get(label)??0)+1);}
 const options=[...counts.entries()].sort(([a],[b])=>a==='未分類'?1:b==='未分類'?-1:a.localeCompare(b,'zh-TW'));
 const filtered=type==='all'?recipes:recipes.filter(r=>craftingType(r.craftedItem)===type);
 const render=(list:CraftRecipe[])=>list.map(recipe=><ItemLink key={recipe.id} item={recipe.craftedItem} onNavigate={onNavigate} endContent={`需要 ${recipe.reagents.filter(r=>r.item.id===itemId).reduce((s,r)=>s+r.quantity,0)} 個`}><Box minW="0"><Text><ItemName item={recipe.craftedItem}/></Text><Text fontSize="xs" color="fg.muted">{ui(recipe.profession)}</Text></Box></ItemLink>);
 return <Stack gap="2"><Flex justify="space-between" align="center" gap="3" wrap="wrap"><Text fontWeight="600">{ui("可作為材料（")}{ui(filtered.length)}{ui("種配方）")}</Text><ItemTypeMenu label={ui('篩選用途產物類型')} value={type} onChange={value=>{setType(value);setExpanded(false);}} options={[{value:'all',label:ui('全部類型'),count:recipes.length},...options.map(([label,count])=>({value:label,label:ui(label),count}))]}/></Flex><Box key={type} className="item-info-content-enter"><Stack gap="2">{ui(render(filtered.slice(0,6)))}</Stack>{ui(filtered.length>6&&<Collapsible.Root key={type} open={expanded} onOpenChange={e=>setExpanded(e.open)} lazyMount unmountOnExit><Collapsible.Content _open={{animationDuration:'400ms',animationTimingFunction:'ease-out'}} _closed={{animationDuration:'350ms',animationTimingFunction:'ease-in-out'}} _motionReduce={{animationDuration:'0ms'}}><Stack gap="2" pt="2">{ui(render(filtered.slice(6)))}</Stack></Collapsible.Content><Collapsible.Trigger asChild><Button size="xs" variant="plain" mt="2" alignSelf="start">{ui(expanded?'收合':'看更多')}</Button></Collapsible.Trigger></Collapsible.Root>)}</Box></Stack>;
}
export function ItemCrafting({itemId,onNavigate,marketId}:{itemId:number;onNavigate:(item:CraftItem)=>void;marketId?:string}){
 const {t:ui,locale:language}=useI18n();

 const [data,setData]=useState<Data|undefined>(()=>itemCrafting.peek(itemId,language)),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const [prices,setPrices]=useState<Map<number,number>>(()=>marketId?materialPriceCache.peek(marketId)??new Map():new Map()),[priceStatus,setPriceStatus]=useState<'loading'|'ready'|'error'|'unavailable'>(()=>marketId&&materialPriceCache.peek(marketId)?'ready':'loading');
 useEffect(()=>{let active=true;itemCrafting.get(itemId,language).then(result=>{if(active)setData(result);}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[itemId,retry,language]);
 useEffect(()=>{if(!data?.recipes.length)return;if(!marketId){setPriceStatus('unavailable');return;}const cached=materialPriceCache.peek(marketId);if(cached){setPrices(cached);setPriceStatus('ready');return;}let active=true;setPriceStatus('loading');materialPriceCache.get(marketId).then(value=>{if(active){setPrices(value);setPriceStatus('ready');}}).catch(()=>{if(active)setPriceStatus('error');});return()=>{active=false;};},[marketId,!!data?.recipes.length]);
 if(data&&(data.status==='unavailable'||(!data.recipes.length&&!data.usedIn.length)))return null;
 return <><Separator/><Stack gap="3" fontSize="sm"><Text fontWeight="600">{ui("製作與用途")}</Text>{ui(error?<><Text color="fg.muted">{ui("製作資料暫時無法載入。")}</Text><Button size="xs" variant="outline" alignSelf="start" onClick={()=>{setError(false);setRetry(n=>n+1);}}>{ui("重試")}</Button></>:!data?<Skeleton h="16"/>:<>{ui(data.recipes.length>0&&<Stack gap="3">{ui(data.recipes.map((recipe,i)=><RecipeCard marketId={marketId} key={i} recipe={recipe} itemId={itemId} onNavigate={onNavigate} prices={prices} priceStatus={priceStatus}/>))}</Stack>)}{ui(data.usedIn.length>0&&<UsedInRecipes key={`${itemId}:${language}`} recipes={data.usedIn} itemId={itemId} onNavigate={onNavigate}/>)}</>)}</Stack></>;
}
