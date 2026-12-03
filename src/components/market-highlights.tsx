'use client';
import {useI18n} from '@/components/i18n-provider';
import {useEffect,useMemo,useState} from 'react';
import {Badge,Box,Button,CloseButton,Dialog,Flex,Grid,HStack,Portal,Separator,Skeleton,Stack,Text} from '@chakra-ui/react';
import {ArrowUpRight,ChevronRight,Flame,PackageSearch,TrendingUp} from 'lucide-react';
import {CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {popularTrades} from '@/lib/market-highlights';
import {priceDeviation} from '@/lib/price-deviation';
import {iconCandidates} from '@/lib/crafting-icons';
import type {Listing,Snapshot} from '@/lib/model';
import type {PricePoint} from '@/lib/price-series';
import {MarketBadges} from './market-badges';
import {ItemName} from './item-name';
import {Price} from './price';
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
export function MarketHighlights({data,loading,refresh,onViewMarket,onItem}:{data?:Snapshot;loading:boolean;refresh:number;onViewMarket:(item:Listing)=>void;onItem:(item:Listing)=>void}){
 const {t:ui,locale:language}=useI18n();

 const leaders=useMemo(()=>data?popularTrades(data.listings,data.catalog??[],data.averages24h??{}):[],[data]);
 const [selected,setSelected]=useState<number|null>(null),[range,setRange]=useState<'24h'|'7d'>('24h'),[full,setFull]=useState(false);
 const featured=leaders.find(r=>r.item.itemId===selected)??leaders[0],item=featured?.item;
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
 return <Grid templateColumns={{base:'1fr',xl:'minmax(0, 2.5fr) minmax(300px, 1fr)'}} gap="7" mb="8" alignItems="stretch" aria-label={ui("市場焦點與熱門交易")}>
 <Box borderWidth="1px" borderRadius="2xl" bg="bg.subtle" _dark={{bg:'#1c2028',borderColor:'#303640'}} overflow="hidden" p={{base:5,md:6}} minH="380px">
 {ui(loading?<Stack gap="5"><Skeleton h="12" w="55%"/><Skeleton h="56"/><Skeleton h="8" w="70%"/></Stack>:!item?<Stack h="full" minH="300px" justify="center" align="center" textAlign="center" gap="3"><TrendingUp size={28}/><Text fontWeight="600">{ui("市場行情正在累積")}</Text><Text fontSize="sm" color="fg.muted">{ui("近 24 小時有成交紀錄後，這裡會呈現焦點商品與熱門排行。")}</Text></Stack>:<>
 <Flex justify="space-between" align="start" gap="4" mb="5"><Stack gap="3"><HStack color="fg.muted" fontSize="xs" gap="2"><TrendingUp size={14}/><Text>{ui("焦點商品行情")}</Text><Badge size="xs" variant="plain">{ui("近 24 小時熱門交易")}</Badge></HStack><Button variant="plain" p="0" h="auto" justifyContent="start" onClick={()=>onItem(item)}><ProductIcon item={item} size={44}/><Text fontSize={{base:'xl',md:'2xl'}} fontWeight="700"><ItemName item={item}/></Text></Button></Stack><HStack gap="1" flexShrink={0}>{ui((['24h','7d'] as const).map(value=><Button key={value} size="xs" variant={range===value?'solid':'ghost'} colorPalette="teal" aria-pressed={range===value} onClick={()=>setRange(value)}>{ui(value==='24h'?'24 小時':'七天')}</Button>))}</HStack></Flex>
 <Grid templateColumns={{base:'1fr',md:'minmax(180px, .8fr) minmax(0, 2fr)'}} gap="6" alignItems="center">
 <Stack gap="5"><Box><Text color="fg.muted" fontSize="xs" mb="2">{ui("目前最低單價")}</Text><Box fontSize="2xl" fontWeight="700" lineHeight="1.3">{ui(current!==null?<Price value={current}/>:<Text fontSize="lg">{ui("目前無刊登")}</Text>)}</Box><HStack mt="2" gap="2"><Text color="fg.muted" fontSize="xs">{ui("較七日均價")}</Text>{ui(!points&&!error?<Skeleton h="4" w="10"/>:<Text fontSize="sm" fontWeight="600" color={delta===null||Math.round(delta)===0?'fg.muted':delta>0?'red.fg':'green.fg'}>{ui(delta===null?'—':`${delta>0?'+':''}${Math.round(delta)}%`)}</Text>)}</HStack></Box><Stack gap="3" fontSize="sm"><Flex justify="space-between" gap="3"><Text color="fg.muted">{ui("24h 成交均價")}</Text>{ui(stats?<Price value={stats.avgUnitPrice}/>:<Text>—</Text>)}</Flex><Flex justify="space-between" gap="3"><Text color="fg.muted">{ui("24h 成交數量")}</Text><Text fontWeight="600">{ui(stats?.quantity.toLocaleString()??'—')}{ui("件")}</Text></Flex><Flex justify="space-between" gap="3"><Text color="fg.muted">{ui("目前供應")}</Text><Text>{ui(featured.quantity.toLocaleString())}{ui("件")}</Text></Flex></Stack><Button alignSelf="start" size="sm" colorPalette="teal" variant="outline" onClick={()=>onViewMarket(item)}>{ui("查看拍賣場")}<ArrowUpRight size={15}/></Button></Stack>
 <Box minW="0"><Flex justify="space-between" fontSize="xs" color="fg.muted" mb="2"><Text>{ui("成交價格走勢")}</Text><Text>{ui("單位：")}{ui(unit)}</Text></Flex><Box h={{base:'200px',md:'235px'}} minW="0">{ui(!points&&!error?<Skeleton h="full"/>:error?<Stack h="full" align="center" justify="center"><Text fontSize="sm" color="fg.muted">{ui("走勢暫時無法載入")}</Text><Button size="xs" variant="ghost" onClick={()=>{history(market,item.itemId,refresh).then(points=>setResult({key,points})).catch(()=>{});}}>{ui("重試")}</Button></Stack>:!valid.length?<Flex h="full" align="center" justify="center"><Text fontSize="sm" color="fg.muted">{ui("此區間尚無成交紀錄")}</Text></Flex>:<ResponsiveContainer width="100%" height="100%" minWidth={0}><LineChart data={plotted} margin={{top:12,right:12,bottom:0,left:0}}><CartesianGrid vertical={false} stroke="var(--chakra-colors-border)" strokeDasharray="2 4"/><XAxis dataKey="time" type="number" domain={['dataMin','dataMax']} tickFormatter={t=>new Date(t).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{timeZone:'Asia/Taipei',...(range==='24h'?{hour:'2-digit',hour12:false}:{month:'numeric',day:'numeric'})})} minTickGap={45} tick={{fill:'var(--chakra-colors-fg-muted)',fontSize:11}} axisLine={false} tickLine={false}/><YAxis orientation="right" width={45} domain={['auto','auto']} tickFormatter={v=>(Number(v)/scale).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{maximumFractionDigits:1})} tick={{fill:'var(--chakra-colors-fg-muted)',fontSize:11}} axisLine={false} tickLine={false}/><Tooltip content={<ChartTooltip/>}/><Line type="linear" dataKey="price" stroke={lineColor} strokeWidth={2.2} dot={valid.length===1?{r:3}:false} activeDot={{r:4}} connectNulls isAnimationActive={false}/></LineChart></ResponsiveContainer>)}</Box></Box>
 </Grid><Flex justify="space-between" align="center" mt="4" gap="3"><Text fontSize="xs" color="fg.muted">{ui("依拍賣資料估算成交")}{ui("· 紅漲綠跌")}</Text><Button size="xs" variant="ghost" onClick={()=>setFull(true)}>{ui("完整趨勢圖")}<ChevronRight size={14}/></Button></Flex>
 </>)}
 </Box>
 <Stack gap="3" py="2"><HStack justify="space-between" mb="1"><HStack gap="2"><Flame size={17}/><Text fontWeight="600">{ui("熱門交易商品")}</Text></HStack><Badge variant="subtle">{ui("24 小時")}</Badge></HStack><Flex justify="space-between" px="2" fontSize="xs" color="fg.muted"><Text>{ui("商品／現價")}</Text><Text>{ui("成交數量")}</Text></Flex>{ui(loading?Array.from({length:5},(_,i)=><Skeleton key={i} h="14"/>):leaders.length?leaders.map((row,index)=><Button key={row.item.itemId} variant="plain" w="full" h="auto" py="3" px="2" borderRadius="lg" bg={row.item.itemId===id?'teal.subtle':undefined} _hover={{bg:row.item.itemId===id?'teal.subtle':'bg.muted'}} justifyContent="space-between" textAlign="start" onClick={()=>setSelected(row.item.itemId)} aria-pressed={row.item.itemId===id}><HStack gap="3" minW="0"><Text color="fg.muted" fontSize="sm" w="3">{ui(index+1)}</Text><ProductIcon item={row.item}/><Box minW="0"><Text fontSize="sm" fontWeight="500" truncate><ItemName item={row.item}/></Text><Box fontSize="xs" color="fg.muted" mt="1">{ui(Number.isFinite(row.min)?<Price value={row.min}/>:<Text>{ui("目前無刊登")}</Text>)}</Box></Box></HStack><HStack gap="2" flexShrink={0}><Text fontSize="sm" fontWeight="600">{ui(data!.averages24h![row.item.itemId].quantity.toLocaleString())}</Text><ChevronRight size={14}/></HStack></Button>):<Text color="fg.muted" fontSize="sm" p="3">{ui("目前尚無熱門交易紀錄。")}</Text>)}<Separator mt="auto"/><Text fontSize="xs" color="fg.muted">{ui("依目前伺服器與陣營的成交數量排序。")}</Text></Stack>
 {ui(item&&<Dialog.Root open={full} onOpenChange={e=>setFull(e.open)} size="xl" placement="center" scrollBehavior="inside"><Portal><Dialog.Backdrop/><Dialog.Positioner><Dialog.Content mx="4"><Dialog.Header alignItems="center" justifyContent="space-between"><Stack gap="2"><Dialog.Title><ItemName item={item}/></Dialog.Title>{ui(selectedMarket&&<Dialog.Description as="div"><MarketBadges market={selectedMarket}/></Dialog.Description>)}</Stack><Dialog.CloseTrigger asChild position="static"><CloseButton size="sm"/></Dialog.CloseTrigger></Dialog.Header><Dialog.Body>{ui(full&&<PriceHistory marketId={market} item={item} refreshKey={refresh}/>)}</Dialog.Body><Dialog.Footer><Dialog.ActionTrigger asChild><Button size="sm" variant="outline">{ui("關閉")}</Button></Dialog.ActionTrigger></Dialog.Footer></Dialog.Content></Dialog.Positioner></Portal></Dialog.Root>)}
 </Grid>;
}
