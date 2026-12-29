'use client';
import {Support} from '@/components/support';
import dynamic from 'next/dynamic';
import {initialMarket,rememberMarket} from '@/lib/market-preference';
import {useI18n} from '@/components/i18n-provider';

import {useDeferredValue,useEffect,useId,useMemo,useRef,useState} from 'react';
import {OPEN_AUCTION_FILTERS} from '@/lib/ui-events';
import {OPEN_ALERT_ITEM_EVENT} from '@/components/in-app-alerts';
import {AlertToggle} from '@/components/alert-toggle';
import {watchParticles} from '@/components/watch-particles';
import {PriceAlertDialog,type PriceAlertTarget} from '@/components/price-alert-dialog';
import {RefreshButton} from '@/components/refresh-button';
import {useRefreshFeedback} from '@/hooks/use-refresh-feedback';
import {useSearchTarget} from '@/hooks/use-search-target';
import {WatchToggle} from '@/components/watch-toggle';
import {useWatchlist} from '@/hooks/use-watchlist';
import {useWatchedMarkets} from '@/hooks/use-watched-markets';
import {scopedWatchRows,watchKey,samePriceAlert} from '@/lib/watchlist';
import {MarketBadges} from '@/components/market-badges';
import {AuctionTable} from '@/components/auction-table';
import {TopicFilter} from '@/components/topic-filter';
import {itemTopics,topicItemSet,type ItemTopic} from '@/lib/item-topics';
import {MarketSelector} from '@/components/market-selector';
import {SiteHeader} from '@/components/site-header';
import {PriceAlertHint} from '@/components/price-alert-hint';
import {MobileAutoHideRow} from '@/components/mobile-auto-hide-row';
import {StickyMarketRow} from '@/components/sticky-market-row';
import {MarketScopeTabs} from '@/components/market-scope-tab';
import {useRecentSearches} from '@/hooks/use-recent-searches';
import {useRowAnimation} from '@/hooks/use-row-animation';
import {isStaleMarket,StaleMarketRefreshGate} from '@/lib/stale-market-refresh';
import {useMarketData} from '@/hooks/use-market-data';
import {Badge,Box,Button,CloseButton,Container,Dialog,Field,Flex,Heading,HStack,IconButton,Input,Portal,Separator,Skeleton,Stack,Table,Text} from '@chakra-ui/react';
import {ArrowLeft,ArrowDown,ArrowDownUp,ChevronDown,ChevronLeft,ChevronRight,Clock3,Database,Filter,PackageSearch,Search,X} from 'lucide-react';
import {compareMarketRows,nextMarketSort,type MarketSort,type SortKey} from '@/lib/market-sort';
import {PriceHistory} from '@/components/price-history';
import {matchesItemSearch,exactItemSearch} from '@/lib/item-search';
import {marketRows} from '@/lib/market-rows';
import {LastTrade} from '@/components/last-trade';
import {ItemPreviewTooltip} from '@/components/item-preview-tooltip';
import {ItemInfoDialog} from '@/components/item-info-dialog';
import {DayTrend,WeeklyDeviation,useDayTrends,useWatchedDayTrends} from '@/components/day-trend';
import {QualityFilter} from '@/components/quality-filter';
import {matchesQuality,type FilterQuality} from '@/lib/quality-filter';
import {CategoryTree} from '@/components/category-tree';
import {categoryCounts,type CategoryNode,buildCategoryTree,matchesItemCategory,categoryBreadcrumb,itemCategoryPath,findCategory} from '@/lib/item-categories';
import {prefetchItemInfo} from '@/lib/item-info-cache';
import {ItemName} from '@/components/item-name';
import {Price} from '@/components/price';
import {itemDisplayName} from '@/lib/locales';
import {type Listing,type ServerType,type Faction} from '@/lib/model';
import {switchMarket,selectableMarkets,switchRegion,classifyMarket} from '@/lib/markets';

function SortableColumn({column,label,sort,onSort,hintKey}:{column:SortKey;label:string;sort:MarketSort|null;onSort:(key:SortKey)=>void;hintKey?:string}){
 const {t:ui,locale:language}=useI18n();

 const active=sort?.key===column;
 const direction=active?sort.direction:null;
 const next=direction==='desc'?'由低到高':'由高到低';
 return <Table.ColumnHeader textAlign="end" whiteSpace="nowrap" aria-sort={direction==='asc'?'ascending':direction==='desc'?'descending':'none'} title={ui(column==='lastTrade'?'最近一期推估成交均價與距今時間，非確認成交；點擊依推估區間結束時間排序':column==='estimate'?'最近 24 小時的數量加權成交均價':undefined)}>
  <Button variant="plain" size="xs" h="auto" py="1" px="0" mr={column==='price'?'9':undefined} color={active?'teal.fg':'fg.muted'} fontWeight={active?'600':'500'} aria-label={ui(`${label}：${direction?`目前${direction==='desc'?'由高到低':'由低到高'}，`:''}點擊${next}排序`)} onClick={()=>onSort(column)}>
   {ui(label)}<Box as="span" display="inline-flex" transform={direction==='asc'?'rotate(180deg)':'rotate(0deg)'} transition="transform 180ms ease" _motionReduce={{transition:'none'}}>{ui(active?<ArrowDown size={13}/>:<ArrowDownUp size={13}/>)}</Box>
  </Button>
  {ui(column==='price'&&<Text fontSize="10px" fontWeight="normal" color="fg.muted" lineHeight="short" mt="0.5" mr="9"><PriceAlertHint key={hintKey} label={ui("點價格設提醒")}/></Text>)}
 </Table.ColumnHeader>;
}

function ItemIcon({item,exact=false}:{item:Listing;exact?:boolean}){
 const {t:ui,locale:language}=useI18n();

 return <ItemPreviewTooltip item={{id:item.itemId,name:itemDisplayName(item,language),icon:item.icon,quality:item.quality}}><Box data-item-icon="" data-search-exact={exact?'true':undefined} position="relative" flexShrink={0} boxSize="9" borderRadius="sm" bg="bg.muted" borderWidth="1px" display="grid" placeItems="center" color="fg.muted">
  <Box boxSize="full" borderRadius="inherit" overflow="hidden" display="grid" placeItems="center">{ui(item.icon?<img src={item.icon} alt="" width={36} height={36} loading="lazy"/>:<PackageSearch size={18}/>)}</Box>
  {ui(['top-left','top-right','bottom-left','bottom-right'].map(corner=><Box as="span" key={corner} data-lock-corner={corner} className={`search-lock-corner search-lock-${corner}`} aria-hidden="true"/>))}
 </Box></ItemPreviewTooltip>;
}

const RecipesView=dynamic(()=>import('@/components/recipes-view'));

