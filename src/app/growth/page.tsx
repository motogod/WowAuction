'use client';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Badge,Box,Button,Container,Flex,HStack,Input,NativeSelect,Skeleton,Stack,Text} from '@chakra-ui/react';
import {ChevronDown,Flag,MapPin,PackageSearch,Search,Shield} from 'lucide-react';
import {Price} from '@/components/price';
import {SiteHeader} from '@/components/site-header';
import {ItemInfoDialog} from '@/components/item-info-dialog';
import {useI18n} from '@/components/i18n-provider';
import {initialPreferences} from '@/lib/initial-preferences';
import {rememberMarket,rememberedMarket} from '@/lib/market-preference';
import {classifyMarket,normalizeMarketId,switchRegion} from '@/lib/markets';
import {auctionLink} from '@/lib/auction-link';
import {reputationRankNames,type ReputationData,type ReputationReward} from '@/lib/reputation';
import {itemQualityColors,itemQualityNames} from '@/lib/item-quality';
import type {Listing} from '@/lib/model';
import './growth.css';
const categoryLabels={all:'全部物品',equipment:'裝備',recipe:'配方',other:'其他物品'};
function rewardListing(item:ReputationReward):Listing{return {id:String(item.id),itemId:item.id,name:item.name,english:item.english,icon:item.icon,quality:item.quality,category:item.categoryName,quantity:0,unitPrice:null,bid:null};}
type Side='all'|'alliance'|'horde'|'neutral';
// 跟拍賣場 MarketSelector 的陣營 Tab 同一套底色與圖案，「全部」用站內主色。
const sideTabs:{id:Side;label:string;color:string;icon?:string}[]=[
 {id:'all',label:'全部',color:'#2c7a7b'},
 {id:'alliance',label:'聯盟',color:'#1d4e89',icon:'/factions/alliance.png'},
 {id:'horde',label:'部落',color:'#9c2626',icon:'/factions/horde.png'},
 {id:'neutral',label:'中立',color:'#946200'},
];
function SideTabs({value,counts,onChange}:{value:Side;counts:Record<Side,number>;onChange:(side:Side)=>void}){
 const {t}=useI18n();
 const index=Math.max(0,sideTabs.findIndex(s=>s.id===value)),active=sideTabs[index];
 return <Box role="group" aria-label={t('陣營')} position="relative" display="grid" gridTemplateColumns={{base:`repeat(${sideTabs.length}, minmax(0, 1fr))`,md:`repeat(${sideTabs.length}, minmax(84px, 1fr))`}} gap="1" p="1" bg="bg.muted" borderRadius="md" isolation="isolate" w={{base:'full',md:'max-content'}} flexShrink={0}>
  <Box position="absolute" pointerEvents="none" top="1" bottom="1" left="1" w={`calc((100% - 8px - ${(sideTabs.length-1)*4}px) / ${sideTabs.length})`} transform={`translateX(calc(${index} * (100% + 4px)))`} bg={active.color} borderRadius="sm" transition="transform 160ms cubic-bezier(.2,.8,.2,1), background-color 160ms ease" willChange="transform" _motionReduce={{transition:'none'}}/>
  {sideTabs.map(side=>{const selected=side.id===value;return <Button key={side.id} type="button" variant="plain" h="9" minW="0" position="relative" overflow="hidden" borderRadius="sm" pl={{base:'1.5',md:'3'}} pr={side.icon?{base:'4',md:'6'}:{base:'1.5',md:'3'}} justifyContent="center" color={selected?'white':'fg'} fontWeight={selected?'600':'400'} aria-pressed={selected} onClick={()=>onChange(side.id)} _hover={{bg:selected?'whiteAlpha.100':`color-mix(in srgb, ${side.color} 25%, transparent)`,'& [data-side-icon]':{opacity:selected?1:0.65}}} transition="color 120ms ease, background-color 150ms ease" _motionReduce={{transition:'none'}}>
   {side.icon&&<Box data-side-icon="" position="absolute" zIndex="0" right="-10px" top="50%" transform="translateY(-50%)" w="30px" h="38px" pointerEvents="none" opacity={selected?1:0.3} filter={selected?'contrast(1.25) saturate(1.15)':undefined} transition="opacity 150ms" aria-hidden="true"><img src={side.icon} alt="" width={29} height={36} style={{width:'100%',height:'100%',objectFit:'contain'}}/></Box>}
   <Box as="span" position="relative" zIndex="1" display="inline-flex" alignItems="baseline" gap="1.5" textShadow={selected?'0 1px 3px rgba(0,0,0,0.6)':undefined}>{t(side.label)}<Box as="span" fontSize="2xs" opacity={selected?0.85:0.6} fontVariantNumeric="tabular-nums">{counts[side.id]}</Box></Box>
  </Button>;})}
 </Box>;
}
function RewardIcon({item}:{item:ReputationReward}){
 const [failed,setFailed]=useState(false);
 return <span className="rep-icon" style={{borderColor:!['POOR','COMMON'].includes(item.quality)?itemQualityColors[item.quality].dark:undefined}}>{failed?<PackageSearch size={22}/>:<img src={item.icon} alt="" width={44} height={44} loading="lazy" onError={e=>{if(e.currentTarget.src!==item.fallbackIcon)e.currentTarget.src=item.fallbackIcon;else setFailed(true);}}/>}</span>;
}
export default function ReputationPage(){
 const {t,locale}=useI18n();
 const [data,setData]=useState<ReputationData|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const [selected,setSelected]=useState(529),[rank,setRank]=useState<number|null>(null),[category,setCategory]=useState('all'),[side,setSide]=useState<Side>('all'),[factionSearch,setFactionSearch]=useState(''),[query,setQuery]=useState(''),[showReview,setShowReview]=useState(false),[expanded,setExpanded]=useState(false),[chipsOverflow,setChipsOverflow]=useState(false),[info,setInfo]=useState<Listing|null>(null),[market,setMarket]=useState('tw-house-110');
 useEffect(()=>{let active=true;const value=Number(new URLSearchParams(location.search).get('faction'));if(value>0)setSelected(value);initialPreferences().then(settings=>{if(active)setMarket(normalizeMarketId(new URLSearchParams(location.search).get('market')||rememberedMarket()||`${settings.region}-house-110`));});return()=>{active=false;};},[]);
 useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');fetch(`/api/reputations?locale=${locale}`,{signal:controller.signal,cache:'no-store'}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error);return body as ReputationData;}).then(value=>{if(!controller.signal.aborted){setData(value);setSelected(previous=>value.factions.some(f=>f.id===previous)?previous:value.factions[0]?.id??0);}}).catch(reason=>{if(!controller.signal.aborted)setError(reason.message||'資料暫時無法載入');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[locale,retry]);
 const faction=data?.factions.find(f=>f.id===selected);
 const factions=useMemo(()=>{
  const q=factionSearch.trim().toLocaleLowerCase();
  const segmenter=new Intl.Segmenter(locale,{granularity:'grapheme'});
  const collator=new Intl.Collator(locale);
  const length=(name:string)=>Array.from(segmenter.segment(name)).length;
  return (data?.factions??[]).filter(f=>(side==='all'||f.side===side)&&(!q||`${f.name} ${f.english}`.toLocaleLowerCase().includes(q)))
   .sort((a,b)=>length(a.name)-length(b.name)||collator.compare(a.name,b.name)||a.id-b.id);
 },[data,side,factionSearch,locale]);
 const filtered=useMemo(()=>{const q=query.trim().toLocaleLowerCase();return (faction?.rewards??[]).filter(item=>(showReview||!item.needsReview)&&(category==='all'||item.category===category)&&(!q||`${item.name} ${item.english} ${item.id}`.toLocaleLowerCase().includes(q)));},[faction,category,query,showReview]);
 const visible=rank===null?filtered:filtered.filter(item=>item.rank===rank);
 const groups=reputationRankNames.flatMap((name,index)=>{const items=visible.filter(item=>item.rank===index);return items.length?[{name,rank:index,items}]:[];});
 const choose=(id:number)=>{setSelected(id);setRank(null);setQuery('');setCategory('all');const url=new URL(location.href);url.searchParams.set('faction',String(id));history.replaceState(null,'',url);};
 const sideCounts=useMemo(()=>{const counts:Record<Side,number>={all:0,alliance:0,horde:0,neutral:0};for(const f of data?.factions??[]){counts.all++;counts[f.side]++;}return counts;},[data]);
 // 切換陣營 Tab 時，目前選的勢力不屬於該陣營就改選該陣營的第一個勢力，Tab 才有「換一組內容」的感覺。
 const changeSide=(next:Side)=>{setSide(next);if(next!=='all'&&faction&&faction.side!==next){const first=data?.factions.find(f=>f.side===next);if(first)choose(first.id);}};
 // 勢力標籤預設收合成兩行，超過時才顯示「展開」。
 const chipsRef=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{const el=chipsRef.current;if(!el)return;const measure=()=>setChipsOverflow(el.scrollHeight>el.clientHeight+2||(expanded&&el.scrollHeight>84));measure();const observer=new ResizeObserver(measure);observer.observe(el);return()=>observer.disconnect();},[factions,expanded,locale]);
 const factionPicker=<div className="rep-picker">
  <Flex gap="3" align={{base:'stretch',md:'center'}} direction={{base:'column',md:'row'}} mb="3">
   <SideTabs value={side} counts={sideCounts} onChange={changeSide}/>
   <Box flex="1" minW="0" maxW={{md:'320px'}} ml={{md:'auto'}} position="relative"><Box position="absolute" left="3" top="2.5" color="fg.muted" pointerEvents="none" zIndex="1"><Search size={15}/></Box><Input pl="9" size="sm" h="11" aria-label={t('搜尋聲望勢力')} placeholder={t('搜尋聲望勢力')} value={factionSearch} onChange={e=>setFactionSearch(e.target.value)}/></Box>
  </Flex>
  {loading?<Skeleton height="74px" borderRadius="md"/>:<>
   <div ref={chipsRef} className={`rep-chips ${expanded||factionSearch.trim()?'':'collapsed'} ${chipsOverflow&&!expanded&&!factionSearch.trim()?'faded':''}`}>{factions.map(f=><button key={f.id} type="button" className={`rep-chip ${selected===f.id?'selected':''}`} data-side={f.side} aria-pressed={selected===f.id} title={f.name!==f.english?f.english:undefined} onClick={()=>choose(f.id)}><span className="rep-chip-dot" aria-hidden="true"/><span className="rep-chip-name">{f.name}</span><span className="rep-count">{f.rewards.length}</span></button>)}{!factions.length&&<Text fontSize="sm" color="fg.muted" py="2">{t('找不到符合條件的勢力')}</Text>}</div>
   {!factionSearch.trim()&&(chipsOverflow||expanded)&&<button type="button" className="rep-chips-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?t('收合'):`${t('展開')} · ${factions.length} ${t('個勢力')}`}<ChevronDown size={14} style={{transform:expanded?'rotate(180deg)':undefined,transition:'transform .2s'}}/></button>}
  </>}
 </div>;
 return <Box minH="100vh" bg="bg" color="fg"><SiteHeader active="growth" marketId={market} onRegionChange={region=>{const next=switchRegion([],classifyMarket({id:market,label:'',faction:'alliance'}),region);setMarket(next.id);rememberMarket(next.id);}}/>
  <Container as="main" maxW="1440px" py={{base:6,md:9}} px={{base:4,md:7}}>
   <Flex justify="space-between" gap="4" wrap="wrap" align="end" mb="7"><Box><HStack gap="2" color="teal.fg" mb="2"><Flag size={16}/><Text fontSize="xs" letterSpacing=".12em">{t('探索艾澤拉斯的勢力')}</Text></HStack><Text as="h1" fontSize={{base:'2xl',md:'3xl'}} fontWeight="700">{t('聲望獎勵')}</Text><Text fontSize="sm" color="fg.muted" mt="2">{t('依勢力與聲望階段，查詢裝備、配方及其他可取得物品。')}</Text></Box>{data&&<Text fontSize="xs" color="fg.muted">{data.factions.length} {t('個勢力')} · {data.factions.reduce((sum,f)=>sum+f.rewards.length,0)} {t('筆物品資料')}</Text>}</Flex>
   {error&&<Box role="alert" borderWidth="1px" borderRadius="lg" p="4" mb="4"><Text>{error}</Text><Button mt="3" size="sm" onClick={()=>setRetry(v=>v+1)}>{t('重新嘗試')}</Button></Box>}
   <div className="rep-layout">{factionPicker}
    <section className="rep-main" aria-busy={loading}>
     {loading?<Stack gap="4">{Array.from({length:4},(_,i)=><Skeleton key={i} height="100px" borderRadius="lg"/>)}</Stack>:faction&&<>
      <Flex gap="3" justify="space-between" align="start" mb="5"><Box><Text as="h2" fontSize="xl" fontWeight="700">{faction.name}</Text>{faction.name!==faction.english&&<Text fontSize="xs" color="fg.muted" mt="1">{faction.english}</Text>}<HStack mt="3" gap="2"><Badge colorPalette={faction.side==='alliance'?'blue':faction.side==='horde'?'red':'gray'}>{t(faction.side==='alliance'?'聯盟':faction.side==='horde'?'部落':'中立')}</Badge><Text fontSize="xs" color="fg.muted">{faction.rewards.length} {t('件已收錄物品')}</Text></HStack></Box><Box color="teal.fg" className="rep-faction-symbol"><Shield size={25} strokeWidth={1.3}/></Box></Flex>
      <HStack gap="3" mb="4"><Box flex="1" minW="0" position="relative"><Box position="absolute" left="3" top="3" color="fg.muted" pointerEvents="none"><Search size={16}/></Box><Input pl="9" aria-label={t('搜尋此勢力的物品')} placeholder={t('搜尋此勢力的物品')} value={query} onChange={e=>setQuery(e.target.value)}/></Box><NativeSelect.Root w={{base:'120px',md:'150px'}} flexShrink={0}><NativeSelect.Field value={category} aria-label={t('物品類型')} onChange={e=>setCategory(e.target.value)}>{Object.entries(categoryLabels).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}</NativeSelect.Field><NativeSelect.Indicator/></NativeSelect.Root></HStack>
      {faction.rewards.some(item=>item.needsReview)&&<Button size="xs" mb="3" variant="plain" color="fg.muted" px="0" aria-pressed={showReview} onClick={()=>setShowReview(value=>!value)}>{t(showReview?'隱藏待確認變體':'顯示待確認變體')} ({faction.rewards.filter(item=>item.needsReview).length})</Button>}
      {!!faction.rewards.length&&<div className="rep-ranks" aria-label={t('聲望階段')}><button className={rank===null?'selected':''} onClick={()=>setRank(null)} aria-pressed={rank===null}>{t('全部')}<span>{filtered.length}</span></button>{reputationRankNames.map((name,index)=>{const count=faction.rewards.filter(i=>i.rank===index).length;if(!count)return null;return <button key={index} className={rank===index?'selected':''} onClick={()=>setRank(index)} aria-pressed={rank===index}>{t(name)}<span>{filtered.filter(i=>i.rank===index).length}</span></button>;})}</div>}
      {!visible.length?<div className="rep-empty"><PackageSearch size={30}/><Text mt="4" fontWeight="600">{t(faction.rewards.length?'找不到符合條件的物品':'此勢力尚未收錄獎勵物品')}</Text><Text fontSize="sm" color="fg.muted" mt="2">{t(faction.rewards.length?'試試其他聲望階段、物品類型或搜尋文字。':'資料未收錄不代表遊戲內沒有獎勵。')}</Text></div>:groups.map(group=><section key={`${selected}:${group.rank}`} className="rep-rank-section"><HStack mb="3" gap="3"><span className="rep-rank-mark"/><Text as="h3" fontWeight="600">{t(group.name)}</Text><Badge>{group.items.length}</Badge><Box flex="1" h="1px" bg="border"/></HStack><div className="rep-rewards">{group.items.map(item=>{const colors=itemQualityColors[item.quality];return <button key={item.id} className="rep-reward" onClick={()=>setInfo(rewardListing(item))}><RewardIcon item={item}/><Box minW="0" flex="1"><Text fontSize="sm" fontWeight="600" color={['POOR','COMMON'].includes(item.quality)?'fg':{base:colors.light,_dark:colors.dark}}>{item.name}</Text><Text fontSize="xs" color="fg.muted" mt="1">{t(itemQualityNames[item.quality])} · {t(categoryLabels[item.category])}{item.level!==null&&item.level>0?` · ${t('物品等級')} ${item.level}`:''}</Text><HStack gap="2" mt="2" wrap="wrap">{item.requiredLevel!==null&&item.requiredLevel>0&&<Text fontSize="xs" color="fg.muted">{t('需要等級')} {item.requiredLevel}</Text>}<Text fontSize="xs" color="fg.muted">#{item.id}</Text>{item.needsReview&&<Badge size="xs" colorPalette="orange" variant="subtle">{t('可取得狀態待確認')}</Badge>}{item.rankReference&&<Badge size="xs" colorPalette="gray" variant="subtle">{t('聲望門檻：經典版參考')}</Badge>}{item.origin==='requirement'&&<Badge size="xs" variant="outline">{t('物品聲望需求')}</Badge>}</HStack>{item.purchasePrice!==null&&<HStack fontSize="xs" color="fg.muted" mt="2" gap="2" wrap="wrap"><Text>{t('購買參考價')}</Text><Price value={item.purchasePrice}/><Text>{item.purchaseQuantity>1?`${t('每組')} ${item.purchaseQuantity} ${t('件')}`:''}{item.priceReference?` · ${t('經典版價格')}`:''}</Text></HStack>}</Box><ChevronDown className="rep-reward-arrow" size={14}/></button>;})}</div></section>)}
      {!!faction.vendors.length&&<Box className="rep-vendors" mt="7"><HStack mb="3"><MapPin size={16}/><Text fontSize="sm" fontWeight="600">{t('聲望相關商人')}</Text></HStack><Stack gap="3">{faction.vendors.map((vendor,index)=><Flex key={`${vendor.id}:${index}`} gap="3" justify="space-between" wrap="wrap"><Box><Text fontSize="sm">{vendor.name}</Text><Text fontSize="xs" color="fg.muted" mt="1">{vendor.zone}{vendor.coordinates?` · ${vendor.coordinates}`:''}</Text></Box><Badge size="xs" alignSelf="start" variant="subtle" colorPalette={vendor.confirmed?'teal':'gray'}>{t(vendor.confirmed?'永恆已確認':'來源參考')}</Badge></Flex>)}</Stack><Text fontSize="xs" color="fg.muted" mt="4">{t('商人清單為勢力相關資料，不代表每位商人皆販售上述所有物品。')}</Text></Box>}
     </>}
    </section></div>
   <Box as="footer" mt="7" pt="5" borderTopWidth="1px" color="fg.muted" fontSize="xs" lineHeight="1.9"><Text>{t('獎勵依資料收錄的最低聲望階段分組；較高聲望通常可取得較低階段獎勵。')}</Text><Text>{t('內容包含永恆與經典版參考；部分名稱尚無翻譯時保留原文，實際取得條件請以遊戲內為準。')}</Text><Text>{t('價格為未折扣的購買參考價；部分門檻與商人來自經典版資料，並非永恆實測。')}</Text><Text><a href="https://github.com/cmangos/classic-db" target="_blank" rel="noopener noreferrer">CMaNGOS Classic DB</a> · <a href="https://wowamobi.com/sets?v=rep" target="_blank" rel="noopener noreferrer">{t('聲望門檻交叉核對')}</a></Text><Text>Data from <a href="https://foreverdb.net" target="_blank" rel="noopener noreferrer">ForeverDB.net</a> · <a href="https://foreverdb.net/about#data-sources-and-licences" target="_blank" rel="noopener noreferrer">{t('資料來源與授權')} / GPL-3.0</a>{data?` · ${t('資料版本')} ${data.build}`:''}</Text></Box>
  </Container><ItemInfoDialog item={info} onClose={()=>setInfo(null)} onViewMarket={item=>{location.href=auctionLink(market,item.name);}}/>
 </Box>;
}
