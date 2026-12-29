'use client';
import {initialMarket,rememberMarket} from '@/lib/market-preference';
import {useI18n} from '@/components/i18n-provider';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {Box,Container,Flex,HStack,Text} from '@chakra-ui/react';
import {RefreshButton} from '@/components/refresh-button';
import {MarketHighlights} from '@/components/market-highlights';
import {StickyMarketRow} from '@/components/sticky-market-row';
import {MarketSelector} from '@/components/market-selector';
import {SiteHeader} from '@/components/site-header';
import {ItemInfoDialog} from '@/components/item-info-dialog';
import {useMarketData} from '@/hooks/use-market-data';
import {selectableMarkets,switchMarket,switchRegion,classifyMarket} from '@/lib/markets';
import {auctionLink} from '@/lib/auction-link';
import {itemDisplayName} from '@/lib/locales';
import type {Listing,ServerType,Faction} from '@/lib/model';
export default function MarketOverview(){
 const {t:ui,locale:language}=useI18n();

 const router=useRouter();
 const selectors=useRef<HTMLDivElement>(null);
 const [market,setMarket]=useState(''),[initialized,setInitialized]=useState(false),[refresh,setRefresh]=useState(0),[infoItem,setInfoItem]=useState<Listing|null>(null);
 useEffect(()=>{let active=true;const params=new URLSearchParams(location.search);if(params.has('q')){router.replace(auctionLink(params.get('market')??undefined,params.get('q')??undefined));return;}initialMarket(params).then(id=>{if(!active)return;setMarket(id);setInitialized(true);});return()=>{active=false;};},[router]);
 const state=useMarketData(market,initialized,refresh),data=state.data&&(!market||state.data.marketId===market)?state.data:undefined;
 const current=state.markets.find(m=>m.id===(market||data?.marketId))??(market?classifyMarket({id:market,label:'',faction:'alliance'}):state.markets.find(m=>m.id==='tw-house-110')??state.markets[0]);
 useEffect(()=>{if(initialized&&current?.id)rememberMarket(current.id);},[initialized,current?.id]);
 useEffect(()=>{if(!initialized||!current)return;const params=new URLSearchParams({market:current.id});history.replaceState(null,'',`/market?${params}`);},[initialized,current?.id]);
 const change=(selection:{serverType?:ServerType;faction?:Faction})=>{const next=switchMarket(selectableMarkets(state.markets,current),current,selection);if(next){setMarket(next.id);setInfoItem(null);}};
 const viewMarket=(item:Listing)=>{router.push(auctionLink(data?.marketId??current?.id,itemDisplayName(item,language)));};
 return <Box className="sky-home" minH="100vh" bg="bg" color="fg" fontFamily="Arial, 'PingFang TC', 'Microsoft JhengHei', sans-serif" colorPalette="teal"><SiteHeader onRegionChange={region=>{setMarket(switchRegion(state.markets,current,region).id);setInfoItem(null);}} active="home" onRefresh={()=>setRefresh(n=>n+1)} refreshPending={state.fetching} marketId={current?.id||market||undefined} demo={data?.mode==='demo'}/><Container as="main" maxW="1580px" px={{base:4,md:6,xl:8,'2xl':12}} py={{base:6,md:9}}><Flex justify="space-between" align="center" gap="4" flexWrap="wrap" mb="6"><Box ref={selectors} w={{base:'full',sm:'auto'}}><MarketSelector markets={state.markets} current={current} onChange={change} compact/></Box><HStack hideBelow="md" gap="3"><Text fontSize="xs" color="fg.muted" hideBelow="md">{ui(data?.updatedAt?`${new Date(data.updatedAt).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})} 更新`:'')}</Text><RefreshButton loading={state.fetching} onRefresh={()=>setRefresh(n=>n+1)}/></HStack></Flex>{ui(state.error&&<Box role="alert" fontSize="sm" color="orange.fg" bg="orange.subtle" p="3" borderRadius="md" mb="5">{ui(state.error)}</Box>)}<MarketHighlights selector={selectors} currentMarket={current} key={current?.id??'loading'} data={data} loading={state.loading} refresh={refresh} onItem={setInfoItem} onViewMarket={viewMarket}/><StickyMarketRow market={current} selector={selectors} floatingOnly/></Container><ItemInfoDialog marketId={current?.id||market||undefined} item={infoItem} onClose={()=>setInfoItem(null)} onViewMarket={viewMarket}/></Box>;
}
