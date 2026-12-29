'use client';
import {useEffect,useMemo,useState} from 'react';
import {Badge,Box,Button,Container,Flex,HStack,IconButton,Input,Skeleton,Stack,Text} from '@chakra-ui/react';
import {MapPin,PackageSearch,Search,X} from 'lucide-react';
import {rewardHasSource,rewardAtRank,visibleReputationFactions,type ReputationRewardSource} from '@/lib/reputation-quest-rewards';
import {ReputationFilterBar} from '@/components/reputation-filter-bar';
import {ReputationQuests} from '@/components/reputation-quests';
import {ItemTypeMenu} from '@/components/item-type-menu';
import {matchesReputationReward,reputationSearchCounts} from '@/lib/reputation-search';
import {equipmentTypeOptions} from '@/lib/equipment-types';
import {QualityMark} from '@/components/quality-filter';
import {Price} from '@/components/price';
import {SiteHeader} from '@/components/site-header';
import {ItemPreviewTooltip} from '@/components/item-preview-tooltip';
import {ItemInfoDialog} from '@/components/item-info-dialog';
import {useI18n} from '@/components/i18n-provider';
import {initialPreferences} from '@/lib/initial-preferences';
import {rememberMarket,rememberedMarket} from '@/lib/market-preference';
import {classifyMarket,normalizeMarketId,switchRegion} from '@/lib/markets';
import {auctionLink} from '@/lib/auction-link';
import {reputationRankNames,type ReputationData,type ReputationReward} from '@/lib/reputation';
import {itemQualityColors,itemQualityNames} from '@/lib/item-quality';
import type {Listing} from '@/lib/model';
import {loadReputations,peekReputations} from '@/lib/reputation-loader';
import './growth.css';
const rankPalette=(rank:number)=>rank===7?'purple':rank===6?'blue':rank===5||rank===4?'green':'gray';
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
 return <span className="rep-icon" style={{borderColor:!['POOR','COMMON'].includes(item.quality)?itemQualityColors[item.quality].dark:undefined}}>{failed?<PackageSearch size={22}/>:<img src={item.icon} alt="" width={38} height={38} loading="lazy" onError={e=>{if(e.currentTarget.src!==item.fallbackIcon)e.currentTarget.src=item.fallbackIcon;else setFailed(true);}}/>}</span>;
}
export default function ReputationPage(){
 const {t,locale}=useI18n();
 const [allData,setData]=useState<ReputationData|null>(()=>peekReputations(locale)),[loading,setLoading]=useState(()=>!peekReputations(locale)),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const [includeReferences,setIncludeReferences]=useState(false),[sourceFilter,setSourceFilter]=useState<ReputationRewardSource>('all');
 const data=useMemo(()=>allData?{...allData,factions:visibleReputationFactions(allData.factions,includeReferences)}:null,[allData,includeReferences]);
 const hiddenReferences=(allData?.factions??[]).reduce((sum,f)=>sum+f.rewards.filter(item=>item.questReferenceOnly).length,0);
 useEffect(()=>{if(data?.factions.length&&!data.factions.some(f=>f.id===selected))setSelected(data.factions[0].id);},[data]);
 const [selected,setSelected]=useState(529),[ranks,setRanks]=useState<number[]>([]),[category,setCategory]=useState('all'),[equipmentFilter,setEquipmentFilter]=useState('all'),[side,setSide]=useState<Side>('all'),[factionSearch,setFactionSearch]=useState(''),[rewardSearch,setRewardSearch]=useState(''),[query,setQuery]=useState(''),[info,setInfo]=useState<Listing|null>(null),[market,setMarket]=useState('tw-house-110');
 useEffect(()=>{let active=true;const value=Number(new URLSearchParams(location.search).get('faction'));if(value>0)setSelected(value);initialPreferences().then(settings=>{if(active)setMarket(normalizeMarketId(new URLSearchParams(location.search).get('market')||rememberedMarket()||`${settings.region}-house-110`));});return()=>{active=false;};},[]);
 useEffect(()=>{
  let active=true;
  const cached=peekReputations(locale);
  setData(cached);setLoading(!cached);setError('');
  const apply=(value:ReputationData)=>{setData(value);setSelected(previous=>value.factions.some(f=>f.id===previous)?previous:value.factions[0]?.id??0);};
  if(cached)apply(cached);
  loadReputations(locale).then(value=>{if(active)apply(value);}).catch(reason=>{if(active&&!cached)setError(reason.message||'資料暫時無法載入');}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[locale,retry]);
 const [listed,setListed]=useState<{market:string;ids:Set<number>}>({market:'',ids:new Set()});
 useEffect(()=>{
  const controller=new AbortController();
  const refresh=()=>fetch(`/api/auctions/availability?market=${encodeURIComponent(market)}`,{signal:controller.signal,cache:'no-store'}).then(async response=>{if(!response.ok)throw Error();return response.json();}).then(value=>{if(!controller.signal.aborted)setListed({market,ids:new Set<number>(value.itemIds)});}).catch(()=>{if(!controller.signal.aborted)setListed({market,ids:new Set()});});
  void refresh();const timer=setInterval(refresh,60000);window.addEventListener('focus',refresh);
  return()=>{controller.abort();clearInterval(timer);window.removeEventListener('focus',refresh);};
 },[market]);
 const listedIds=listed.market===market?listed.ids:new Set<number>();
 const rankOrder=reputationRankNames.map((name,index)=>({name,index})).reverse().concat([{name:'聲望門檻待確認',index:-1}]);
 const rewardSearchActive=!!rewardSearch.trim();
 const rewardMatches=useMemo(()=>reputationSearchCounts(data?.factions??[],rewardSearch),[data,rewardSearch]);
 const matchedFactions=[...rewardMatches.values()].filter(count=>count>0).length;
 useEffect(()=>{
  if(!rewardSearch.trim())return;
  const first=data?.factions.find(faction=>(rewardMatches.get(faction.id)??0)>0);
  if(first)setSelected(previous=>(rewardMatches.get(previous)??0)>0?previous:first.id);
 },[data,rewardSearch,rewardMatches]);
 const faction=data?.factions.find(f=>f.id===selected);
 const factions=useMemo(()=>{
  const q=factionSearch.trim().toLocaleLowerCase();
  const segmenter=new Intl.Segmenter(locale,{granularity:'grapheme'});
  const collator=new Intl.Collator(locale);
  const length=(name:string)=>Array.from(segmenter.segment(name)).length;
  return (data?.factions??[]).filter(f=>(side==='all'||f.side===side)&&(!q||`${f.name} ${f.english}`.toLocaleLowerCase().includes(q)))
   .sort((a,b)=>length(a.name)-length(b.name)||collator.compare(a.name,b.name)||a.id-b.id);
 },[data,side,factionSearch,locale]);
 const categoryOptions=useMemo(()=>Object.entries(categoryLabels).flatMap(([value,label])=>{
  const count=(faction?.rewards??[]).filter(item=>value==='all'||item.category===value).length;
  return value==='all'||count>0?[{value,label:t(label),count}]:[];
 }),[faction,t]);
 useEffect(()=>{if(category!=='all'&&!categoryOptions.some(option=>option.value===category)){setCategory('all');setRanks([]);}},[category,categoryOptions]);
 const equipmentOptions=useMemo(()=>equipmentTypeOptions(faction?.rewards??[]),[faction]);
 useEffect(()=>{if(equipmentFilter!=='all'&&!equipmentOptions.some(option=>option.value===equipmentFilter))setEquipmentFilter('all');},[equipmentFilter,equipmentOptions]);
 const filtered=useMemo(()=>{return (faction?.rewards??[]).filter(item=>rewardHasSource(item,sourceFilter)&&matchesReputationReward(item,rewardSearch)&&(category==='all'||item.category===category)&&(category!=='equipment'||equipmentFilter==='all'||(item.equipmentType?.id??'unknown')===equipmentFilter)&&matchesReputationReward(item,query));},[faction,category,query,equipmentFilter,rewardSearch,sourceFilter]);
 const visible=ranks.length?filtered.filter(item=>ranks.some(rank=>rewardAtRank(item,rank))):filtered;
 const groups=rankOrder.flatMap(({name,index})=>{const items=visible.filter(item=>item.rank===index);return items.length?[{name,rank:index,items}]:[];});
 const choose=(id:number)=>{setSelected(id);setSourceFilter('all');setRanks([]);setQuery('');setCategory('all');setEquipmentFilter('all');const url=new URL(location.href);url.searchParams.set('faction',String(id));history.replaceState(null,'',url);};
 const sideCounts=useMemo(()=>{const counts:Record<Side,number>={all:0,alliance:0,horde:0,neutral:0};for(const f of data?.factions??[]){counts.all++;counts[f.side]++;}return counts;},[data]);
 // 切換陣營 Tab 時，目前選的勢力不屬於該陣營就改選該陣營的第一個勢力，Tab 才有「換一組內容」的感覺。
 const changeSide=(next:Side)=>{setSide(next);if(next!=='all')setFactionSearch('');if(next!=='all'&&faction&&faction.side!==next){const first=data?.factions.find(f=>f.side===next&&(!rewardSearchActive||(rewardMatches.get(f.id)??0)>0))??data?.factions.find(f=>f.side===next);if(first)choose(first.id);}};
 const updateRewardSearch=(value:string)=>{setRewardSearch(value);setSourceFilter('all');setSide('all');setFactionSearch('');setQuery('');setCategory('all');setRanks([]);setEquipmentFilter('all');};
 const factionPicker=<div className="rep-picker">
  <Flex mb="3" align="center" justify="space-between" gap="3" wrap="wrap"><label className="rep-reference-toggle"><input type="checkbox" checked={includeReferences} onChange={event=>{setIncludeReferences(event.target.checked);setRanks([]);setCategory('all');setEquipmentFilter('all');}}/>{t('顯示經典版任務／兌換參考')}<span>（{hiddenReferences}）</span></label>{includeReferences&&<Text fontSize="xs" color="fg.muted">{t('參考資料不代表永恆目前已開放')}</Text>}</Flex>
  <Box position="relative" mb="3"><Box position="absolute" left="3" top="50%" transform="translateY(-50%)" display="flex" color="fg.muted" _dark={{color:'#d4d4d8'}} pointerEvents="none" zIndex={1}><Search size={16}/></Box><Input type="search" pl="9" pr="10" aria-label={t('搜尋所有聲望勢力下的獎勵')} placeholder={t('搜尋所有聲望勢力下的獎勵')} value={rewardSearch} onChange={event=>updateRewardSearch(event.target.value)}/>{rewardSearch&&<IconButton aria-label={t('清除搜尋')} size="xs" variant="ghost" position="absolute" right="1" top="50%" transform="translateY(-50%)" zIndex={1} onClick={()=>updateRewardSearch('')}><X size={14}/></IconButton>}</Box>
  {rewardSearchActive&&<Text fontSize="xs" color="fg.muted" mb="3" role="status">{matchedFactions?`${t('符合條件')} ${matchedFactions} ${t('個勢力')} · ${t('發亮外框表示搜尋命中，實心底色表示目前查看的勢力。')}`:t('找不到符合的聲望獎勵')}</Text>}

  <Flex gap="3" align={{base:'stretch',md:'center'}} direction={{base:'column',md:'row'}} mb="3">
   <SideTabs value={side} counts={sideCounts} onChange={changeSide}/>
   {side==='all'&&<Box flex="1" minW="0" position="relative"><Box position="absolute" left="3" top="50%" transform="translateY(-50%)" display="flex" alignItems="center" color="fg.muted" _dark={{color:'#d4d4d8'}} pointerEvents="none" zIndex="1"><Search size={15}/></Box><Input pl="9" size="sm" h="11" py="0" lineHeight="normal" borderColor="border.emphasized" color="fg" _placeholder={{color:'fg.muted',_dark:{color:'#c4c4cc'}}} _dark={{borderColor:'#71717a',color:'#f4f4f5',bg:'#141416'}} _hover={{borderColor:'fg.muted',_dark:{borderColor:'#a1a1aa'}}} _focusVisible={{borderColor:'teal.500',outline:'2px solid',outlineColor:'teal.500',outlineOffset:'1px'}} aria-label={t('搜尋聲望勢力')} placeholder={t('搜尋聲望勢力')} value={factionSearch} onChange={e=>setFactionSearch(e.target.value)}/></Box>}
  </Flex>
  {loading?<Skeleton height="74px" borderRadius="md"/>:<>
   <div className="rep-chips">{factions.map(f=><button key={f.id} type="button" className={`rep-chip ${selected===f.id?'selected':''}`} data-side={f.side} data-search-match={rewardSearchActive?((rewardMatches.get(f.id)??0)>0?'true':'false'):undefined} aria-pressed={selected===f.id} title={f.name!==f.english?f.english:undefined} onClick={()=>choose(f.id)}><span className="rep-chip-dot" aria-hidden="true"/><span className="rep-chip-name">{f.name}</span><span className="rep-count">{rewardSearchActive?rewardMatches.get(f.id)??0:f.rewards.length}</span></button>)}{!factions.length&&<Text fontSize="sm" color="fg.muted" py="2">{t('找不到符合條件的勢力')}</Text>}</div>
  </>}
 </div>;
 return <Box className="sky-home" minH="100vh" bg="bg" color="fg"><SiteHeader active="growth" marketId={market} onRegionChange={region=>{const next=switchRegion([],classifyMarket({id:market,label:'',faction:'alliance'}),region);setMarket(next.id);rememberMarket(next.id);}}/>
  <Container as="main" maxW="1580px" py={{base:6,md:9}} px={{base:4,md:6,xl:8,'2xl':12}}>
   <Flex justify="space-between" gap="4" wrap="wrap" align="end" mb="7"><Box><Text fontSize="sm" color="fg.muted" mt="2">{t('依勢力與聲望階段，查詢裝備、配方及其他可取得物品。')}</Text></Box>{data&&<Text fontSize="xs" color="fg.muted">{data.factions.length} {t('個勢力')} · {data.factions.reduce((sum,f)=>sum+f.rewards.length,0)} {t('筆物品資料')}</Text>}</Flex>
   {error&&<Box role="alert" borderWidth="1px" borderRadius="lg" p="4" mb="4"><Text>{error}</Text><Button mt="3" size="sm" onClick={()=>setRetry(v=>v+1)}>{t('重新嘗試')}</Button></Box>}
   <div className="rep-layout">{factionPicker}
    <section className="rep-main" aria-busy={loading}>
     {loading?<Stack gap="4">{Array.from({length:4},(_,i)=><Skeleton key={i} height="100px" borderRadius="lg"/>)}</Stack>:faction&&<>
      <Flex gap="3" justify="space-between" align="start" mb="5"><Box flex="1" minW="0"><Text as="h2" fontSize="xl" fontWeight="700">{faction.name}</Text>{faction.name!==faction.english&&<Text fontSize="xs" color="fg.muted" mt="1">{faction.english}</Text>}<HStack mt="3" gap="2"><Badge colorPalette={faction.side==='alliance'?'blue':faction.side==='horde'?'red':'gray'}>{t(faction.side==='alliance'?'聯盟':faction.side==='horde'?'部落':'中立')}</Badge><Text fontSize="xs" color="fg.muted">{faction.rewards.length} {t('件已收錄物品')}</Text></HStack>{!!faction.earning?.length&&<Stack gap="1" mt="3" fontSize="xs" color="fg.muted" lineHeight="1.8">{faction.earning.map((line,index)=><Text key={index}>{line}</Text>)}</Stack>}{!!faction.quests?.length&&<ReputationQuests key={`${faction.id}:${locale}`} quests={faction.quests} total={faction.questCount??faction.quests.length}/>}</Box></Flex>
      <HStack gap="3" mb="4"><Box flex="1" minW="0" position="relative"><Box position="absolute" left="3" top="50%" transform="translateY(-50%)" display="flex" alignItems="center" color="fg.muted" _dark={{color:'#d4d4d8'}} pointerEvents="none" zIndex={1}><Search size={16}/></Box><Input pl="9" aria-label={t('搜尋此勢力的物品')} placeholder={t('搜尋此勢力的物品')} value={query} onChange={e=>{setQuery(e.target.value);setCategory('all');setRanks([]);setEquipmentFilter('all');}}/></Box></HStack>
      <HStack className="rep-source-tabs" role="group" aria-label={t('獎勵來源')} gap="1" mb="3" flexWrap="wrap">{([{id:'all',label:'全部'},{id:'vendor',label:'商人販售'},{id:'quest',label:'任務／兌換'}] as const).map(option=><Button key={option.id} size="sm" variant="plain" borderRadius="md" aria-pressed={sourceFilter===option.id} color={sourceFilter===option.id?'teal.fg':'fg.muted'} bg={sourceFilter===option.id?'teal.subtle':'transparent'} _hover={{bg:sourceFilter===option.id?'teal.subtle':'bg.muted'}} onClick={()=>{setSourceFilter(option.id);setRanks([]);setCategory('all');setEquipmentFilter('all');}}>{t(option.label)}<Text as="span" fontSize="xs" opacity="0.7">{faction.rewards.filter(item=>rewardHasSource(item,option.id)).length}</Text></Button>)}</HStack>
      {sourceFilter==='quest'&&!includeReferences&&hiddenReferences>0&&<Text fontSize="xs" color="fg.muted" mb="3">{t('尚未確認的任務獎勵已隱藏，可開啟上方參考資料開關查看。')}</Text>}
      {!!faction.rewards.length&&<ReputationFilterBar faction={faction} equipmentOpen={category==='equipment'} categorySelector={<ItemTypeMenu label={t('物品類型')} value={category} options={categoryOptions} onChange={value=>{setCategory(value);setRanks([]);setEquipmentFilter('all');}}/>} equipmentSelector={<ItemTypeMenu label={t('裝備類型')} value={equipmentFilter} options={[{value:'all',label:t('全部類型'),count:equipmentOptions.reduce((sum,option)=>sum+option.count,0)},...equipmentOptions.map(option=>({...option,label:t(option.label)}))]} onChange={value=>{setEquipmentFilter(value);setRanks([]);}}/>}><HStack role="group" aria-label={t('聲望階段')} gap="1" flexWrap="wrap" flex="0 1 auto" minW="0">
       <Button size="xs" h="8" px="2.5" variant="ghost" borderWidth="1px" borderColor={!ranks.length?'black':'transparent'} _dark={{borderColor:!ranks.length?'white':'transparent'}} bg={!ranks.length?'bg.muted':'transparent'} color={!ranks.length?'fg':'fg.muted'} _hover={{bg:'bg.emphasized',color:'fg',boxShadow:'inset 0 0 0 1px var(--chakra-colors-border-emphasized)'}} aria-pressed={!ranks.length} onClick={()=>setRanks([])} className="quality-filter-button"><QualityMark active={!ranks.length} color="fg.muted"/>{t('全部')}</Button>
       {rankOrder.map(({name,index})=>{
        const count=faction.rewards.filter(item=>rewardHasSource(item,sourceFilter)&&rewardAtRank(item,index)).length;if(!count)return null;
        const active=ranks.includes(index),palette=rankPalette(index);
        return <Button key={index} size="xs" h="8" px="2.5" variant="ghost" borderWidth="0" colorPalette={palette} bg={active?`${palette}.subtle`:'transparent'} color={active?`${palette}.fg`:'fg.muted'} _hover={{bg:active?`${palette}.muted`:`${palette}.subtle`,color:`${palette}.fg`,boxShadow:`inset 0 0 0 1px var(--chakra-colors-${palette}-500)`}} aria-pressed={active} title={`${t(name)} (${filtered.filter(item=>rewardAtRank(item,index)).length})`} onClick={()=>setRanks(previous=>previous.includes(index)?previous.filter(value=>value!==index):[...previous,index])} className="quality-filter-button" transition="background-color 150ms ease, color 150ms ease, box-shadow 150ms ease"><QualityMark active={active} color={`${palette}.500`}/>{t(name)}</Button>;
       })}
      </HStack></ReputationFilterBar>}

      {!visible.length?<div className="rep-empty"><PackageSearch size={30}/><Text mt="4" fontWeight="600">{t(faction.rewards.length?'找不到符合條件的物品':'此勢力尚未收錄獎勵物品')}</Text><Text fontSize="sm" color="fg.muted" mt="2">{t(faction.rewards.length?'試試其他聲望階段、物品類型或搜尋文字。':'資料未收錄不代表遊戲內沒有獎勵。')}</Text></div>:<div className="rep-rewards">{groups.flatMap(group=>group.items).map(item=>{const colors=itemQualityColors[item.quality];return <ItemPreviewTooltip key={item.id} item={item} note={t(reputationRankNames[item.rank]??'聲望門檻待確認')}><button className="rep-reward" style={{'--rep-rank-color':`var(--chakra-colors-${rankPalette(item.rank)}-500)`} as import('react').CSSProperties} onClick={()=>setInfo(rewardListing(item))}><RewardIcon item={item}/><Box minW="0" flex="1"><Text fontSize="sm" fontWeight="600" color={['POOR','COMMON'].includes(item.quality)?'fg':{base:colors.light,_dark:colors.dark}}>{item.name}</Text><Text fontSize="xs" color="fg.muted" mt="1">{t(itemQualityNames[item.quality])} · {t(categoryLabels[item.category])}{item.level!==null&&item.level>0?` · ${t('物品等級')} ${item.level}`:''}</Text></Box><Box className="rep-reward-details" minW="0">{item.bagSlots&&<Text fontSize="xs" color="fg.muted" mb="2">{item.bagSlots} {t('格容器')}</Text>}<HStack gap="2" wrap="wrap">{item.requiredLevel!==null&&item.requiredLevel>0&&<Text fontSize="xs" color="fg.muted">{t('需要等級')} {item.requiredLevel}</Text>}{item.questRewards?.length&&<Badge size="xs" colorPalette="teal">{t('任務／兌換')}</Badge>}{item.questReferenceOnly&&<Badge size="xs" colorPalette="gray">{t('經典版參考')}</Badge>}{item.needsReview&&!item.questReferenceOnly&&<Badge size="xs" colorPalette="orange" variant="subtle">{t('可取得狀態待確認')}</Badge>}{item.rank<0&&<Badge size="xs" colorPalette="gray">{t('聲望門檻待確認')}</Badge>}{item.rankReference&&!item.questReferenceOnly&&<Badge size="xs" colorPalette="gray" variant="subtle">{t('聲望門檻：經典版參考')}</Badge>}{item.standingReference&&<Badge size="xs" colorPalette="gray" variant="subtle">{locale==='zh-TW'?'聲望門檻：來源參考':locale==='ko'?'평판 조건: 참고 자료':'Standing: source reference'}</Badge>}{item.vendorReference&&<Badge size="xs" colorPalette="gray" variant="subtle">{locale==='zh-TW'?'商人販售參考':locale==='ko'?'상인 판매 참고':'Vendor reference'}</Badge>}{item.origin==='requirement'&&<Badge size="xs" variant="outline">{t('物品聲望需求')}</Badge>}</HStack>{!!item.questRewards?.length&&<><Text fontSize="xs" color="fg.muted" mt="2">{t(reputationRankNames[item.questRewards.reduce((rank,row)=>Math.min(rank,row.minRank),7)])}{t('起可取得')} · {t(item.questRewards.some(row=>row.choice)?'多件獎勵擇一':'任務獎勵')}</Text><Text as="span" display="block" fontSize="xs" color="teal.fg" mt="2">{t('查看兌換條件')} →</Text></>}{!!item.vendorNames?.length&&<Text fontSize="xs" mt="2" color="fg.muted">{locale==='zh-TW'?'販售：':locale==='ko'?'판매: ':'Sold by: '}{item.vendorNames.join('、')}</Text>}{item.exchange&&<Text fontSize="xs" mt="2" color="fg.muted">{item.exchange.name} × {item.exchange.quantity}</Text>}{item.purchasePrice!==null&&<HStack className="rep-reward-price" fontSize="xs" color="fg.muted" mt="2" gap="2" wrap="wrap"><Text>{t('購買參考價')}</Text><Price value={item.purchasePrice}/><Text>{item.purchaseQuantity>1?`${t('每組')} ${item.purchaseQuantity} ${t('件')}`:''}{item.priceReference?` · ${t('經典版價格')}`:''}</Text></HStack>}</Box></button></ItemPreviewTooltip>;})}</div>}
      {faction.rewards.some(item=>item.vendorReference)&&<Text fontSize="xs" color="fg.muted" mt="4">{locale==='zh-TW'?'已補入 DungeonsForever 2.2.48 的商人販售參考；未明載的聲望門檻保留待確認，價格與庫存以遊戲內為準。':locale==='ko'?'DungeonsForever 2.2.48 상인 판매 참고 자료를 포함합니다. 확인되지 않은 평판 조건은 미확인으로 표시하며 가격과 재고는 게임에서 확인하세요.':'Includes DungeonsForever 2.2.48 vendor references. Unstated standing requirements remain unknown; check current prices and stock in game.'}</Text>}
      {!!faction.vendors.length&&<Box className="rep-vendors" mt="7"><HStack mb="3"><MapPin size={16}/><Text fontSize="sm" fontWeight="600">{t('聲望相關商人')}</Text></HStack><Stack gap="3">{faction.vendors.map((vendor,index)=><Flex key={`${vendor.id}:${index}`} gap="3" justify="space-between" wrap="wrap"><Box><Text fontSize="sm">{vendor.name}</Text><Text fontSize="xs" color="fg.muted" mt="1">{vendor.zone}{vendor.coordinates?` · ${vendor.coordinates}`:''}</Text></Box><Badge size="xs" alignSelf="start" variant="subtle" colorPalette={vendor.confirmed?'teal':'gray'}>{t(vendor.confirmed?'永恆已確認':'來源參考')}</Badge></Flex>)}</Stack><Text fontSize="xs" color="fg.muted" mt="4">{t('商人清單為勢力相關資料，不代表每位商人皆販售上述所有物品。')}</Text></Box>}
     </>}
    </section></div>
   <Box as="footer" mt="7" pt="5" borderTopWidth="1px" color="fg.muted" fontSize="xs" lineHeight="1.9"><Text>{t('獎勵依資料收錄的最低聲望階段分組；較高聲望通常可取得較低階段獎勵。')}</Text><Text>{t('內容包含永恆與經典版參考；部分名稱尚無翻譯時保留原文，實際取得條件請以遊戲內為準。')}</Text><Text>{t('價格為未折扣的購買參考價；部分門檻與商人來自經典版資料，並非永恆實測。')}</Text><Text><a href="https://github.com/cmangos/classic-db" target="_blank" rel="noopener noreferrer">CMaNGOS Classic DB</a> · <a href="https://wowamobi.com/sets?v=rep" target="_blank" rel="noopener noreferrer">{t('聲望門檻交叉核對')}</a></Text><Text>Data from <a href="https://foreverdb.net" target="_blank" rel="noopener noreferrer">ForeverDB.net</a> · <a href="https://foreverdb.net/about#data-sources-and-licences" target="_blank" rel="noopener noreferrer">{t('資料來源與授權')} / GPL-3.0</a>{data?` · ${t('資料版本')} ${data.build}`:''}</Text></Box>
  </Container><ItemInfoDialog marketId={market} item={info} onClose={()=>setInfo(null)} canViewMarket={item=>listedIds.has(item.itemId)} onViewMarket={item=>{location.href=auctionLink(market,item.name);}}/>
 </Box>;
}
