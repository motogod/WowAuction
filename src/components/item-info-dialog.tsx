'use client';
import {useI18n} from '@/components/i18n-provider';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Box,Button,CloseButton,Dialog,Flex,HStack,IconButton,Portal,Separator,Skeleton,Stack,Text} from '@chakra-ui/react';
import {ArrowLeft,PackageSearch,Search} from 'lucide-react';
import {useAuctionAvailability} from '@/hooks/use-auction-availability';
import {ItemSources} from './item-sources';
import {ItemCrafting} from './item-crafting';
import {ItemName} from './item-name';
import {ItemProperties} from './item-properties';
import type {Listing} from '@/lib/model';
import type {CraftItem} from '@/lib/crafting';
import type {ItemDetail} from '@/lib/item-detail';
import {itemQualityColors,itemQualityNames,parseItemQuality} from '@/lib/item-quality';
import {itemDetails} from '@/lib/item-info-cache';
export function ItemInfoDialog({item,onClose,onViewMarket,canViewMarket,marketId}:{item:Listing|null;onClose:()=>void;onViewMarket:(item:Listing)=>void;canViewMarket?:(item:Listing)=>boolean;marketId?:string}){
 const {t:ui,locale:language}=useI18n();

 return <Dialog.Root open={!!item} onOpenChange={e=>{if(!e.open)onClose();}} placement="center" size="md" scrollBehavior="inside"><Portal><Dialog.Backdrop/><Dialog.Positioner>{ui(item&&<ItemInfoSession key={`${item.itemId}:${marketId??''}`} initial={item} onViewMarket={onViewMarket} canViewMarket={canViewMarket} marketId={marketId}/>)}</Dialog.Positioner></Portal></Dialog.Root>;
}
function ItemInfoSession({initial,onViewMarket,canViewMarket,marketId}:{initial:Listing;onViewMarket:(item:Listing)=>void;canViewMarket?:(item:Listing)=>boolean;marketId?:string}){
 const {t:ui,locale:language}=useI18n();

 const availability=useAuctionAvailability(marketId,true);
 const [history,setHistory]=useState<Listing[]>([initial]);const item=history[history.length-1];const body=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(body.current)body.current.scrollTop=0;},[item.itemId]);
 const navigate=(next:CraftItem)=>{if(next.id===item.itemId)return;const saved=itemDetails.peek(next.id,language);setHistory(previous=>[...previous,{id:String(next.id),itemId:next.id,name:saved?.name??next.name,localized:next.localized,english:next.english??'',category:saved?.category??'',icon:saved?.icon??next.icon??undefined,quality:saved?.quality??next.quality,quantity:0,unitPrice:null,bid:null}]);};
 return <Dialog.Content className="item-info-dialog" mx="4"><Dialog.Header style={{borderBottom:0,boxShadow:'none'}} alignItems="center" justifyContent="space-between"><HStack gap="2">{ui(history.length>1&&<IconButton className="item-info-back-enter" size="xs" variant="ghost" aria-label={ui(`返回${history[history.length-2].name}`)} onClick={()=>setHistory(previous=>previous.slice(0,-1))}><ArrowLeft size={18}/></IconButton>)}<Dialog.Title>{ui("物品介紹")}</Dialog.Title></HStack><Dialog.CloseTrigger asChild position="static" flexShrink={0}><CloseButton size="sm" aria-label={ui("關閉物品介紹")}/></Dialog.CloseTrigger></Dialog.Header><Dialog.Body ref={body} pb="6"><ItemInfo key={`${item.itemId}:${language}`} item={item} marketId={marketId} onNavigate={navigate}/></Dialog.Body><Dialog.Footer style={{borderTop:0,boxShadow:'none'}}>{(marketId?availability.has(item.itemId):!!canViewMarket?.(item))&&(!canViewMarket||canViewMarket(item))&&<Button size="sm" colorPalette="teal" onClick={()=>onViewMarket(item)}><Search size={15}/>{ui("拍賣場")}</Button>}<Dialog.ActionTrigger asChild><Button size="sm" variant="outline">{ui("關閉")}</Button></Dialog.ActionTrigger></Dialog.Footer></Dialog.Content>;
}
export function ItemInfo({item,onNavigate,marketId}:{item:Listing;onNavigate:(item:CraftItem)=>void;marketId?:string}){
 const {t:ui,locale:language}=useI18n();

 const [data,setData]=useState<ItemDetail|undefined>(()=>itemDetails.peek(item.itemId,language)),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;itemDetails.get(item.itemId,language).then(result=>{if(active)setData(result);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[item.itemId,retry,language]);
 const icon=data?.icon??item.icon;
 const quality=parseItemQuality(data?.quality??item.quality);
 const colors=quality?itemQualityColors[quality]:null;
 const glow=!!icon&&!!quality&&!['POOR','COMMON'].includes(quality);
 return <Stack key={data?'ready':'loading'} className="item-info-content-enter" gap="5"><HStack align="start" gap="4"><Box className="item-quality-frame" data-quality={glow?quality:undefined} style={colors?{'--item-frame-light':colors.light,'--item-frame-dark':colors.dark} as CSSProperties:undefined} boxSize="16" flexShrink={0} borderWidth="1px" borderRadius="md" bg="bg.muted" display="grid" placeItems="center"><Box boxSize="full" borderRadius="inherit" overflow="hidden" display="grid" placeItems="center">{ui(icon?<img src={icon} alt={ui(data?.name??item.name)} width={64} height={64}/>:<PackageSearch size={28}/>)}</Box></Box><Stack gap="1"><Text fontWeight="600" fontSize="lg"><ItemName item={data??item}/></Text>{ui(data?.quality&&<Text fontSize="sm" color="fg.muted">{ui(itemQualityNames[data.quality])}{ui(data.category?` · ${data.category}`:'')}</Text>)}</Stack></HStack>
 {ui(!data&&!error?<Stack gap="3"><Skeleton h="4"/><Skeleton h="4" w="80%"/><Skeleton h="4" w="65%"/></Stack>:error?<Box role="alert"><Text color="fg.muted" mb="3">{ui(error)}</Text><Button size="sm" variant="outline" onClick={()=>{setError('');setRetry(x=>x+1);}}>{ui("重新嘗試")}</Button></Box>:data&&<><Separator/><ItemProperties data={data} onNavigate={onNavigate} showSet marketId={marketId}/></>) }
 <ItemSources key={`sources-${item.itemId}:${language}`} itemId={item.itemId} onNavigate={onNavigate}/><ItemCrafting key={`${item.itemId}:${language}`} itemId={item.itemId} marketId={marketId} onNavigate={onNavigate}/>
 </Stack>;
}
