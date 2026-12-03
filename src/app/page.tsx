'use client';
import {rememberedMarket,rememberMarket} from '@/lib/market-preference';
import {initialPreferences} from '@/lib/initial-preferences';
import {useI18n} from '@/components/i18n-provider';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {Box,Button,Container,Flex,HStack,Text} from '@chakra-ui/react';
import {RefreshCw} from 'lucide-react';
import {AboutAuthor} from '@/components/about-author';
import {MarketHighlights} from '@/components/market-highlights';
import {MarketSelector} from '@/components/market-selector';
import {SiteHeader} from '@/components/site-header';
import {ItemInfoDialog} from '@/components/item-info-dialog';
import {useMarketData} from '@/hooks/use-market-data';
import {selectableMarkets,switchMarket,switchRegion,classifyMarket,normalizeMarketId} from '@/lib/markets';
import {auctionLink} from '@/lib/auction-link';
import {itemDisplayName} from '@/lib/locales';
import type {Listing,ServerType,Faction} from '@/lib/model';
export default function Home(){
 const {t:ui,locale:language}=useI18n();

 const router=useRouter();
 const [market,setMarket]=useState(''),[initialized,setInitialized]=useState(false),[refresh,setRefresh]=useState(0),[infoItem,setInfoItem]=useState<Listing|null>(null);
 useEffect(()=>{let active=true;const params=new URLSearchParams(location.search);if(params.has('q')){router.replace(auctionLink(params.get('market')??undefined,params.get('q')??undefined));return;}initialPreferences().then(settings=>{if(!active)return;setMarket(normalizeMarketId(params.get('market')||rememberedMarket()||`${settings.region}-house-110`));setInitialized(true);});return()=>{active=false;};},[router]);
 const state=useMarketData(market,initialized,refresh),data=state.data&&(!market||state.data.marketId===market)?state.data:undefined;
 const current=state.markets.find(m=>m.id===(market||data?.marketId))??(market?classifyMarket({id:market,label:'',faction:'alliance'}):state.markets.find(m=>m.id==='tw-house-110')??state.markets[0]);
 useEffect(()=>{if(initialized&&current?.id)rememberMarket(current.id);},[initialized,current?.id]);
 useEffect(()=>{if(!initialized||!current)return;history.replaceState(null,'',`/?${new URLSearchParams({market:current.id})}`);},[initialized,current?.id]);
 const change=(selection:{serverType?:ServerType;faction?:Faction})=>{const next=switchMarket(selectableMarkets(state.markets,current),current,selection);if(next){setMarket(next.id);setInfoItem(null);}};
 const viewMarket=(item:Listing)=>{router.push(auctionLink(data?.marketId??current?.id,itemDisplayName(item,language)));};
 return <Box minH="100vh" bg="bg" color="fg" fontFamily="Arial, 'PingFang TC', 'Microsoft JhengHei', sans-serif" colorPalette="teal"><SiteHeader onRegionChange={region=>{setMarket(switchRegion(state.markets,current,region).id);setInfoItem(null);}} active="home" marketId={current?.id||market||undefined} demo={data?.mode==='demo'}/><Container as="main" maxW="1920px" px={{base:4,md:6,xl:8,'2xl':12}} py={{base:6,md:9}}><Flex justify="space-between" align="center" gap="4" flexWrap="wrap" mb="6"><MarketSelector markets={state.markets} current={current} onChange={change} compact/><HStack gap="3"><Text fontSize="xs" color="fg.muted" hideBelow="md">{ui(data?.updatedAt?`${new Date(data.updatedAt).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})} 更新`:'')}</Text><Button size="sm" variant="outline" loading={state.fetching} onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={15}/>{ui("重新整理")}</Button></HStack></Flex>{ui(state.error&&<Box role="alert" fontSize="sm" color="orange.fg" bg="orange.subtle" p="3" borderRadius="md" mb="5">{ui(state.error)}</Box>)}<MarketHighlights key={current?.id??'loading'} data={data} loading={state.loading} refresh={refresh} onItem={setInfoItem} onViewMarket={viewMarket}/><AboutAuthor/></Container><ItemInfoDialog item={infoItem} onClose={()=>setInfoItem(null)} onViewMarket={viewMarket}/></Box>;
}
