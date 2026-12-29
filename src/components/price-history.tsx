'use client';
import {useI18n} from '@/components/i18n-provider';
import {memo,useEffect,useId,useMemo,useRef,useState} from 'react';
import {Badge,Box,Button,Flex,Heading,HStack,NativeSelect,Skeleton,Stack,Text} from '@chakra-ui/react';
import {Bar,BarChart,CartesianGrid,Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {itemDisplayName} from '@/lib/locales';
import {ItemName} from './item-name';
import {Price} from './price';
import {FEATURED_ITEMS,aggregateDaily,movingAverages,type PricePoint} from '@/lib/price-series';
import type {Listing} from '@/lib/model';
type Dataset={source:'synthetic'|'inferred';isSynthetic:boolean;points:PricePoint[];daily?:PricePoint[]};
type PlotPoint=PricePoint&{maShort:number|null;maLong:number|null;maMonth:number|null};
const cache=new Map<string,{data:Dataset;at:number}>();
const pending=new Map<string,Promise<Dataset>>();
function history(market:string,item:number){
 const key=`live:${market}:${item}`,saved=cache.get(key);
 if(saved&&Date.now()-saved.at<300000)return Promise.resolve(saved.data);
 const active=pending.get(key);if(active)return active;
 const request=fetch(`/api/price-chart?${new URLSearchParams({market,item:String(item),daily:"1"})}`).then(async response=>{const data=await response.json();if(!response.ok)throw Error(data.error??'圖表讀取失敗');cache.set(key,{data,at:Date.now()});while(cache.size>16)cache.delete(cache.keys().next().value!);return data as Dataset;}).finally(()=>pending.delete(key));
 pending.set(key,request);return request;
}
const date=(time:number,withTime=false)=>new Date(time).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',year:'2-digit',month:'2-digit',day:'2-digit',...(withTime?{hour:'2-digit',minute:'2-digit',hour12:false}:{})});
function HoverInfo({active,payload,daily}:{active?:boolean;payload?:readonly {payload?:PlotPoint}[];daily?:boolean}){
 const {t:ui,locale:language}=useI18n();

 const point=payload?.[0]?.payload;if(!active||!point)return null;
 return <Box bg="bg.panel" borderWidth="1px" borderRadius="md" p="3" shadow="md" fontSize="sm"><Text mb="2" color="fg.muted">{ui(date(point.time,true))}{ui("（台北）")}</Text><Badge colorPalette="teal" mb="2">{ui("真實資料")}</Badge><Stack gap="1"><HStack justify="space-between" gap="5"><Text>{ui("均價")}</Text>{ui(point.price===null?<Text>{ui("無資料")}</Text>:<Price value={point.price}/>)}</HStack>{ui(!daily&&point.maShort!==null&&point.maShort!==undefined&&<HStack justify="space-between" gap="5"><Text color="blue.500">{ui("一日均線")}</Text><Price value={point.maShort}/></HStack>)}{ui(point.maLong!==null&&point.maLong!==undefined&&<HStack justify="space-between" gap="5"><Text color="purple.500">{ui("七日均線")}</Text><Price value={point.maLong}/></HStack>)}<Text color="fg.muted">{ui("數量：")}{ui(point.quantity.toLocaleString())}{ui("件")}</Text></Stack></Box>;
}
export const PriceHistory=memo(function PriceHistory({marketId,item,refreshKey=0}:{marketId:string;item:Listing;refreshKey?:number}){
 const {t:ui,locale:language}=useI18n();

 const [retry,setRetry]=useState(0);const refreshRef=useRef(refreshKey);
 const [range,setRange]=useState<'all'|'7d'|'24h'>('all');
 const [resolution,setResolution]=useState<'hour'|'day'>('hour');
 const [showShort,setShowShort]=useState(true),[showLong,setShowLong]=useState(true);
 const [result,setResult]=useState<{key:string;data?:Dataset;error?:string}>({key:''});
 const key=`live:${marketId}:${item.itemId}`,syncId=useId();
 useEffect(()=>{if(refreshRef.current!==refreshKey){cache.delete(key);refreshRef.current=refreshKey;}let active=true;history(marketId,item.itemId).then(data=>{if(active)setResult({key,data});}).catch(error=>{if(active)setResult({key,error:error.message});});return()=>{active=false;};},[key,marketId,item.itemId,retry,refreshKey]);
 const data=result.key===key?result.data:undefined,error=result.key===key?result.error:undefined;
 const series=useMemo(()=>{const points=data?.points??[];return resolution==='day'?(data?.daily??aggregateDaily(points)):points;},[data,resolution]);
 const plotted=useMemo(()=>{const full=movingAverages(series,resolution==='hour'?24:1,resolution==='hour'?168:7,resolution==='hour'?3600000:86400000);const end=full.at(-1)?.time??0;return range==='all'?full:full.filter(p=>p.time>end-(range==='7d'?7*86400000:86400000));},[series,resolution,range]);
 const hasShort=resolution==='hour'&&plotted.some(point=>point.maShort!==null);
 const hasLong=plotted.some(point=>point.maLong!==null);
 const valid=plotted.filter(p=>p.price!==null),first=valid[0]?.price,last=valid.at(-1)?.price;
 const high=valid.length?Math.max(...valid.map(p=>p.price!)):null;
 const quantity=valid.reduce((sum,p)=>sum+p.quantity,0),change=first&&last!==undefined&&last!==null?(last/first-1)*100:null;
 const unit=(high??0)>=10000?{scale:10000,color:'#FACC15',name:'金'}:(high??0)>=100?{scale:100,color:'#a8b2c1',name:'銀'}:{scale:1,color:'#bd7b4b',name:'銅'};
 const tickStyle={fill:'var(--chakra-colors-fg-muted)',fontSize:11};
 const tooltip=(props:{active?:boolean;payload?:readonly {payload?:PlotPoint}[]})=><HoverInfo {...props} daily={resolution==='day'}/>;
 return <Stack gap="4">
  <Flex justify="space-between" gap="3" wrap="wrap" align="center">
   <HStack gap="2" flexWrap="wrap"><NativeSelect.Root size="xs" w="105px"><NativeSelect.Field aria-label={ui("圖表粒度")} value={resolution} onChange={e=>setResolution(e.target.value as 'hour'|'day')}><option value="hour">{ui("每小時")}</option><option value="day">{ui("每日")}</option></NativeSelect.Field><NativeSelect.Indicator/></NativeSelect.Root>{ui(([{id:'24h',label:'24 小時'},{id:'7d',label:'7 天'},{id:'all',label:'全部'}] as const).map(option=><Button key={option.id} variant={range===option.id?'subtle':'ghost'} size="xs" aria-pressed={range===option.id} onClick={()=>setRange(option.id)}>{ui(option.label)}</Button>))}</HStack>
  </Flex>
  <Box role="status" bg="bg.subtle" color="fg.muted" px="3" py="2" borderRadius="md" fontSize="sm">{ui("僅顯示真實資料紀錄。連線表示前後有效價格點的變化，不代表中間時段有成交；資料不足時不顯示均線。")}</Box>
  {ui(!data&&!error?<Skeleton h="360px"/>:error?<Stack align="center" py="10"><Text color="fg.muted">{ui(error)}</Text><Button size="sm" variant="outline" onClick={()=>{cache.delete(key);setResult({key:''});setRetry(x=>x+1);}}>{ui("重試")}</Button></Stack>:!valid.length&&data?.daily?.length&&resolution==='hour'?<Button onClick={()=>setResolution('day')}>{ui("每日")}</Button>:!valid.length?<Box py="12" textAlign="center" color="fg.muted">{ui("尚無符合條件的歷史紀錄，待資料累積後即可顯示。")}</Box>:<>
   <Flex gap={{base:4,md:8}} wrap="wrap"><Box><Text fontSize="xs" color="fg.muted">{ui("區間最後均價")}</Text><Text fontWeight="600" mt="1"><Price value={last!}/></Text></Box><Box><Text fontSize="xs" color="fg.muted">{ui("區間變動")}</Text><Text fontWeight="600" color={change===null||change===0?'fg.muted':change>0?'red.fg':'green.fg'} mt="1">{ui(change===null?'—':`${change>=0?'+':''}${change.toFixed(2)}%`)}</Text></Box><Box><Text fontSize="xs" color="fg.muted">{ui("區間最高均價")}</Text><Text fontWeight="600" mt="1"><Price value={high!}/></Text></Box><Box><Text fontSize="xs" color="fg.muted">{ui("總數量")}</Text><Text mt="1" fontWeight="600">{ui(quantity.toLocaleString())}{ui("件")}</Text></Box></Flex>
   <HStack gap="3" flexWrap="wrap" fontSize="xs"><HStack gap="1.5"><Box boxSize="2" bg="teal.600" borderRadius="full"/><Text>{ui("均價")}</Text></HStack>{ui(hasShort&&<Button size="xs" variant={showShort?'subtle':'ghost'} colorPalette="blue" aria-pressed={showShort} onClick={()=>setShowShort(x=>!x)}>{ui("一日均線")}</Button>)}{hasLong&&<Button size="xs" variant={showLong?'subtle':'ghost'} colorPalette="purple" aria-pressed={showLong} onClick={()=>setShowLong(x=>!x)}>{ui("七日均線")}</Button>}<Text color="fg.muted">{ui("價格單位")}</Text><Box boxSize="2" borderRadius="full" bg={unit.color} title={ui(unit.name)}/></HStack>
   <Box role="img" aria-label={ui(`${itemDisplayName(item,language)}價格走勢與均線`)} position="relative" minW="0"><Box h={{base:'250px',md:'290px'}} minW="0"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <LineChart data={plotted} syncId={syncId} margin={{top:8,right:12,bottom:0,left:0}}><CartesianGrid vertical={false} stroke="var(--chakra-colors-border)" strokeDasharray="3 3"/><XAxis dataKey="time" hide/><YAxis width={57} tick={tickStyle} tickLine={false} axisLine={false} domain={['auto','auto']} tickFormatter={v=>(Number(v)/unit.scale).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{maximumFractionDigits:2})}/><Tooltip content={tooltip} cursor={{stroke:'var(--chakra-colors-fg-muted)',strokeDasharray:'4 3'}}/><Line type="linear" dataKey="price" stroke="#0d9488" strokeWidth={2} dot={{r:2.5}} connectNulls={true} isAnimationActive={false} activeDot={{r:4}}/>{ui(hasShort&&showShort&&<Line type="linear" dataKey="maShort" stroke="#3b82f6" strokeWidth={1.4} dot={false} connectNulls={true} isAnimationActive={false} activeDot={false}/>)} {ui(hasLong&&showLong&&<Line type="linear" dataKey="maLong" stroke="#a855f7" strokeWidth={1.4} dot={false} connectNulls={true} isAnimationActive={false} activeDot={false}/>)}</LineChart>
   </ResponsiveContainer></Box></Box>
   <Box minW="0"><Text fontSize="xs" color="fg.muted" mb="1">{ui("成交數量")}</Text><Box h="105px" minW="0"><ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={plotted} syncId={syncId} margin={{top:4,right:12,bottom:0,left:0}}><XAxis dataKey="time" tickFormatter={v=>date(Number(v),range==='24h')} minTickGap={55} tick={tickStyle} tickLine={false} axisLine={false}/><YAxis width={57} tick={tickStyle} tickLine={false} axisLine={false} allowDecimals={false}/><Tooltip content={tooltip} cursor={{fill:'var(--chakra-colors-bg-muted)'}}/><Bar dataKey="quantity" fill="#0d9488" opacity={0.45} isAnimationActive={false}/></BarChart></ResponsiveContainer></Box></Box>
   <Text fontSize="xs" color="fg.muted">{ui(date(plotted[0].time,true))}{ui("至")}{ui(date(plotted.at(-1)!.time,true))}{ui("· 台北時間 ·")}{ui(resolution==='hour'?'一日／七日均線需連續 24／168 個有效小時':'每日均價依數量加權，七日均線需連續 7 個有效日')}{ui("；不等於實際成交。")}</Text>
  </>)}
 </Stack>;
});
export const MarketHistory=memo(function MarketHistory({marketId,items,refreshKey=0}:{marketId:string;items:Listing[];refreshKey?:number}){
 const {t:ui,locale:language}=useI18n();

 const [selected,setSelected]=useState(2770);
 const choices=FEATURED_ITEMS.map(id=>items.find(i=>i.itemId===id)).filter((i):i is Listing=>!!i);
 if(!choices.length&&items[0])choices.push(items[0]);
 const item=choices.find(i=>i.itemId===selected)??choices[0];
 if(!item)return null;
 return <Box as="section" borderWidth="1px" borderRadius="lg" p={{base:4,md:5}} mb="7" aria-label={ui("物品歷史行情")}>
  <Flex gap="3" justify="space-between" align="center" mb="4" wrap="wrap"><HStack gap="3"><Heading size="lg">{ui("價格趨勢")}</Heading></HStack><NativeSelect.Root size="sm" w={{base:'full',md:'230px'}}><NativeSelect.Field aria-label={ui("選擇圖表物品")} value={item.itemId} onChange={e=>setSelected(Number(e.target.value))}>{ui(choices.map(i=><option key={i.itemId} value={i.itemId}>{itemDisplayName(i,language)}</option>))}</NativeSelect.Field><NativeSelect.Indicator/></NativeSelect.Root></Flex>
  <Text fontWeight="600" mb="4"><ItemName item={item}/></Text><PriceHistory key={`${marketId}:${item.itemId}`} marketId={marketId} item={item} refreshKey={refreshKey}/>
 </Box>;
});
