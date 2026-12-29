'use client';
import {useI18n} from '@/components/i18n-provider';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Badge,Box,Button,CloseButton,Dialog,Flex,Grid,HStack,Portal,Separator,Skeleton,Stack,Tabs,Text} from '@chakra-ui/react';
import {ArrowUpRight,ChevronRight,Crown,PackageSearch,TrendingUp} from 'lucide-react';
import {CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import type {RecipeList} from "@/lib/recipe-list";
import {topCraftProfits,rankingLimit,topSales,popularTrades,highestPricedItems} from '@/lib/market-highlights';
import {priceDeviation} from '@/lib/price-deviation';
import {iconCandidates} from '@/lib/crafting-icons';
import type {Listing,Snapshot,Market} from '@/lib/model';
import type {PricePoint} from '@/lib/price-series';
import {StickyMarketRow} from './sticky-market-row';
import {QualityFilterChoice} from './quality-filter';
import {FilterIndicator} from './filter-indicator';
import {MarketBadges} from './market-badges';
import {ItemName} from './item-name';
import {Price} from './price';
import {AnimatedMarketValue} from './animated-market-value';
import {PriceHistory} from './price-history';
const historyCache=new Map<string,{at:number;points:PricePoint[]}>(),pending=new Map<string,Promise<PricePoint[]>>();
function history(market:string,id:number,refresh:number){
 const key=`${market}:${id}:${refresh}`,saved=historyCache.get(key);if(saved&&Date.now()-saved.at<300000)return Promise.resolve(saved.points);
 const active=pending.get(key);if(active)return active;
 const task=fetch(`/api/price-chart?${new URLSearchParams({market,item:String(id)})}`).then(async r=>{if(!r.ok)throw Error();return (await r.json()).points as PricePoint[];}).then(points=>{historyCache.set(key,{at:Date.now(),points});while(historyCache.size>24)historyCache.delete(historyCache.keys().next().value!);return points;}).finally(()=>pending.delete(key));pending.set(key,task);return task;
}
function ProductIcon({item,size=36}:{item:Listing;size?:number}){
 const {t:ui,locale:language}=useI18n();
const [attempt,setAttempt]=useState(0);useEffect(()=>setAttempt(0),[item.icon]);const src=iconCandidates(item.icon)[attempt];return <Box w={`${size}px`} h={`${size}px`} flexShrink={0} borderRadius="md" overflow="hidden" bg="bg.muted" display="grid" placeItems="center">{ui(src?<img src={src} width={size} height={size} alt="" onError={()=>setAttempt(n=>n+1)}/>:<PackageSearch size={20}/>)}</Box>;}
const date=(time:number)=>new Date(time).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
function ChartTooltip({active,payload}:{active?:boolean;payload?:readonly {payload?:PricePoint}[]}){
 const {t:ui,locale:language}=useI18n();
const p=payload?.[0]?.payload;if(!active||p?.price==null)return null;return <Box bg="bg.panel" borderWidth="1px" borderRadius="md" p="3" shadow="md"><Text fontSize="xs" color="fg.muted" mb="2">{ui(date(p.time))}</Text><Price value={p.price}/><Text fontSize="xs" color="fg.muted" mt="1">{ui("成交數量")}{ui(p.quantity.toLocaleString())}</Text></Box>;}
export function MarketHighlights({selector,currentMarket,data,loading,refresh,onViewMarket,onItem}:{selector:React.RefObject<HTMLDivElement|null>;currentMarket?:Market;data?:Snapshot;loading:boolean;refresh:number;onViewMarket:(item:Listing)=>void;onItem:(item:Listing)=>void}){
 const {t:ui,locale:language}=useI18n();

 const [salesTitle,product,sold,stock,mean,lowest,salesNote,activityNote]={
  'zh-TW':['總銷售金額','物品','成交量','上架量','成交均價','最低現價','市場上的金幣主要流向哪些商品？依近 24 小時推估成交總額排名。','現在大家最常買什麼？依近 24 小時推估成交活躍時數、金額與數量綜合排名。'],
  en:['Total sales','Item','Sold','Listed','Avg. sale','Lowest price','Where is the gold going? Ranked by estimated sales value over the last 24 hours.','What are players buying most often? Ranked by active hours, sales value and volume estimated over the last 24 hours.'],
  ko:['총 판매액','아이템','판매량','등록 수량','평균 판매가','최저가','골드는 주로 어떤 아이템에 쓰일까요? 최근 24시간 추정 거래 총액 순입니다.','지금 가장 자주 구매하는 아이템은 무엇일까요? 최근 24시간 추정 거래 시간, 금액, 수량을 종합한 순위입니다.'],
 }[language];
 const [tab,setTab]=useState('sales');
 const revenue=useMemo(()=>data?topSales(data.listings,data.catalog??[],data.averages24h??{}):[],[data]);
 const expensive=useMemo(()=>highestPricedItems(data?.listings??[]),[data]);
 const leaders=useMemo(()=>data?popularTrades(data.listings,data.catalog??[],data.averages24h??{}):[],[data]);
 const profitTab=tab==='profit';
 const [equipment,setEquipment]=useState(false);
 const [otherLabel,gearLabel,filterLabel]={
  'zh-TW':['非裝備','裝備','成品類型'],
  en:['Non-gear','Gear','Product type'],
  ko:['비장비','장비','제작품 유형'],
 }[language];
 const [catalog,setCatalog]=useState<{locale:string;recipes:RecipeList['recipes']|null}>();
 const recipes=catalog?.locale===language?catalog.recipes:undefined;
 useEffect(()=>{
  if(!profitTab||recipes!==undefined)return;
  const controller=new AbortController();
  fetch(`/api/recipes?locale=${language}&v=catalog-book-links-v4`,{signal:controller.signal})
   .then(async response=>{
    if(!response.ok)throw Error();
    const list:RecipeList=await response.json();
    if(!Array.isArray(list.recipes))throw Error();
    if(!controller.signal.aborted)setCatalog({locale:language,recipes:list.recipes});
   }).catch(()=>{if(!controller.signal.aborted)setCatalog({locale:language,recipes:null});});
  return ()=>controller.abort();
 },[profitTab,language,recipes]);
 const profits=useMemo(()=>data?.marketId&&recipes?topCraftProfits(data.listings,recipes,data.marketId,equipment):[],[data,recipes,equipment]);
 const rows=profitTab?profits:tab==='popular'?leaders:revenue;
 const [profitLabel,profitNote,unitLabel,costLabel,feeLabel,netLabel,noProfit,failed]={
  'zh-TW':['配方淨利排行','哪些配方最賺錢？依每次製作的預估淨利排名，按最低現價扣除材料成本與拍賣手續費，實際售價可能不同。','成品現價','材料成本','拍賣手續費','預估淨利','目前沒有價格齊全、產量固定且預估獲利的配方。','配方載入失敗'],
  en:['Crafting profit','Estimated profit per craft at current lowest prices after materials and auction fees. Actual sale prices may vary.','Unit price','Materials','Fee','Est. profit','No profitable fixed-yield recipes with complete prices.','Could not load recipes'],
  ko:['제작 순이익 순위','현재 최저가에서 재료비와 경매 수수료를 뺀 제작 1회당 예상 순이익 순입니다. 실제 판매가는 다를 수 있습니다.','완제품 단가','재료비','경매 수수료','예상 순이익','가격과 생산량이 확인된 수익성 있는 제조법이 없습니다.','제조법 로드 실패'],
 }[language];
 const columns={
  base:'20px minmax(0,1fr) auto',
  lg:profitTab?'26px minmax(0,2fr) repeat(3,minmax(145px,1fr)) minmax(218px,1.5fr)':'26px minmax(0,2fr) repeat(2,minmax(145px,1.1fr)) repeat(2,minmax(78px,0.8fr)) minmax(145px,1.2fr)',
 };
 const rankingBar=useRef<HTMLDivElement>(null);
 const tabList=useRef<HTMLDivElement>(null);
 const firstLabel=useRef<HTMLSpanElement>(null);
 const rankingRoot=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const root=rankingRoot.current,label=firstLabel.current,list=tabList.current,bar=rankingBar.current;
  if(!root||!label||!list||!bar)return;
  const measureRankingBar=()=>{
   root.style.setProperty('--ranking-bar-height',bar.getBoundingClientRect().height+'px');
   const inset=label.getBoundingClientRect().left-root.getBoundingClientRect().left;
   root.style.setProperty('--ranking-note-inset',Math.max(0,inset)+'px');
  };
  measureRankingBar();
  const observer=new ResizeObserver(measureRankingBar);
  observer.observe(bar);
  observer.observe(list);
  observer.observe(label);
  return ()=>observer.disconnect();
 },[language]);
 const [activityLabel,revenueLabel]={
  'zh-TW':['交易活躍排行','成交金額排行'],
  en:['Trading activity','Sales ranking'],
  ko:['거래 활동 순위','거래액 순위'],
 }[language];
 const rankingTabs=[['sales',revenueLabel],['popular',activityLabel],['profit',profitLabel]];
 const rowHeight={base:'4.5rem',lg:'4.25rem'};
 const listingFont={base:'0.875rem',md:'0.9375rem'};
 const rowPadding={base:'2',lg:'5'};

 const [selected,setSelected]=useState<number|null>(null),[range,setRange]=useState<'24h'|'7d'>('24h'),[full,setFull]=useState(false);
 const chartCard=useRef<HTMLDivElement>(null);
 const [arrowSequence,setArrowSequence]=useState(0);
 const featured=revenue.find(r=>r.item.itemId===selected)??leaders.find(r=>r.item.itemId===selected)??leaders[0]??revenue[0];
 const item=featured?.item;
 const focusProduct=(itemId:number)=>{
  setSelected(itemId);setArrowSequence(value=>value+1);
  requestAnimationFrame(()=>{
   const card=chartCard.current;if(!card)return;
   const header=document.querySelector('header')?.getBoundingClientRect().bottom??0;
   window.scrollTo({top:Math.max(0,window.scrollY+card.getBoundingClientRect().top-header-12),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
 };
 const market=data?.marketId??'',id=item?.itemId;
 const selectedMarket=data?.markets.find(m=>m.id===market);
 const key=`${market}:${id}:${refresh}`;
 const [result,setResult]=useState<{key:string;points?:PricePoint[];error?:boolean}>({key:''});
 useEffect(()=>{if(!market||!id)return;let active=true;history(market,id,refresh).then(points=>{if(active)setResult({key,points});}).catch(()=>{if(active)setResult({key,error:true});});return()=>{active=false;};},[market,id,refresh,key]);
 const points=result.key===key?result.points:undefined,error=result.key===key&&result.error;
 const now=Date.now(),weekly=points?.filter(p=>p.time>now-7*86400000&&p.time<=now&&p.price!==null)??[];
 const quantity=weekly.reduce((sum,p)=>sum+p.quantity,0),average=quantity?weekly.reduce((sum,p)=>sum+p.value,0)/quantity:undefined;
 const current=featured&&Number.isFinite(featured.min)?featured.min:null,delta=current===null?null:priceDeviation(current,average);
 const plotted=weekly.filter(p=>range==='7d'||p.time>now-86400000),valid=plotted.filter(p=>p.price!==null);
 const change=valid.length>1?valid.at(-1)!.price!-valid[0].price!:0,lineColor=change>0?'#f87171':change<0?'#22c55e':'#94a3b8';
 const maximum=Math.max(0,...valid.map(p=>p.price!)),scale=maximum>=10000?10000:maximum>=100?100:1,unit=scale===10000?'金':scale===100?'銀':'銅';
 const stats=id?data?.averages24h?.[id]:undefined;
 return <Grid templateColumns={{base:'minmax(0,1fr)',xl:'minmax(0, 2.5fr) minmax(350px, 1fr)'}} gap="7" mb="8" alignItems="stretch" aria-label={ui("市場焦點與熱門交易")}>
 <Box ref={chartCard} display="flex" flexDirection="column" minW="0" borderWidth="1px" borderRadius="2xl" bg="bg.subtle" _dark={{bg:'#1c2028',borderColor:'#303640'}} overflow="hidden" p={{base:5,md:6}} minH="380px">
 {ui(loading?<Stack gap="5"><Skeleton h="12" w="55%"/><Skeleton h="56"/><Skeleton h="8" w="70%"/></Stack>:!item?<Stack h="full" minH="300px" justify="center" align="center" textAlign="center" gap="3"><TrendingUp size={28}/><Text fontWeight="600">{ui("市場行情正在累積")}</Text><Text fontSize="sm" color="fg.muted">{ui("近 24 小時有成交紀錄後，這裡會呈現焦點商品與熱門排行。")}</Text></Stack>:<>
 <Flex justify="space-between" align="start" gap="4" mb="5"><Stack gap="3"><HStack color="fg.muted" fontSize="xs" gap="2"><TrendingUp size={14}/><Text>{ui("焦點商品行情")}</Text><Badge size="xs" variant="plain">{ui("近 24 小時熱門交易")}</Badge></HStack><Button variant="plain" p="0" h="auto" justifyContent="start" onClick={()=>onItem(item)}><ProductIcon item={item} size={44}/><Text fontSize={{base:'xl',md:'2xl'}} fontWeight="700"><ItemName item={item}/></Text></Button></Stack><HStack gap="1" flexShrink={0}>{ui((['24h','7d'] as const).map(value=><Button key={value} size="xs" variant={range===value?'solid':'ghost'} colorPalette="teal" aria-pressed={range===value} onClick={()=>setRange(value)}>{ui(value==='24h'?'24 小時':'七天')}</Button>))}</HStack></Flex>
 <Grid flex="1" templateColumns={{base:'1fr',md:'minmax(180px, .8fr) minmax(0, 2fr)'}} gap="6" alignItems="center">
 <Stack gap="5"><Box><Text color="fg.muted" fontSize="xs" mb="2">{ui("目前最低單價")}</Text><Box fontSize="2xl" fontWeight="700" lineHeight="1.3"><AnimatedMarketValue valueKey={`${id}:${current}`}>{ui(current!==null?<Price value={current}/>:<Text fontSize="lg">{ui("目前無刊登")}</Text>)}</AnimatedMarketValue></Box><HStack mt="2" gap="2"><Text color="fg.muted" fontSize="xs">{ui("較七日均價")}</Text>{ui(!points&&!error?<Skeleton h="4" w="10"/>:<AnimatedMarketValue valueKey={`${id}:${delta}`}><Text fontSize="sm" fontWeight="600" color={delta===null||Math.round(delta)===0?'fg.muted':delta>0?'red.fg':'green.fg'}>{ui(delta===null?'—':`${delta>0?'+':''}${Math.round(delta)}%`)}</Text></AnimatedMarketValue>)}</HStack></Box><Stack gap="3" fontSize="sm"><Flex justify="space-between" gap="3"><Text color="fg.muted">{ui("24h 成交均價")}</Text><AnimatedMarketValue valueKey={`${id}:${stats?.avgUnitPrice}`}>{ui(stats?<Price value={stats.avgUnitPrice}/>:<Text>—</Text>)}</AnimatedMarketValue></Flex><Flex justify="space-between" gap="3"><Text color="fg.muted">{ui("24h 成交數量")}</Text><AnimatedMarketValue valueKey={`${id}:${stats?.quantity}`}><Text fontWeight="600">{ui(stats?.quantity.toLocaleString()??'—')}{ui("件")}</Text></AnimatedMarketValue></Flex><Flex justify="space-between" gap="3"><Text color="fg.muted">{ui("目前供應")}</Text><AnimatedMarketValue valueKey={`${id}:${featured.quantity}`}><Text>{ui(featured.quantity.toLocaleString())}{ui("件")}</Text></AnimatedMarketValue></Flex></Stack><Button alignSelf="start" size="sm" colorPalette="teal" variant="outline" onClick={()=>onViewMarket(item)}>{ui("查看拍賣場")}<Box as="span" display="inline-flex" overflow="hidden" aria-hidden="true"><Box as="span" display="inline-flex" key={arrowSequence} className={arrowSequence?'market-view-arrow-enter':undefined}><ArrowUpRight size={15}/></Box></Box></Button></Stack>
 <Box minW="0" display="flex" flexDirection="column" alignSelf="stretch"><Flex justify="space-between" fontSize="xs" color="fg.muted" mb="2"><Text>{ui("成交價格走勢")}</Text><Text>{ui("單位：")}{ui(unit)}</Text></Flex><Box h={{base:'200px',md:'auto'}} minH={{md:'235px'}} flex={{md:'1'}} minW="0">{ui(!points&&!error?<Skeleton h="full"/>:error?<Stack h="full" align="center" justify="center"><Text fontSize="sm" color="fg.muted">{ui("走勢暫時無法載入")}</Text><Button size="xs" variant="ghost" onClick={()=>{history(market,item.itemId,refresh).then(points=>setResult({key,points})).catch(()=>{});}}>{ui("重試")}</Button></Stack>:!valid.length?<Flex h="full" align="center" justify="center"><Text fontSize="sm" color="fg.muted">{ui("此區間尚無成交紀錄")}</Text></Flex>:<ResponsiveContainer width="100%" height="100%" minWidth={0}><LineChart data={plotted} margin={{top:12,right:12,bottom:0,left:0}}><CartesianGrid vertical={false} stroke="var(--chakra-colors-border)" strokeDasharray="2 4"/><XAxis dataKey="time" type="number" domain={['dataMin','dataMax']} tickFormatter={t=>new Date(t).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{timeZone:'Asia/Taipei',...(range==='24h'?{hour:'2-digit',hour12:false}:{month:'numeric',day:'numeric'})})} minTickGap={45} tick={{fill:'var(--chakra-colors-fg-muted)',fontSize:11}} axisLine={false} tickLine={false}/><YAxis orientation="right" width={45} domain={['auto','auto']} tickFormatter={v=>(Number(v)/scale).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{maximumFractionDigits:1})} tick={{fill:'var(--chakra-colors-fg-muted)',fontSize:11}} axisLine={false} tickLine={false}/><Tooltip content={<ChartTooltip/>}/><Line type="linear" dataKey="price" stroke={lineColor} strokeWidth={2.2} dot={valid.length===1?{r:3}:false} activeDot={{r:4}} connectNulls isAnimationActive={false}/></LineChart></ResponsiveContainer>)}</Box></Box>
 </Grid><Flex justify="space-between" align="center" mt="4" gap="3"><Text fontSize="xs" color="fg.muted">{ui("依拍賣資料估算成交")}{ui("· 紅漲綠跌")}</Text><Button size="xs" variant="ghost" onClick={()=>setFull(true)}>{ui("完整趨勢圖")}<ChevronRight size={14}/></Button></Flex>
 </>)}
 </Box>
 <Stack as="section" aria-label={ui('今日天價')} minW="0" gap="2" py="2">
  <HStack justify="space-between"><HStack><Crown size={17} color="#d69e2e" fill="#fbbf24"/><Text fontWeight="600">{ui('今日天價')}</Text></HStack><Badge colorPalette="yellow">{ui('目前刊登')}</Badge></HStack>
  <Text fontSize="xs" color="fg.muted">{ui('商品／最低直購單價')}</Text>
  {loading?Array.from({length:5},(_,i)=><Skeleton key={i} h="4rem"/>):expensive.length?expensive.map(({item,min},index)=>
   <Button key={item.itemId} variant="plain" w="full" h="4rem" minW="0" px="2" gap="2" alignItems="center" textAlign="start" _hover={{bg:'bg.muted'}} onClick={()=>onItem({...item,unitPrice:min})}>
    <Text color="fg.muted" w="4" flexShrink={0}>{index+1}</Text><ProductIcon item={item}/>
    <Text flex="1" minW="0" truncate fontSize={listingFont} fontWeight="600"><ItemName item={item}/></Text>
    <Box display="flex" alignItems="center" flexShrink={0} fontSize={listingFont} fontVariantNumeric="tabular-nums"><Price value={min}/></Box>
   </Button>):<Text fontSize="sm">{ui('目前沒有可直購的刊登商品。')}</Text>}
  <Separator mt="auto"/><Text fontSize="xs" color="fg.muted">{ui('依目前市場各商品最低直購單價排序，並非成交價格。')}</Text>
 </Stack>
 <Tabs.Root ref={rankingRoot} display="block" gridColumn="1 / -1" minW="0" css={{overflowAnchor:"none"}} value={tab} onValueChange={e=>setTab(e.value)} colorPalette="teal">
  <Box ref={rankingBar} position="sticky" top="var(--site-header-height, 56px)" zIndex="20" bg="bg" borderBottomWidth="1px">
   <StickyMarketRow desktopOnly market={currentMarket} selector={selector} sticky={rankingBar}>
   <Tabs.List ref={tabList} className="market-ranking-tabs" position="relative" borderBottomWidth="0" aria-label={ui('市場焦點與熱門交易')}>
   <FilterIndicator group={tabList} active={tab} kind="scope" layoutKey={language}/>
   {rankingTabs.map(([key,title])=><Tabs.Trigger data-scope={key} _before={{display:'none'}} key={key} value={key} px={{base:1,md:4}} flex={{base:'1',md:'initial'}} justifyContent="center" whiteSpace="normal" textAlign="center" fontSize={{base:'xs',md:'sm'}}><span ref={key==='sales'?firstLabel:undefined}>{title}</span></Tabs.Trigger>)}
   </Tabs.List>
   </StickyMarketRow>
  </Box>
  {rankingTabs.map(([key])=><Tabs.Content key={key} value={key} minH={{base:`${rankingLimit*parseFloat(rowHeight.base)+7.5}rem`,lg:`${rankingLimit*parseFloat(rowHeight.lg)+6}rem`}} pt="3">
   {tab===key&&<>
   <Flex direction={{base:"column",md:"row"}} align={{md:"center"}} gap="2" mb="3" minH={{base:"4em",md:"36px"}} fontSize="xs" justify="space-between">
    <Box ps="var(--ranking-note-inset, 1rem)" overflow="clip"><Text className="ranking-note-enter" fontSize="xs" color="fg.muted">{profitTab?profitNote:tab==='sales'?salesNote:activityNote}</Text></Box>
    {profitTab&&<HStack className="profit-type-filter" role="group" aria-label={filterLabel} gap="1" flexShrink={0} alignSelf={{base:'flex-start',md:'center'}}>
     <QualityFilterChoice active={!equipment} label={otherLabel} onClick={()=>setEquipment(false)}/>
     <QualityFilterChoice active={equipment} label={gearLabel} onClick={()=>setEquipment(true)}/>
    </HStack>}
   </Flex>
   <Grid position="sticky" top="calc(var(--site-header-height, 56px) + var(--ranking-bar-height, 40px))" zIndex="19" templateColumns={columns} gap="2" px={rowPadding} py="4" bg="bg.subtle" color="fg.muted" fontSize={{base:"xs",lg:"sm"}} textAlign="end" alignItems="center">
    <Text textAlign="start">#</Text><Text textAlign="start">{product}</Text>
    {profitTab?<><Text hideBelow="lg">{unitLabel}</Text><Text hideBelow="lg">{costLabel}</Text><Text hideBelow="lg">{feeLabel}</Text><Text fontWeight="600">{netLabel} ↓</Text></>:<>
    <Text hideBelow="lg">{lowest}</Text>
    <Text hideBelow="lg">{mean}</Text><Text hideBelow="lg">{sold}</Text><Text hideBelow="lg">{stock}</Text>
    <Text fontWeight="600">{tab==='sales'?salesTitle+' ↓':ui('熱度指數')}</Text></>}
   </Grid>
   <Box overflow="clip"><Box key={profitTab&&equipment?"gear":"other"} className="ranking-list-enter">
   {profitTab&&recipes===null?<HStack py="5">{failed}<Button size="xs" onClick={()=>setCatalog(undefined)}>{ui('重試')}</Button></HStack>:loading||(profitTab&&recipes===undefined)?Array.from({length:rankingLimit},(_,i)=><Skeleton key={i} h={rowHeight}/>):rows.length?rows.map((row,index)=>{
    const {item,min,quantity}=row;
    const sale=data?.averages24h?.[item.itemId];
    const currentPrice=Number.isFinite(min)?<Price value={min}/>:ui('目前無刊登');
    const profit='net' in row?row:undefined;
    const popular=tab==='popular';
    return <Button key={item.itemId} display="grid" gridTemplateColumns={columns} gap="2" w="full" h={rowHeight} px={rowPadding} py="1" variant="plain" borderRadius="0" borderWidth="0" borderBottomWidth="1px" borderColor="border" textAlign="end" fontSize={listingFont} fontWeight="400" fontVariantNumeric="tabular-nums" cursor="pointer"
     bg={!profitTab&&id===item.itemId?'teal.subtle':'transparent'}
     aria-pressed={profitTab?undefined:id===item.itemId}
     transition="background-color 150ms ease, box-shadow 150ms ease"
     _motionReduce={{transition:'none'}}
     _hover={{bg:{base:'#e4f1fa',_dark:'#202833'},boxShadow:'inset 3px 0 var(--chakra-colors-teal-solid), inset 0 0 16px rgba(80,165,225,.18)'}}
     _focusVisible={{outline:'2px solid',outlineColor:'teal.fg',outlineOffset:'-2px'}}
     onClick={()=>profit?onItem(item):focusProduct(item.itemId)}>
     <Text textAlign="start" color="fg.muted">{index+1}</Text>
     <HStack minW="0" gap={{base:2,lg:3}} textAlign="start"><ProductIcon item={item} size={36}/><Stack gap="0" minW="0">
      <Text truncate fontWeight="600"><ItemName item={item}/></Text>
      {profit?<Text truncate fontSize="xs" color="fg.muted">{ui(profit.recipe.profession)}{profit.recipe.skill?' '+profit.recipe.skill:''} · × {profit.quantity}</Text>:<Text hideFrom="lg" fontSize="xs" color="fg.muted">{sold} {sale?.quantity.toLocaleString()??'—'}</Text>}
     </Stack></HStack>
     <Box hideBelow="lg">{currentPrice}</Box>
     {profit?<><Box hideBelow="lg"><Price value={profit.cost}/></Box>
      <Box hideBelow="lg"><Price value={profit.fee}/></Box>
      <Flex justify="end" gap={{base:1,lg:2}} fontWeight="600" direction={{base:'column',lg:'row'}} alignItems={{base:'end',lg:'center'}}>
       <Text fontSize="xs" color="red.fg">+{Number(profit.percent.toFixed(2))}%</Text><Price value={profit.net}/>
      </Flex></>:<>
     <Box hideBelow="lg">{sale?<Price value={sale.avgUnitPrice}/>:'—'}</Box>
     <Text hideBelow="lg">{sale?.quantity.toLocaleString()??'—'}</Text>
     <Text hideBelow="lg">{quantity.toLocaleString()}</Text>
     {tab==='sales'&&<Box fontWeight="600">{sale?<Price value={sale.value}/>:'—'}</Box>}
     {popular&&<Text fontWeight="600" color="red.fg">{leaders[index].heatScore.toFixed(1)}</Text>}</>}
    </Button>;
   }):<Text py="5" fontSize="sm" color="fg.muted">{profitTab?noProfit:ui('目前尚無熱門交易紀錄。')}</Text>}
   </Box></Box>
   </>}
  </Tabs.Content>)}
 </Tabs.Root>
 {ui(item&&<Dialog.Root open={full} onOpenChange={e=>setFull(e.open)} size="xl" placement="center" scrollBehavior="inside"><Portal><Dialog.Backdrop/><Dialog.Positioner><Dialog.Content mx="4"><Dialog.Header alignItems="center" justifyContent="space-between"><Stack gap="2"><Dialog.Title><ItemName item={item}/></Dialog.Title>{ui(selectedMarket&&<Dialog.Description as="div"><MarketBadges market={selectedMarket}/></Dialog.Description>)}</Stack><Dialog.CloseTrigger asChild position="static"><CloseButton size="sm"/></Dialog.CloseTrigger></Dialog.Header><Dialog.Body>{ui(full&&<PriceHistory marketId={market} item={item} refreshKey={refresh}/>)}</Dialog.Body><Dialog.Footer><Dialog.ActionTrigger asChild><Button size="sm" variant="outline">{ui("關閉")}</Button></Dialog.ActionTrigger></Dialog.Footer></Dialog.Content></Dialog.Positioner></Portal></Dialog.Root>)}
 </Grid>;
}