export default function AuctionPage(){
 const recipeIconFilterId=`recipe-icon-cutout-${useId().replaceAll(':','')}`;
 const {t:ui,locale:language}=useI18n();

 const [showRecipes,setShowRecipes]=useState(false),[recipesOpened,setRecipesOpened]=useState(false),[recipeQuery,setRecipeQuery]=useState('');
 const [recipeCategorySlot,setRecipeCategorySlot]=useState<HTMLDivElement|null>(null);
 useEffect(()=>{try{const saved=JSON.parse(sessionStorage.getItem('recipes-view-v1')??'null');if(typeof saved?.query==='string')setRecipeQuery(saved.query);}catch{}},[]);
 const popularControls=useRef<HTMLDivElement>(null);
 const [extraHeights,setExtraHeights]=useState({market:36,recipes:48});
 useEffect(()=>{const measure=()=>setExtraHeights({market:(popularControls.current?.offsetHeight??24)+12,recipes:recipeCategorySlot?.offsetHeight||48});const observer=new ResizeObserver(measure);if(popularControls.current)observer.observe(popularControls.current);if(recipeCategorySlot)observer.observe(recipeCategorySlot);measure();return()=>observer.disconnect();},[recipeCategorySlot]);
 const backToAuctions=()=>setShowRecipes(false);
 const [topic,setTopic]=useState<ItemTopic>('all');
 const [mobileFiltersOpen,setMobileFiltersOpen]=useState(false),[filterDialogClosing,setFilterDialogClosing]=useState(false);
 useEffect(()=>{
  const open=()=>setMobileFiltersOpen(true),wide=matchMedia('(min-width: 1024px)');
  const resize=()=>{if(wide.matches)setMobileFiltersOpen(false);};
  window.addEventListener(OPEN_AUCTION_FILTERS,open);wide.addEventListener('change',resize);
  return()=>{window.removeEventListener(OPEN_AUCTION_FILTERS,open);wide.removeEventListener('change',resize);};
 },[]);
 const selector=useRef<HTMLDivElement>(null);
 const [selectorWidth,setSelectorWidth]=useState(560),[selectorHeight,setSelectorHeight]=useState<number>();
 useEffect(()=>{const element=selector.current;if(!element)return;const measure=()=>{setSelectorWidth(element.scrollWidth);setSelectorHeight(element.offsetHeight);};measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();},[]);
 const controls=useRef<HTMLDivElement>(null);
 useEffect(()=>{const element=controls.current;if(!element)return;const measure=()=>element.parentElement?.style.setProperty('--auction-controls-height',`${Math.ceil(element.getBoundingClientRect().height)}px`);measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();},[showRecipes]);
 const [typedQuery,setTypedQuery]=useState('');
 const [scope,setScope]=useState<'active'|'all'|'watch'>('active');
 const watchlist=useWatchlist();
 const watchedIds=useMemo(()=>new Set(watchlist.items.map(i=>watchKey(i))),[watchlist.items]);
 const [infoItem,setInfoItem]=useState<Listing|null>(null);
 const [alertTarget,setAlertTarget]=useState<PriceAlertTarget|null>(null);
 const [removeTarget,setRemoveTarget]=useState<Listing|null>(null);
 const [alertBurst,setAlertBurst]=useState<{key:string;sequence:number;newWatch:boolean;origin:DOMRect}|null>(null);
 const [alertEdit,setAlertEdit]=useState<{key:string;sequence:number}|null>(null);
 useEffect(()=>{if(!alertEdit)return;const timer=setTimeout(()=>setAlertEdit(previous=>previous===alertEdit?null:previous),750);return()=>clearTimeout(timer);},[alertEdit]);
 const watchedItems=useMemo(()=>new Map(watchlist.items.map(item=>[watchKey(item),item])),[watchlist.items]);
 useEffect(()=>{
  if(!alertBurst)return;
  const cleanups:(()=>void)[]=[];
  const frame=requestAnimationFrame(()=>{
   const row=Array.from(document.querySelectorAll<HTMLElement>('[data-watch-key]')).find(row=>row.dataset.watchKey===alertBurst.key);
   const origin=(selector:string)=>{const element=row?.querySelector<HTMLElement>(selector);if(element){const rect=element.getBoundingClientRect();if(rect.top>=0&&rect.bottom<=window.innerHeight&&rect.left>=0&&rect.right<=window.innerWidth)return element;}return alertBurst.origin;};
   if(alertBurst.newWatch)cleanups.push(watchParticles(origin('[data-watch-toggle]'),'star'));
   cleanups.push(watchParticles(origin('[data-alert-toggle]'),'bell'));
  });
  const timer=setTimeout(()=>setAlertBurst(previous=>previous===alertBurst?null:previous),1800);
  return()=>{clearTimeout(timer);cancelAnimationFrame(frame);cleanups.forEach(cleanup=>cleanup());};
 },[alertBurst]);
 const [now,setNow]=useState(0);
 useEffect(()=>{setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(timer);},[]);
 const [market,setMarket]=useState(''),[q,setQ]=useState(''),[category,setCategory]=useState('all'),[qualities,setQualities]=useState<FilterQuality[]>([]),[sort,setSort]=useState<MarketSort|null>({key:'price',direction:'desc'}),[selected,setSelected]=useState<string|null>(null),[refresh,setRefresh]=useState(0),[initialized,setInitialized]=useState(false),[page,setPage]=useState(1);
 useEffect(()=>{const open=(event:Event)=>{const detail=(event as CustomEvent<{marketId:string;query:string}>).detail;if(!detail||!/^(tw|us|eu|kr)-house-\d+$/.test(detail.marketId)||typeof detail.query!=='string')return;setMarket(detail.marketId);setQ(detail.query);setTypedQuery('');setScope('active');setCategory('all');setTopic('all');setQualities([]);setPage(1);setSelected(null);setInfoItem(null);setAlertTarget(null);setRefresh(value=>value+1);};window.addEventListener(OPEN_ALERT_ITEM_EVENT,open);return()=>window.removeEventListener(OPEN_ALERT_ITEM_EVENT,open);},[]);
 const searchQuery=useDeferredValue(q);
 useEffect(()=>{let active=true;const p=new URLSearchParams(location.search);initialMarket(p).then(id=>{if(!active)return;setMarket(id);if(p.get('alert')==='1')setRefresh(value=>value+1);setQ(p.get('q')??'');setInitialized(true);});return()=>{active=false;};},[]);

 useEffect(()=>{if(!initialized)return;const p=new URLSearchParams();if(market)p.set('market',market);if(searchQuery)p.set('q',searchQuery);history.replaceState(null,'',`${location.pathname}${p.size?'?'+p:''}`);},[market,searchQuery,initialized]);
 useEffect(()=>setPage(1),[q,category,sort,market,qualities,topic]);
 useEffect(()=>{if(category==='unknown')setCategory('all');},[category]);
 const dataMarket=useDeferredValue(market)||market;
 const marketState=useMarketData(dataMarket,initialized,refresh);
 const {markets}=marketState;
 const data=marketState.data&&(!market||marketState.data.marketId===market)?marketState.data:undefined;
 const error=dataMarket===market?marketState.error:'';
 const loading=!data&&!error,fetching=dataMarket!==market||marketState.fetching;
 const [staleRefreshGate]=useState(()=>new StaleMarketRefreshGate());
 const refreshStale=()=>{if(initialized&&!showRecipes&&data?.marketId===market&&staleRefreshGate.request(data,fetching))setRefresh(value=>value+1);};
 const current=markets.find(m=>m.id===(market||data?.marketId))??(market?classifyMarket({id:market,label:'',faction:'alliance'}):markets.find(m=>m.id==='tw-house-110')??markets[0]);
 useEffect(()=>{if(initialized&&current?.id)rememberMarket(current.id);},[initialized,current?.id]);
 const choices=selectableMarkets(markets,current);
 const changeSelection=(change:{serverType?:ServerType;faction?:Faction})=>{const next=switchMarket(choices,current,change);if(next){setMarket(next.id);setSelected(null);setPage(1);}};
 const activeRows=useMemo(()=>marketRows(data?.listings??[],[],false),[data?.listings]);
 const allRows=useMemo(()=>marketRows(data?.listings??[],data?.catalog??[],true),[data?.listings,data?.catalog]);
 const watchedMarkets=useWatchedMarkets(watchlist.items,scope==='watch',refresh,marketState.getSnapshot,data);
 const watchRows=useMemo(()=>scopedWatchRows(watchlist.items,watchedMarkets.snapshots),[watchlist.items,watchedMarkets.snapshots]);
 const groupedRows=scope==='active'?activeRows:scope==='watch'?watchRows:allRows;

 const topicSet=useMemo(()=>topicItemSet(data?.topicItems,topic),[data?.topicItems,topic]);
 const topicCounts=useMemo(()=>Object.fromEntries(itemTopics.map(t=>{
  const sets=new Map<string,Set<number>|null>();
  const defaultIds=topicItemSet(data?.topicItems,t.id);
  return [t.id,groupedRows.filter(row=>{let ids=defaultIds;if(row.scoped){const key=row.item.watchMarket?.id??'unbound';if(!sets.has(key))sets.set(key,topicItemSet(row.source?.topicItems,t.id));ids=sets.get(key)!;}return (!ids||ids.has(row.item.itemId))&&matchesQuality(row.item.quality,qualities);}).length];
 })),[data?.topicItems,groupedRows,qualities]);
 const rows=useMemo(()=>{
  const query=searchQuery.toLowerCase().trim();
  const scopedTopics=new Map<string,Set<number>|null>();
  const filtered=groupedRows.filter(row=>{const {item}=row;let ids=topicSet;if(row.scoped){const key=item.watchMarket?.id??'unbound';if(!scopedTopics.has(key))scopedTopics.set(key,topicItemSet(row.source?.topicItems,topic));ids=scopedTopics.get(key)!;}return (!ids||ids.has(item.itemId))&&matchesItemCategory(item.classification,category)&&matchesQuality(item.quality,qualities)&&matchesItemSearch(item,query);});
  const ranks=new Map(filtered.map(row=>[watchKey(row.item),exactItemSearch(row.item,query)?0:1]));
  return filtered.sort((a,b)=>ranks.get(watchKey(a.item))!-ranks.get(watchKey(b.item))!||compareMarketRows(a,b,sort,data?.estimates,data?.averages24h??{}));
 },[groupedRows,searchQuery,category,sort,data?.estimates,data?.averages24h,qualities,topicSet,topic]);
 const {terms:recentTerms,remember:rememberSearch,clear:clearRecentSearches}=useRecentSearches({query:searchQuery,enabled:!showRecipes&&!!typedQuery&&typedQuery===q,ready:!!data&&!fetching&&q===searchQuery,hasResults:rows.length>0});
 const trendSource='live' as const;
 const visibleIds=useMemo(()=>rows.slice((page-1)*50,page*50).map(r=>r.item.itemId),[rows,page]);
 const animatedRows=useRowAnimation(rows.slice((page-1)*50,page*50).map(row=>watchKey(row.item)).join(','),scope==='watch'?'watch':current?.id??'');
 const refreshLight=useRefreshFeedback(marketState.refreshFeedback,current?.id??'',animatedRows);
 const exactIds=rows.slice((page-1)*50,page*50).filter(row=>exactItemSearch(row.item,searchQuery)).map(row=>row.item.itemId);
 useSearchTarget(animatedRows,searchQuery,current?.id??'',exactIds,loading||q!==searchQuery);
 const trends=useDayTrends(loading||scope==='watch'?'':current?.id??'',visibleIds,trendSource,refresh);
 const watchedTrendGroups=useMemo(()=>{const groups:Record<string,number[]>={};if(scope==='watch')for(const row of rows.slice((page-1)*50,page*50)){const id=row.item.watchMarket?.id;if(id)(groups[id]??=[]).push(row.item.itemId);}return groups;},[scope,rows,page]);
 const watchedTrends=useWatchedDayTrends(watchedTrendGroups,trendSource,refresh);
 const [categoryDisplay,setCategoryDisplay]=useState<{nodes:CategoryNode[];catalog:CategoryNode[];total:number}>({nodes:[],catalog:[],total:0});
 useEffect(()=>{
  if(!data)return;
  const structure=data.categoryStructure??buildCategoryTree(allRows.map(r=>r.item));
  setCategoryDisplay({nodes:categoryCounts(structure,buildCategoryTree(groupedRows.map(r=>r.item))),catalog:structure,total:groupedRows.length});
 },[data,groupedRows,allRows]);
 const categoryTree=categoryDisplay.nodes,catalogTree=categoryDisplay.catalog;
 const categoryLabel=scope==='watch'&&topic==='all'&&category==='all'?'我的追蹤':topic!=='all'?(itemTopics.find(t=>t.id===topic)?.label??'主題商品'):category==='all'?'所有商品':categoryBreadcrumb(catalogTree,category)||'所選分類';
 const filterCategoryName=ui(findCategory(catalogTree,category)?.label??'所選分類');
 const filterActionLabel=category==='all'?ui('查看商品'):language==='en'?`View ${filterCategoryName} items`:language==='ko'?`${filterCategoryName} 아이템 보기`:`查看${filterCategoryName}商品`;
 const allScopeLabel=scope==='watch'&&topic==='all'&&category==='all'?'所有商品':topic!=='all'?`所有${categoryLabel}`:category==='all'?'所有商品':`所有${categoryLabel.split(' / ').at(-1)}`;
 const scopeCounts=useMemo(()=>({active:activeRows.filter(r=>(!topicSet||topicSet.has(r.item.itemId))&&matchesItemCategory(r.item.classification,category)).length,all:allRows.filter(r=>(!topicSet||topicSet.has(r.item.itemId))&&matchesItemCategory(r.item.classification,category)).length}),[activeRows,allRows,category,topicSet]);
 const detail=rows.find(x=>watchKey(x.item)===selected);
 const detailMarket=detail?.scoped?detail.item.watchMarket:current;
 const detailData=detail?.scoped?detail.source:data;
 const infoMarket=infoItem?.watchMarket;
 const pageLoading=scope==='watch'?!watchlist.ready:loading;
 const listStart=useRef<HTMLDivElement>(null),pendingListScroll=useRef(false);
 const listFilterKey=`${scope}:${category}:${topic}:${qualities.join(',')}`;
 const previousListFilter=useRef(listFilterKey);
 useEffect(()=>{
  if(previousListFilter.current!==listFilterKey){previousListFilter.current=listFilterKey;pendingListScroll.current=!showRecipes;setPage(1);}
  if(showRecipes){pendingListScroll.current=false;return;}
  if(!pendingListScroll.current||mobileFiltersOpen||filterDialogClosing||pageLoading||page!==1)return;
  let second=0;
  const first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>{
   const list=listStart.current,bar=controls.current;if(!list||!bar)return;
   const headerHeight=document.querySelector('header')?.getBoundingClientRect().height??0;
   const top=window.scrollY+list.getBoundingClientRect().top-headerHeight-bar.getBoundingClientRect().height;
   pendingListScroll.current=false;window.scrollTo({top:Math.max(0,top),behavior:'instant'});
  });});
  return()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);};
 },[listFilterKey,showRecipes,mobileFiltersOpen,filterDialogClosing,pageLoading,page]);

 const previousVisibleCount=useRef<number|null>(null);
 const visibleRowCount=Math.min(50,Math.max(0,rows.length-(page-1)*50));
 useEffect(()=>{if(!pageLoading)previousVisibleCount.current=visibleRowCount;},[pageLoading,visibleRowCount]);
 const skeletonRowCount=Math.max(1,previousVisibleCount.current??8);
 const chooseCategory=(id:string)=>{refreshStale();setTopic('all');setQ('');setCategory(id);setSelected(null);setPage(1);};
 const totalPages=Math.max(1,Math.ceil(rows.length/50));
 useEffect(()=>{if(page>totalPages)setPage(totalPages);},[page,totalPages]);
 const stale=isStaleMarket(data);
 const updated=data?.updatedAt?new Date(data.updatedAt).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',weekday:'long',hour:'2-digit',minute:'2-digit',hour12:false}):'尚未同步';
 const reset=()=>{refreshStale();setTopic('all');setQ('');setCategory('all');setQualities([]);};

 const [mobileExpanded,setMobileExpanded]=useState<Set<string>>(()=>new Set());
 const tableBody=useMemo(()=><Table.Body ref={animatedRows}>{ui(pageLoading?Array.from({length:skeletonRowCount},(_,i)=><Table.Row key={i} h="76px">{ui([0,1,2,3,4,5,6].map(j=><Table.Cell key={j} py="3.5"><Skeleton h="5" w={j===0?'170px':'55px'}/></Table.Cell>))}</Table.Row>):rows.slice((page-1)*50,page*50).map(({item,min,quantity,list,source,scoped},rowIndex)=>{const rowMarket=scoped?item.watchMarket:current;const rowTrends=scoped?(rowMarket?watchedTrends[rowMarket.id]:undefined)??{}:trends;const rowData=scoped?source:data;const rowKey=watchKey(item,rowMarket),savedWatch=watchedItems.get(rowKey),rule=savedWatch?.priceAlert;const pulse=alertBurst?.key===rowKey?alertBurst.sequence:0;const openAlert=()=>setAlertTarget({item:{...item,watchMarket:rowMarket},price:Number.isFinite(min)?min:null,marketId:rowMarket?.id??''});return <Table.Row key={watchKey(item)} data-mobile-expanded={mobileExpanded.has(rowKey)?"true":"false"} data-watch-key={rowKey} data-item-id={item.itemId} data-has-alert={!!rule} data-row-market={rowMarket?.id} cursor="pointer" tabIndex={0} aria-label={ui(`查看${itemDisplayName(item,language)}物品介紹`)} _focusVisible={{outline:'2px solid',outlineColor:'teal.fg',outlineOffset:'-2px'}} onPointerEnter={event=>{if(event.pointerType==='mouse')prefetchItemInfo(item.itemId,language);}} onFocus={event=>{if(event.target===event.currentTarget)prefetchItemInfo(item.itemId,language);}} onClick={event=>{
         const target=event.target;if(!(target instanceof Element)||!event.currentTarget.contains(target)||event.defaultPrevented)return;
         if(target.closest('button, a, input, select, textarea, [role="button"], [data-row-action]'))return;
         if(window.getSelection()?.toString())return;
         setInfoItem({...item,watchMarket:rowMarket});
        }} onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='Enter'||event.key===' '){event.preventDefault();setInfoItem({...item,watchMarket:rowMarket});}}}>
        <Table.Cell pl="5" py="3.5"><HStack gap="2" minW="0"><WatchToggle name={item.name} watched={watchedIds.has(watchKey(item,rowMarket))} disabled={!watchlist.ready||(!rowMarket&&!scoped)} pulse={alertBurst?.newWatch?pulse:0} onToggle={()=>{if(rule&&savedWatch)setRemoveTarget(savedWatch);else watchlist.toggle(item,rowMarket);}}/><ItemIcon item={item} exact={exactItemSearch(item,searchQuery)}/><Box minW="0" overflow="hidden"><ItemPreviewTooltip item={{id:item.itemId,name:itemDisplayName(item,language),icon:item.icon,quality:item.quality}}><Button className="auction-item-name" variant="plain" size="sm" h="auto" p="0" justifyContent="start" maxW="full" overflow="hidden" whiteSpace="nowrap" fontWeight="500" color="fg" onPointerEnter={()=>prefetchItemInfo(item.itemId,language)} onFocus={()=>prefetchItemInfo(item.itemId,language)} onClick={()=>setInfoItem({...item,watchMarket:rowMarket})}><ItemName item={item}/></Button></ItemPreviewTooltip>{ui(scoped&&<Box mt="1">{ui(rowMarket?<MarketBadges market={rowMarket}/>:<Badge colorPalette="orange">{ui("追蹤市場待設定")}</Badge>)}</Box>)}{ui(!list.length&&(!scoped||source)&&<Badge ml="2" colorPalette="gray" size="xs">{ui("目前無刊登")}</Badge>)}<Text fontSize="xs" color="fg.muted" mt="1">{ui(itemCategoryPath(item.classification).slice(1).map(p=>p.label).join(' · ')||itemCategoryPath(item.classification)[0].label)}</Text></Box><IconButton className="mobile-row-expand" variant="plain" size="sm" ml="auto" flexShrink={0} aria-label={ui(mobileExpanded.has(rowKey)?'收合':'展開')} aria-expanded={mobileExpanded.has(rowKey)} onClick={()=>setMobileExpanded(previous=>{const next=new Set(previous);if(next.has(rowKey))next.delete(rowKey);else next.add(rowKey);return next;})}><Box as="span" display="inline-flex" transform={mobileExpanded.has(rowKey)?'rotate(180deg)':'none'} transition="transform 200ms ease" _motionReduce={{transition:'none'}}><ChevronDown size={17}/></Box></IconButton></HStack></Table.Cell>
        <Table.Cell data-price-field="price" textAlign="end" fontWeight="500" fontVariantNumeric="tabular-nums" whiteSpace="nowrap"><HStack className="mobile-price-label" gap="1" whiteSpace="nowrap"><Text fontSize="11px" color="fg.muted" fontWeight="normal">{ui('現價')}</Text>{rowIndex===0&&<Badge asChild size="xs" colorPalette="teal" variant="subtle" fontSize="9px" px="1" py="0" fontWeight="normal" cursor="pointer" _focusVisible={{outline:'2px solid',outlineColor:'teal.500',outlineOffset:'2px'}}><button type="button" onClick={openAlert}><PriceAlertHint label={ui('點價格設提醒')}/></button></Badge>}</HStack><HStack className="mobile-price-content" data-has-price={Number.isFinite(min)} justify="end" gap="2"><Box minW="0">{ui(Number.isFinite(min)?<Button className="market-inspect-button price-alert-trigger" variant="plain" h="auto" minH="10" px="2" py="1" mr="-2" fontWeight="500" fontSize="sm" aria-label={ui(`設定${itemDisplayName(item,language)}到價提醒`)} title={ui("設定到價提醒")} onClick={openAlert}><span className="market-inspect-content"><Price value={min}/></span></Button>:<Text color="fg.muted">{ui(scoped&&!source?(rowMarket?(watchedMarkets.errors.includes(rowMarket.id)?'讀取失敗':'讀取行情中'):'待綁定市場'):list.length?'僅競標':'無刊登')}</Text>)}</Box><Box className="mobile-price-alert-slot" data-has-alert={!!rule} w="7" flexShrink={0}>{ui(rule&&<AlertToggle noticeKey={rowKey} rule={rule} viewKey={`${scope}:${current?.id}:${category}:${topic}:${page}`} name={itemDisplayName(item,language)} pulse={pulse} shake={alertEdit?.key===rowKey?alertEdit.sequence:0} onClick={openAlert}/>)}</Box></HStack></Table.Cell><Table.Cell data-price-field="average" textAlign="end" whiteSpace="nowrap"><LastTrade period={rowData?.averages24h?.[item.itemId]} now={now} kind="average"/></Table.Cell><Table.Cell data-price-field="last" textAlign="end" whiteSpace="nowrap"><LastTrade period={rowData?.estimates?.[item.itemId]} now={now}/></Table.Cell><Table.Cell textAlign="end"><DayTrend points={rowTrends.series?.[item.itemId]} loading={!!rowMarket&&!rowTrends.series&&!rowTrends.error} error={rowTrends.error} name={itemDisplayName(item,language)} demo={false} onClick={()=>setSelected(watchKey(item))}/></Table.Cell><Table.Cell textAlign="end"><WeeklyDeviation currentPrice={min} weeklyAverage={rowTrends.weeklyAverages?.[item.itemId]} loading={!!rowMarket&&!rowTrends.series&&!rowTrends.error}/></Table.Cell><Table.Cell textAlign="end" fontVariantNumeric="tabular-nums" color="fg.muted"><Box as="span" className="mobile-numeric-value" data-has-value={!(scoped&&!source)}>{ui(scoped&&!source?'—':quantity.toLocaleString())}</Box></Table.Cell>
       </Table.Row>;}))}</Table.Body>,[mobileExpanded,animatedRows,pageLoading,skeletonRowCount,rows,page,watchedIds,watchlist.ready,watchlist.toggle,searchQuery,data?.averages24h,data?.estimates,now,trends.series,trends.error,trends.weeklyAverages,trendSource,current,watchedTrends,watchedMarkets.errors,watchedItems,alertBurst,alertEdit,scope,category,topic,ui,language]);


 return <Box className="comic-auctions sky-auctions" minH="100vh" bg="bg" color="fg" fontFamily="Arial, 'PingFang TC', 'Microsoft JhengHei', sans-serif" colorPalette="teal">
  <SiteHeader onAuctionNavigate={backToAuctions} onRegionChange={region=>{setMarket(switchRegion(markets,current,region).id);setSelected(null);setPage(1);}} active="auctions" marketId={current?.id||market||undefined} query={searchQuery} demo={data?.mode==='demo'}/>

  <Container as="main" maxW="1920px" px={{base:4,md:6,xl:8,"2xl":12}} py={{base:4,md:9}}>
   <Flex className="sky-auction-intro" justify="space-between" align="center" gap="4" mb="6" wrap="wrap">
    <Stack gap="1" flex={{base:"1 1 100%",xl:"1 1 420px"}} minW="0"><Text color="fg.muted" fontSize="sm">{ui("依伺服器與陣營查詢物品價格。")}</Text><Text color="fg.muted" fontSize="xs" lineHeight="1.7">{ui("預設每 20 分鐘檢查資料更新，並非每次都有新資料；價格非即時，請以頁面標示的資料時間與遊戲內刊登為準。")}</Text></Stack>
    <HStack gap={{base:"2",sm:"4"}} pt="1" w={{base:"full",xl:"auto"}} flexShrink={0} justify="space-between" minW="0"><HStack color="fg.muted" fontSize={{base:"xs",sm:"sm"}} gap="2" minW="0"><Box flexShrink={0}><Clock3 size={15}/></Box><Text lineHeight="1.5">{ui(updated)}{ui("更新")}</Text><Box as="span" ref={refreshLight} aria-hidden="true" boxSize="1.5" flexShrink={0} borderRadius="full" bg="teal.fg" opacity="0.3"/></HStack><Box className="sky-refresh-control" flexShrink={0}><RefreshButton loading={fetching||(scope==='watch'&&watchedMarkets.loading)} onRefresh={()=>setRefresh(x=>x+1)}/></Box></HStack>
   </Flex>

   {ui(error&&data&&<Box role="status" mb="5" px="4" py="3" borderRadius="md" bg="orange.subtle" color="orange.fg" fontSize="sm">{ui("更新失敗，目前顯示上次讀取的快取資料。可按「重新整理」重試。")}</Box>)}
   {ui(stale&&<Box role="status" mb="5" px="4" py="3" borderRadius="md" bg="orange.subtle" color="orange.fg" fontSize="sm">{ui("資料已超過 2 小時未更新，精確價格請以遊戲內當下價格為準。")}</Box>)}

   <Box className="auction-search-card sky-ornate-panel" data-recipes={showRecipes} style={{'--market-selector-width':`${selectorWidth}px`,'--market-selector-height':selectorHeight?`${selectorHeight}px`:undefined} as import('react').CSSProperties} borderWidth="1px" borderRadius="lg" p={{base:4,md:5}} mb="7">
    <Flex className="auction-search-toolbar" gap="4" direction={{base:'column',xl:'row'}} align={{xl:'end'}}>
     <Box className="auction-mode-selectors"><Box className="auction-server-selector" ref={selector} aria-hidden={showRecipes} inert={showRecipes}><MarketSelector markets={markets} current={current} onChange={changeSelection}/></Box></Box>
     <Field.Root className="sky-search-field" flex="1" minW="0" w="full" gap="2" alignItems="stretch"><Flex className="auction-search-heading" w="full" justify="space-between" align="center" gap="3"><Field.Label className="comic-search-caption" fontSize={{base:"xs",sm:"sm"}} fontWeight="500" lineHeight="1.5" mb="0" flexShrink={0} whiteSpace="nowrap">{ui(showRecipes?"專業配方":"物品搜尋")}</Field.Label><Button className="auction-mode-button" h="9" variant="subtle" borderWidth="1px" borderColor="#d8c7a7" borderRadius="full" bg="#f5eddd" color="#665034" _dark={{bg:'#382f22',color:'#f0dfbf',borderColor:'#796347'}} _hover={{bg:'#ede0c7',borderColor:'#b89a68',boxShadow:'0 2px 10px rgba(156,119,65,0.16)',_dark:{bg:'#4a3c29',borderColor:'#ae8b58'}}} _active={{transform:'translateY(1px)'}} transition="background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease" _motionReduce={{transition:'none'}} _focusVisible={{outline:'2px solid',outlineColor:'#ae8b58',outlineOffset:'2px'}} fontSize="sm" fontWeight="600" flexShrink={0} px="4" gap="2" onPointerEnter={()=>{void import('@/components/recipes-view');}} onFocus={()=>{void import('@/components/recipes-view');}} onClick={()=>{if(showRecipes){backToAuctions();return;}setMobileFiltersOpen(false);setRecipesOpened(true);setShowRecipes(true);}}><span className="auction-mode-icons" data-recipes={showRecipes} aria-hidden="true"><span className="auction-mode-icon-book"><svg width="0" height="0" focusable="false" aria-hidden="true" style={{position:'absolute',pointerEvents:'none'}}><defs><filter id={recipeIconFilterId} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  3 3 3 0 -0.36" result="backgroundMask"/><feComposite in="SourceGraphic" in2="backgroundMask" operator="in"/></filter></defs></svg><img src="/items/recipe-scroll.jpg" alt="" width={20} height={20} style={{filter:`url(#${recipeIconFilterId})`}}/></span><span className="auction-mode-icon-back"><ArrowLeft size={16}/></span></span><span>{ui(showRecipes?'回拍賣場':'專業配方')}</span></Button></Flex><Box className="auction-search-input" data-has-value={Boolean((showRecipes?recipeQuery:q).trim())} position="relative" flex="1" minW="0"><Box position="absolute" left="3" top="50%" transform="translateY(-50%)" color={(showRecipes?recipeQuery:q).trim()?'teal.fg':'fg.muted'} _dark={{color:(showRecipes?recipeQuery:q).trim()?'teal.300':'#d4d4d8'}} transition="color 150ms ease" pointerEvents="none" zIndex={1}><Search size={17}/></Box><Input type="search" onFocus={refreshStale} onKeyDown={event=>{if(event.key==='Enter')refreshStale();}} pl="10" pr="10" value={showRecipes?recipeQuery:q} borderWidth="1px" borderColor={(showRecipes?recipeQuery:q).trim()?'teal.600':'border'} bg={(showRecipes?recipeQuery:q).trim()?'teal.50':'bg'} _dark={{borderColor:(showRecipes?recipeQuery:q).trim()?'teal.400':'#71717a',bg:(showRecipes?recipeQuery:q).trim()?'#0b2422':'#141416'}} _hover={{borderColor:(showRecipes?recipeQuery:q).trim()?'teal.500':'border.emphasized'}} _focusVisible={{outline:'none',borderColor:'teal.500',boxShadow:'0 0 0 3px var(--chakra-colors-teal-subtle)',_dark:{borderColor:'teal.300'}}} transition="border-color 150ms ease, background-color 150ms ease, box-shadow 150ms ease" _motionReduce={{transition:'none'}} onChange={e=>{if(showRecipes){setRecipeQuery(e.target.value);return;}refreshStale();setTypedQuery(e.target.value);setQ(e.target.value);if(e.target.value.trim()){setTopic('all');setCategory('all');setQualities(previous=>previous.length?[]:previous);}setPage(1);setSelected(null);}} placeholder={ui(showRecipes?"搜尋配方或成品":"搜尋拍賣物品")}/>{ui((showRecipes?recipeQuery:q)&&<IconButton aria-label={ui("清除搜尋")} title={ui("清除搜尋條件")} size="xs" variant="ghost" colorPalette="teal" color="teal.fg" _hover={{bg:'teal.subtle'}} position="absolute" right="1.5" top="1.5" onClick={()=>{if(showRecipes)setRecipeQuery('');else{refreshStale();setQ('');}}}><X size={14}/></IconButton>)}</Box></Field.Root>
    </Flex>
    <Box className="auction-toolbar-extras" style={{height:showRecipes?extraHeights.recipes:extraHeights.market}}><Box className="auction-popular-panel" aria-hidden={showRecipes} inert={showRecipes}><HStack ref={popularControls} mt="3" gap="2" flexWrap="wrap"><Text fontSize="xs" color="fg.muted">{ui("最近搜尋")}</Text>{ui(recentTerms.length?recentTerms.map(term=><Button key={term} size="xs" variant="plain" color="fg.muted" px="2" borderRadius="md" _hover={{bg:'teal.subtle',color:'teal.fg'}} transition="background-color 150ms ease, color 150ms ease" onClick={()=>{refreshStale();rememberSearch(term);setTopic('all');setTypedQuery('');setQ(term);setCategory('all');setQualities([]);setPage(1);setSelected(null);}}>{ui(term)}</Button>):<Text fontSize="xs" color="fg.muted">{ui("尚無最近搜尋")}</Text>)}{recentTerms.length>0&&<Button size="xs" variant="plain" color="fg.muted" px="2" onClick={clearRecentSearches}>{ui("清除紀錄")}</Button>}</HStack></Box><Box className="auction-professions-panel" aria-hidden={!showRecipes} inert={!showRecipes}><Box pt="3" ref={setRecipeCategorySlot}/></Box></Box>
   </Box>




   <Box className="auction-content-switch" data-recipes={showRecipes}><Box className="auction-slide-panel auction-slide-market" aria-hidden={showRecipes} inert={showRecipes}>
   <Flex id="auction-list" scrollMarginTop="6" gap="7" align="start">
    <Box className="comic-auction-categories sky-ornate-panel" as="aside" aria-label={ui("物品分類")} w="230px" flexShrink={0} hideBelow="lg" position="sticky" top="calc(var(--site-header-height, 72px) + 16px)" maxH="calc(100dvh - var(--site-header-height, 72px) - 32px)">
     <HStack mb="3" px="3" color="fg.muted" gap="2"><Filter size={14}/><Text fontSize="xs" fontWeight="600">{ui("物品分類")}</Text></HStack>
     <Stack gap="0.5" maxH="calc(100dvh - var(--site-header-height, 72px) - 64px)" overflowY="auto" overscrollBehavior="contain" minH="0">
      <CategoryTree nodes={categoryTree} selected={category} onSelect={chooseCategory} total={categoryDisplay.total}/>
     </Stack>
    </Box>

    <Box className="sky-market-main sky-ornate-panel" flex="1" minW="0" maxW="1048px">
     <Box className="sky-market-controls" ref={controls} position="sticky" top="var(--site-header-height, 56px)" zIndex="20" bg="bg" pt="2" pb="3">
     {!showRecipes&&<StickyMarketRow market={current} selector={selector} sticky={controls}><MarketScopeTabs flush items={[{id:'active',label:'拍賣中',count:scopeCounts.active},{id:'all',label:allScopeLabel,count:scopeCounts.all},{id:'watch',label:'我的追蹤',count:watchlist.items.length}]} selected={scope} onChange={value=>{refreshStale();setScope(value);if(value==='watch'){setQ('');setTypedQuery('');setTopic('all');setCategory('all');setQualities([]);}setPage(1);setSelected(null);}}/></StickyMarketRow>}
     {ui(watchlist.storageError&&<Text role="status" fontSize="xs" color="orange.fg" mb="2">{ui("瀏覽器無法儲存追蹤與提醒設定，這次開啟仍可使用。")}</Text>)}
     {ui(scope==='watch'&&watchlist.items.some(item=>!item.watchMarket)&&<HStack flexWrap="wrap" mb="3" fontSize="sm"><Text color="orange.fg">{ui("舊追蹤未記錄市場，請確認後綁定，或移除再重新追蹤。")}</Text>{ui(current&&<Button size="xs" variant="outline" onClick={()=>watchlist.bindLegacy(current)}>{ui("綁定舊追蹤至目前市場")}</Button>)}</HStack>)}
     {ui(scope==='watch'&&watchedMarkets.loading&&<Text role="status" fontSize="xs" color="fg.muted" mb="2">{ui("正在讀取各追蹤市場的行情…")}</Text>)}
     {ui(scope==='watch'&&watchedMarkets.errors.length>0&&<Text role="alert" fontSize="xs" color="orange.fg" mb="2">{ui("部分追蹤市場讀取失敗，請重新整理；有快取的市場會保留上次行情。")}</Text>)}
     <MobileAutoHideRow sticky={controls} disabled={showRecipes||mobileFiltersOpen}><TopicFilter selected={topic} counts={topicCounts} onChange={value=>{refreshStale();setTopic(value);setCategory('all');setQ('');setTypedQuery('');setSelected(null);setPage(1);}}/></MobileAutoHideRow>
     <Flex justify="space-between" align="center" gap="3" wrap="wrap">
      <HStack gap="2" flexWrap="wrap" minW="0"><Heading as="h2" size="md">{ui(categoryLabel)}</Heading><Badge variant="subtle" colorPalette="gray">{ui(rows.length.toLocaleString())}{ui("件")}</Badge>{ui(q&&<Text fontSize="sm" color="fg.muted">「{ui(q)}」</Text>)}</HStack>
      <Button css={{display:'none','@media (max-width: 479px)':{display:'inline-flex'}}} variant="plain" size="sm" ml="auto" px="1" flexShrink={0} color={sort?.key==='price'?'teal.fg':'fg.muted'} aria-label={ui(`現價：點擊${sort?.key==='price'&&sort.direction==='desc'?'由低到高':'由高到低'}排序`)} onClick={()=>{setSort(previous=>nextMarketSort(previous,'price'));setPage(1);}}>
       {ui('現價')}<Box as="span" display="inline-flex" transform={sort?.key==='price'&&sort.direction==='asc'?'rotate(180deg)':'rotate(0deg)'} transition="transform 180ms ease" _motionReduce={{transition:'none'}}>{sort?.key==='price'?<ArrowDown size={14}/>:<ArrowDownUp size={14}/>}</Box>
      </Button>
      <Flex hideBelow="md" gap="3" align="center" ml="auto"><Button hideFrom="lg" variant="outline" size="sm" onClick={()=>setMobileFiltersOpen(true)}><Filter size={15}/>{ui("物品分類")}</Button><HStack gap="1"><Badge colorPalette="teal" variant="subtle" px="3" py="2">{ui("今日日線")}</Badge></HStack><QualityFilter selected={qualities} onChange={value=>{refreshStale();setQualities(value);setSelected(null);setPage(1);}}/></Flex>
     </Flex>
     <Box hideFrom="md" mt="3"><QualityFilter selected={qualities} onChange={value=>{refreshStale();setQualities(value);setSelected(null);setPage(1);}}/></Box>

     </Box>

     <Box className="comic-auction-results" ref={listStart} borderWidth="1px" borderRadius="lg">
      {ui(scope!=='watch'&&error&&!data?<Stack align="center" py="16" px="6" role="alert"><Text>{ui(error)}</Text><Button variant="outline" size="sm" onClick={()=>setRefresh(x=>x+1)}>{ui("重新嘗試")}</Button></Stack>:!pageLoading&&!rows.length?<Stack align="center" textAlign="center" py="20" px="6" gap="3"><PackageSearch size={32} strokeWidth={1.4}/><Heading size="md">{ui(scope==='watch'&&!watchlist.items.length?'還沒有追蹤商品':'找不到符合條件的物品')}</Heading><Text color="fg.muted" fontSize="sm">{ui(scope==='watch'&&!watchlist.items.length?'點選商品左側的星號，即可加入我的追蹤。':data?.updatedAt?'試試其他名稱、分類或品質，或切換伺服器與陣營。':'這個市場尚無拍賣資料。')}</Text>{ui((q||category!=='all'||qualities.length>0||topic!=='all')&&<Button size="sm" variant="outline" onClick={reset}>{ui("清除篩選")}</Button>)}</Stack>:<AuctionTable sort={sort} header={<Table.Header bg="bg.subtle" zIndex="10" boxShadow="0 1px 0 var(--chakra-colors-border)"><Table.Row bg="bg.subtle"><Table.ColumnHeader fontSize="xs" color="fg.muted" pl="5">{ui("物品名稱")}</Table.ColumnHeader>{ui(([{key:'price',label:'現價'},{key:'estimate',label:'成交均價'},{key:'lastTrade',label:'最後成交'}] as const).map(column=><SortableColumn key={column.key} hintKey={`${scope}:${category}:${topic}:${qualities.join(',')}`} column={column.key} label={column.label} sort={sort} onSort={key=>{refreshStale();setSort(previous=>nextMarketSort(previous,key));setPage(1);}}/>))}<Table.ColumnHeader textAlign="end" whiteSpace="nowrap">{ui("日線")}</Table.ColumnHeader><Table.ColumnHeader textAlign="end" whiteSpace="nowrap" title={ui("現價相對最近七天推估成交均價的偏離")}>{ui("七日")}</Table.ColumnHeader>{ui(([{key:'quantity',label:'數量'}] as const).map(column=><SortableColumn key={column.key} hintKey={`${scope}:${category}:${topic}:${qualities.join(',')}`} column={column.key} label={column.label} sort={sort} onSort={key=>{refreshStale();setSort(previous=>nextMarketSort(previous,key));setPage(1);}}/>))}</Table.Row></Table.Header>}>

       {ui(tableBody)}
      </AuctionTable>)}
      <Flex borderTopWidth="1px" px="4" py="3" align="center" justify="space-between" gap="3" wrap="wrap"><Text fontSize="xs" color="fg.muted">{ui(pageLoading?'讀取中…':rows.length?`第 ${(page-1)*50+1}–${Math.min(page*50,rows.length)} 件，共 ${rows.length.toLocaleString()} 件`:'共 0 件')}</Text><HStack gap="2"><IconButton aria-label={ui("上一頁")} size="xs" variant="outline" disabled={pageLoading||page<=1} onClick={()=>{refreshStale();setPage(p=>p-1);}}><ChevronLeft size={16}/></IconButton><Text minW="12" textAlign="center" fontSize="xs">{ui(page)} / {ui(totalPages)}</Text><IconButton aria-label={ui("下一頁")} size="xs" variant="outline" disabled={pageLoading||page>=totalPages} onClick={()=>{refreshStale();setPage(p=>p+1);}}><ChevronRight size={16}/></IconButton></HStack></Flex>
     </Box>
     <Box className="auction-price-meta" mt="4" color="fg.muted" fontSize="xs"><HStack gap="2" flexWrap="wrap">{ui(scope==='watch'?<Text>{ui("各商品依追蹤時的市場顯示")}</Text>:null)}<Text>{ui("單件買斷價")}</Text></HStack><Support place="price"/>{ui(scope!=='watch'&&<HStack gap="1.5" justifySelf="end"><Database size={12}/><Text>{ui("來源資料")}{ui(updated)}{ui("（台北時間）")}</Text></HStack>)}</Box>
    </Box>
   </Flex>

   <Flex className="sky-auction-footer" as="footer" borderTopWidth="1px" mt="10" pt="5" justify="space-between" gap="3" wrap="wrap" fontSize="xs" color="fg.muted"><Text lineHeight="1.8">{ui("本站為非官方玩家工具，未獲 Blizzard Entertainment 認可或贊助。部分遊戲資料來自 Blizzard 官方 API，遊戲相關商標與圖像權利歸其權利人所有。取得來源另參考經典版社群資料，可能與永恆版本不同。成交價格為拍賣資料推算，並非官方實際成交紀錄。")}</Text></Flex>
   </Box><Box className="auction-slide-panel auction-slide-recipes" aria-hidden={!showRecipes} inert={!showRecipes}>{recipesOpened&&<RecipesView embedded onBack={backToAuctions} active={showRecipes} externalQuery={recipeQuery} onQueryChange={setRecipeQuery} categorySlot={recipeCategorySlot} initialMarket={current?.id||market||undefined} onMarket={(item,targetMarket)=>{setMarket(targetMarket);setScope('active');setTopic('all');setQ(itemDisplayName(item,language));setTypedQuery('');setCategory('all');setQualities([]);setPage(1);setSelected(null);setShowRecipes(false);window.scrollTo({top:0,behavior:'instant'});}}/>}</Box></Box>
  </Container>

  <PriceAlertDialog target={alertTarget} market={alertTarget?.item.watchMarket??markets.find(m=>m.id===alertTarget?.marketId)} existing={alertTarget?watchedItems.get(watchKey(alertTarget.item))?.priceAlert:undefined} ready={watchlist.ready} onClose={()=>setAlertTarget(null)} onSave={(rule,origin,rearm=false)=>{
   if(!alertTarget?.item.watchMarket)return;
   const key=watchKey(alertTarget.item),existing=watchedItems.get(key)?.priceAlert;
   if(!rearm&&samePriceAlert(existing,rule)){setAlertTarget(null);return;}
   const newWatch=!watchedIds.has(key),newAlert=!existing;
   watchlist.saveAlert(alertTarget.item,alertTarget.item.watchMarket,rule,rearm);setAlertTarget(null);
   if(newAlert){setAlertEdit(null);setAlertBurst(previous=>({key,sequence:(previous?.sequence??0)+1,newWatch,origin}));}
   else{setAlertBurst(null);setAlertEdit(previous=>({key,sequence:(previous?.sequence??0)+1}));}
  }} onCancel={()=>{if(alertTarget)watchlist.cancelAlert(alertTarget.item);setAlertTarget(null);}}/>
  <Dialog.Root open={!!removeTarget} onOpenChange={event=>{if(!event.open)setRemoveTarget(null);}} placement="center" size="sm" role="alertdialog"><Portal><Dialog.Backdrop/><Dialog.Positioner><Dialog.Content mx="4"><Dialog.Header><Dialog.Title>{ui("取消追蹤")}</Dialog.Title></Dialog.Header><Dialog.Body><Stack gap="3">{ui(removeTarget&&<Text><ItemName item={removeTarget}/></Text>)}<Text>{ui("此商品有啟用提醒，是否一併取消？")}</Text><Text fontSize="sm" color="fg.muted">{ui("確認後將同時移除這個市場的追蹤與提醒設定。")}</Text></Stack></Dialog.Body><Dialog.Footer><Dialog.ActionTrigger asChild><Button size="sm" variant="outline">{ui("保留追蹤")}</Button></Dialog.ActionTrigger><Button size="sm" colorPalette="red" onClick={()=>{if(removeTarget)watchlist.remove(removeTarget,true);setRemoveTarget(null);}}>{ui("取消追蹤與提醒")}</Button></Dialog.Footer></Dialog.Content></Dialog.Positioner></Portal></Dialog.Root>
  <Dialog.Root open={mobileFiltersOpen} onOpenChange={event=>{setMobileFiltersOpen(event.open);setFilterDialogClosing(!event.open);}} onExitComplete={()=>setFilterDialogClosing(false)} placement="bottom" size="sm"><Portal><Dialog.Backdrop/><Dialog.Positioner><Dialog.Content mx="2" mb="2" maxH="88dvh" borderRadius="xl"><Dialog.Header alignItems="center" justifyContent="space-between"><Dialog.Title>{ui('商品分類')}</Dialog.Title><Dialog.CloseTrigger asChild position="static"><CloseButton size="sm" aria-label={ui('關閉篩選')}/></Dialog.CloseTrigger></Dialog.Header><Dialog.Body overflowY="auto" overscrollBehavior="contain" pb="5"><Stack gap="5">
   
   <Stack gap="2"><CategoryTree nodes={categoryTree} selected={category} onSelect={chooseCategory} total={categoryDisplay.total}/></Stack>
  </Stack></Dialog.Body><Dialog.Footer justifyContent="space-between"><Button variant="ghost" size="sm" onClick={()=>{reset();}}>{ui('清除篩選')}</Button><Dialog.ActionTrigger asChild><Button size="sm" colorPalette="teal">{filterActionLabel}<Badge>{rows.length.toLocaleString()}</Badge></Button></Dialog.ActionTrigger></Dialog.Footer></Dialog.Content></Dialog.Positioner></Portal></Dialog.Root>
  <ItemInfoDialog marketId={infoMarket?.id??current?.id??market} item={infoItem} onClose={()=>setInfoItem(null)} onViewMarket={item=>{if(!infoMarket||infoMarket.id===market)refreshStale();if(infoMarket)setMarket(infoMarket.id);setScope('active');setTopic('all');setQ(itemDisplayName(item,language));setCategory('all');setQualities([]);setPage(1);setSelected(null);setInfoItem(null);}}/>
  <Dialog.Root open={Boolean(detail)} onOpenChange={e=>{if(!e.open)setSelected(null);}} placement="center" size="xl" scrollBehavior="inside">
   <Portal><Dialog.Backdrop/><Dialog.Positioner><Dialog.Content mx="4">
    <Dialog.Header><Stack gap="1"><Dialog.Title>{ui(detail?<ItemName item={detail.item}/>:'物品明細')}</Dialog.Title><Dialog.Description as="div">{ui(detailMarket&&<MarketBadges market={detailMarket}/>)}</Dialog.Description></Stack></Dialog.Header>
    <Dialog.Body pb="6">{ui(detail&&<Stack gap="5">{ui(detailMarket&&<PriceHistory key={`${detailMarket.id}:${detail.item.itemId}`} marketId={detailMarket.id} item={detail.item} refreshKey={refresh}/>)}<Box bg="bg.subtle" borderRadius="md" p="4"><Text fontSize="sm" fontWeight="600" mb="2">{ui("最近一期成交均價")}</Text>{ui(detailData?.estimates?.[detail.item.itemId]?<Stack gap="1"><Text fontWeight="600">{ui(<Price value={detailData.estimates[detail.item.itemId].avgUnitPrice}/>)}</Text><Text fontSize="sm" color="fg.muted"> {ui(detailData.estimates[detail.item.itemId].quantity)}{ui("件 ·")}{ui(new Date(detailData.estimates[detail.item.itemId].windowStart).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{timeZone:'Asia/Taipei',hour12:false}))}{ui("至")}{ui(new Date(detailData.estimates[detail.item.itemId].windowEnd).toLocaleTimeString('zh-TW',{timeZone:'Asia/Taipei',hour12:false}))}</Text></Stack>:<Text fontSize="sm" color="fg.muted">{ui("尚無足夠的新資料或符合條件的成交。")}</Text>)}<Text fontSize="xs" color="fg.muted" mt="2">{ui("依刊登數量變化、價格與剩餘時間，可能包含撤單；不是實際成交紀錄。")}</Text></Box><>{ui(!detail.list.length&&<Text fontSize="sm" color="fg.muted">{ui("最新資料中目前無刊登，以下保留歷史行情。")}</Text>)}<Table.ScrollArea><Table.Root size="sm"><Table.Header><Table.Row><Table.ColumnHeader>{ui("單件買斷價")}</Table.ColumnHeader><Table.ColumnHeader textAlign="end">{ui("數量")}</Table.ColumnHeader><Table.ColumnHeader textAlign="end">{ui("總買斷價")}</Table.ColumnHeader></Table.Row></Table.Header><Table.Body>{ui([...detail.list].sort((a,b)=>(a.unitPrice??Infinity)-(b.unitPrice??Infinity)).map(l=><Table.Row key={l.id}><Table.Cell whiteSpace="nowrap">{ui(l.unitPrice===null?'僅競標':<Price value={l.unitPrice}/>)}</Table.Cell><Table.Cell textAlign="end">{ui(l.quantity)}</Table.Cell><Table.Cell textAlign="end" whiteSpace="nowrap">{ui(l.unitPrice===null?(l.bid===null?'—':<>{ui("起標")}<Price value={l.bid}/></>):<Price value={l.unitPrice*l.quantity}/>)}</Table.Cell></Table.Row>))}</Table.Body></Table.Root></Table.ScrollArea></>{ui(detail.item.nameSource==='classic1x'&&<Text fontSize="sm" color="fg.muted">{ui("名稱與圖示補自官方經典版物品資料；價格來自永恆拍賣資料。")}</Text>)}{ui(detail.item.nameSource==='missing'&&<Text fontSize="sm" color="fg.muted">{ui("中文名稱尚未取得，目前提供此物品的拍賣行情。")}</Text>)}<Text fontSize="xs" color="fg.muted">{ui("價格與庫存請以遊戲內實際刊登為準。")}</Text></Stack>)}</Dialog.Body>
    <Dialog.Footer><Dialog.ActionTrigger asChild><Button variant="outline" size="sm">{ui("關閉")}</Button></Dialog.ActionTrigger></Dialog.Footer><Dialog.CloseTrigger asChild><CloseButton size="sm" aria-label={ui("關閉價格明細")}/></Dialog.CloseTrigger>
   </Dialog.Content></Dialog.Positioner></Portal>
  </Dialog.Root>
 </Box>;
}
