'use client';
import {dungeonWings} from '@/lib/dungeon-wings';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Badge,Box,Button,Collapsible,Container,Flex,IconButton,Input,Text} from '@chakra-ui/react';
import {Search,PackageSearch,ArrowLeft,ChevronDown,X} from 'lucide-react';
import {FilterIndicator} from '@/components/filter-indicator';
import {SiteHeader} from '@/components/site-header';
import {DungeonDropName} from '@/components/dungeon-drop-name';
import {DungeonOverviewSkeleton} from '@/components/dungeon-overview-skeleton';
import {DungeonContextBadge} from '@/components/dungeon-context-badge';
import {ParchmentBackButton} from '@/components/parchment-back-button';
import {ItemInfoDialog} from '@/components/item-info-dialog';
import {ItemPropertiesPreview} from '@/components/item-properties-preview';
import {prefetchItemProperties} from '@/lib/item-properties-loader';
import {useItemPropertiesPrefetch} from '@/components/use-item-properties-prefetch';
import {useMasonryLayout} from '@/components/use-masonry-layout';
import {useBossHeaderPinned} from '@/components/use-boss-header-pinned';
import {ItemTypeMenu} from '@/components/item-type-menu';
import {QualityFilter} from '@/components/quality-filter';
import type {FilterQuality} from '@/lib/quality-filter';
import {useI18n} from '@/components/i18n-provider';
import {itemQualityColors} from '@/lib/item-quality';
import {matchesDungeonDrop,dungeonSearchBoss,dungeonSearchMatches,dungeonOverviewGroups,promoteDungeonBoss,dungeonTypeOptions,dungeonDropRate,type DungeonData,type DungeonDrop,type DungeonBoss} from '@/lib/dungeons';
import {initialPreferences} from '@/lib/initial-preferences';
import {rememberMarket,rememberedMarket} from '@/lib/market-preference';
import {classifyMarket,normalizeMarketId,switchRegion} from '@/lib/markets';
import {auctionLink} from '@/lib/auction-link';
import type {Listing} from '@/lib/model';
import {imageDungeonAccent} from '@/lib/dungeon-accent';
import './dungeons.css';
function applyArtworkAccent(image:HTMLImageElement){
 image.closest<HTMLElement>('.dungeon-cover')?.style.setProperty('--dungeon-accent',imageDungeonAccent(image));
}

function BossPortrait({src}:{src?:string}){
 const [failed,setFailed]=useState<string|null>(null),available=!!src&&failed!==src;
 if(!available)return null;
 return <span className="dungeon-portrait" data-kind={src.includes('/headshot-')||src.includes('mmg-raids-')?'headshot':src.startsWith('https://')?'render':'model'} aria-hidden="true"><img src={src} alt="" loading="lazy" onError={()=>setFailed(src)}/></span>;
}
function dropRateLabel(item:DungeonDrop,t:(value:string)=>string,withLabel=false){
 const rate=dungeonDropRate(item);if(rate.min===null)return t('掉落率未提供');
 const value=rate.min===rate.max?`${rate.min}%`:`${rate.min}–${rate.max}%`;
 return `${withLabel?`${t('掉落率')} `:''}${value} · ${t(rate.reference==='classic'?'經典版參考':rate.reference==='mixed'?'混合來源':'來源提供')}`;
}
function BossLootCard({boss,items,active,onInspect}:{boss:DungeonBoss;items:DungeonDrop[];active:boolean;onInspect:(item:DungeonDrop)=>void}){
 const {t,locale}=useI18n();const [limit,setLimit]=useState(12),[expanded,setExpanded]=useState<Set<string>>(new Set());
 const list=useRef<HTMLDivElement>(null),listAnimation=useRef<Animation|null>(null),previousListHeight=useRef<number|null>(null);
 const [closing,setClosing]=useState(false);
 const stopListAnimation=()=>{listAnimation.current?.cancel();listAnimation.current=null;if(list.current)list.current.style.overflow='';};
 const showMore=()=>{previousListHeight.current=list.current?.getBoundingClientRect().height??null;stopListAnimation();setLimit(n=>n+24);};
 const collapseList=()=>{
  const element=list.current,rows=element?.querySelectorAll<HTMLElement>(':scope > .dungeon-drop-row');
  const finish=()=>{setLimit(12);setExpanded(previous=>new Set([...previous].filter(id=>items.slice(0,12).some(item=>`${item.id}:${item.sourceName}`===id))));setClosing(false);};
  if(!element||!rows?.[11]||matchMedia('(prefers-reduced-motion: reduce)').matches){stopListAnimation();finish();return;}
  const start=element.getBoundingClientRect().height,target=rows[11].getBoundingClientRect().bottom-element.getBoundingClientRect().top;
  stopListAnimation();previousListHeight.current=null;setClosing(true);element.style.overflow='hidden';
  const animation=element.animate([{height:`${start}px`},{height:`${target}px`}],{duration:550,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});
  listAnimation.current=animation;animation.onfinish=finish;
 };
 useLayoutEffect(()=>{
  const element=list.current,start=previousListHeight.current;
  if(closing)return;
  stopListAnimation();previousListHeight.current=null;
  if(!element||start===null||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const target=element.scrollHeight;if(Math.abs(target-start)<1)return;
  element.style.overflow='hidden';const animation=element.animate([{height:`${start}px`},{height:`${target}px`}],{duration:550,easing:'cubic-bezier(.22,1,.36,1)'});
  listAnimation.current=animation;animation.onfinish=()=>{if(listAnimation.current===animation)stopListAnimation();};
 },[limit,closing]);
 useEffect(()=>()=>{listAnimation.current?.cancel();},[]);

 const card=useRef<HTMLElement>(null);useItemPropertiesPrefetch(card,items.slice(0,limit).map(item=>item.id),locale);
 const key=(item:DungeonDrop)=>`${item.id}:${item.sourceName}`;
 const allExpanded=items.length>0&&items.every(item=>expanded.has(key(item)));
 const toggleAll=()=>{if(allExpanded)setExpanded(new Set());else{setLimit(items.length);setExpanded(new Set(items.map(key)));}};
 return <section ref={card} className="dungeon-boss-card" data-boss-card={boss.key} data-selected={active} aria-label={boss.trash?t('其他怪物掉落'):boss.name}>
 <header className="dungeon-boss-card-header"><BossPortrait src={boss.portrait}/><Box className="dungeon-boss-title" flex="1" minW="0"><Text as="h2" className="dungeon-boss-title-name">{boss.trash?t('其他怪物掉落'):boss.name}</Text><Text className="dungeon-boss-title-count" fontSize="xs" mt="1">{items.length} {t('筆掉落')}</Text></Box>{items.length>0&&<IconButton className="dungeon-boss-toggle" size="xs" variant="ghost" aria-label={t(allExpanded?'全部收合':'全部展開')} title={t(allExpanded?'全部收合':'全部展開')} aria-expanded={allExpanded} disabled={closing} onClick={toggleAll}><ChevronDown size={16} style={{transform:allExpanded?'rotate(180deg)':'none',transition:'transform 300ms ease'}}/></IconButton>}</header>
 {!items.length?<Text fontSize="sm" color="fg.muted" p="4">{t(boss.items.length?'目前沒有符合條件的掉落紀錄':'掉落資料尚未收錄')}</Text>:<><div ref={list} className="dungeon-drop-list">{items.slice(0,limit).map(item=>{
 const colors=itemQualityColors[item.quality??'COMMON'],id=key(item),open=expanded.has(id);
 return <div className="dungeon-drop-row" data-preview-item={item.id} key={id}><div className="dungeon-drop-heading" onPointerEnter={event=>{if(event.pointerType==='mouse')prefetchItemProperties(item.id,locale,'foreground');}} onFocusCapture={()=>prefetchItemProperties(item.id,locale,'foreground')} onPointerDown={()=>prefetchItemProperties(item.id,locale,'foreground')}><button type="button" className="dungeon-drop-summary" onClick={()=>onInspect(item)} aria-label={`${t('物品介紹')} · ${item.name}`}><img src={item.icon} alt="" width="34" height="34" loading="lazy"/><span className="dungeon-drop-name"><Text as="span" display="block" fontSize="sm" fontWeight="600" color={(!item.quality||['POOR','COMMON'].includes(item.quality))?'fg':{base:colors.light,_dark:colors.dark}}><DungeonDropName itemId={item.id} name={item.name} translated={item.nameTranslated}/></Text><Text as="span" display="block" fontSize="xs" color="fg.muted" mt="0.5">{item.level?`${t('物品等級')} ${item.level}`:''}</Text></span><Text as="span" className="dungeon-drop-rate" fontSize="xs" color="fg.muted">{dropRateLabel(item,t)}</Text></button><IconButton size="sm" variant="ghost" colorPalette="teal" aria-label={`${t(open?'收合':'展開')} · ${item.name}`} aria-expanded={open} disabled={closing} onClick={()=>{if(!open)prefetchItemProperties(item.id,locale,'foreground');setExpanded(previous=>{const next=new Set(previous);if(next.has(id))next.delete(id);else next.add(id);return next;});}}><ChevronDown size={16} style={{transform:open?'rotate(180deg)':'none',transition:'transform 300ms ease'}}/></IconButton></div>
 <Collapsible.Root open={open} lazyMount unmountOnExit><Collapsible.Content css={{'&[data-state="open"]':{animationDuration:'450ms'},'&[data-state="closed"]':{animationDuration:'350ms'}}}><Box className="dungeon-drop-properties"><ItemPropertiesPreview itemId={item.id}/><Text fontSize="xs" color="fg.muted" mt="3">{boss.trash&&item.sourceName?`${item.sourceName} · `:''}{dropRateLabel(item,t,true)} · {t(item.confirmed?'永恆已確認':'參考資料')}</Text>{item.sources?.some(source=>source.associationReference)&&<Text fontSize="xs" color="fg.muted" mt="1">{item.sources?.some(source=>source.associationReference?.includes('https://'))?(locale==='zh-TW'?'副本掉落依社群補充資料收錄；掉落率未提供，中文名稱可能為參考譯名。':locale==='ko'?'커뮤니티 참고 드롭 정보입니다. 드롭 확률은 제공되지 않았으며 이름은 참고 번역일 수 있습니다.':'Community loot reference; no drop rate supplied. Names may be reference translations.'):(locale==='zh-TW'?'副本歸屬參考：DungeonsForever 2.2.48；掉落證據與機率沿用原資料。':locale==='ko'?'던전 연결 참고: DungeonsForever 2.2.48. 드롭 근거와 확률은 기존 자료를 유지합니다.':'Instance association: DungeonsForever 2.2.48; drop evidence and rates retain their original sources.')}</Text>}{(item.sources?.length??0)>1&&<details className="dungeon-drop-source-details"><summary>{t('掉落怪物')}（{new Set(item.sources!.map(source=>source.id??source.name)).size}）</summary><div>{item.sources!.map((source,index)=><Flex key={index} gap="3" justify="space-between" py="1" fontSize="xs"><Text>{source.name}</Text><Text color="fg.muted" flexShrink="0">{source.rate===null?t('掉落率未提供'):`${source.rate}%`} · {t(source.rateReference?'經典版參考':'來源提供')}</Text></Flex>)}</div></details>}</Box></Collapsible.Content></Collapsible.Root></div>;
 })}</div>{items.length>12&&<Flex justify="center" gap="2" py="3">{limit<items.length&&<Button size="xs" variant="outline" disabled={closing} onClick={showMore}>{t('顯示更多')}（{items.length-limit}）</Button>}{limit>12&&<Button size="xs" variant="ghost" disabled={closing} onClick={collapseList}>{t('收合')}</Button>}</Flex>}</>}
 </section>;
}

function listing(item:DungeonDrop):Listing{return {id:String(item.id),itemId:item.id,name:item.name,english:item.english,icon:item.icon,quality:item.quality,category:item.category,quantity:0,unitPrice:null,bid:null};}
function SearchField({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}){
 const {t}=useI18n();
 const input=useRef<HTMLInputElement>(null);
 const filled=!!value.trim();
 return <Box position="relative" flex="1" minW="0"><Box position="absolute" left="3" top="50%" transform="translateY(-50%)" zIndex="1" color={filled?'teal.fg':'fg.muted'} _dark={{color:filled?'teal.300':'#d4d4d8'}} transition="color 150ms ease" pointerEvents="none"><Search size={16}/></Box><Input ref={input} type="search" pl="9" pr="10" css={{'&::-webkit-search-cancel-button':{WebkitAppearance:'none'}}} value={value} placeholder={label} aria-label={label} borderWidth="1px" borderColor={filled?'teal.600':'border'} bg={filled?'teal.50':'bg'} _dark={{borderColor:filled?'teal.400':'#71717a',bg:filled?'#0b2422':'#141416'}} _hover={{borderColor:filled?'teal.500':'border.emphasized'}} _focusVisible={{outline:'none',borderColor:'teal.500',boxShadow:'0 0 0 3px var(--chakra-colors-teal-subtle)',_dark:{borderColor:'teal.300'}}} transition="border-color 150ms ease, background-color 150ms ease, box-shadow 150ms ease" _motionReduce={{transition:'none'}} onChange={e=>onChange(e.target.value)}/>{value.length>0&&<IconButton type="button" aria-label={t('清除搜尋')} title={t('清除搜尋條件')} size="xs" variant="ghost" colorPalette="teal" color="teal.fg" _hover={{bg:'teal.subtle'}} position="absolute" right="1.5" top="50%" transform="translateY(-50%)" onClick={()=>{onChange('');input.current?.focus();}}><X size={14}/></IconButton>}</Box>;
}
export default function DungeonsPage(){
 const {t,locale}=useI18n();
 const [data,setData]=useState<DungeonData|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const [detail,setDetail]=useState(false),[itemType,setItemType]=useState('all'),[controlsPinned,setControlsPinned]=useState(false);
 const kindTabs=useRef<HTMLDivElement>(null);
 const overview=useRef<HTMLDivElement>(null),previousCardRects=useRef(new Map<string,{left:number;top:number}>()),cardAnimations=useRef<Animation[]>([]);
 const captureOverview=()=>{const positions=new Map<string,{left:number;top:number}>();for(const element of overview.current?.querySelectorAll<HTMLElement>('[data-dungeon-card]')??[]){const r=element.getBoundingClientRect();positions.set(element.dataset.dungeonCard!,{left:r.left+window.scrollX,top:r.top+window.scrollY});}previousCardRects.current=positions;};
 const [selected,setSelected]=useState(36),[kind,setKind]=useState('all'),[globalQuery,setGlobalQuery]=useState(''),[dungeonQuery,setDungeonQuery]=useState(''),[query,setQuery]=useState(''),[boss,setBoss]=useState('all'),[qualities,setQualities]=useState<FilterQuality[]>([]),[info,setInfo]=useState<Listing|null>(null),[market,setMarket]=useState('tw-house-110');
 const [availability,setAvailability]=useState<{market:string;ids:number[]}>({market:'',ids:[]});
 useEffect(()=>{let alive=true;initialPreferences().then(settings=>{if(alive)setMarket(normalizeMarketId(new URLSearchParams(location.search).get('market')||rememberedMarket()||`${settings.region}-house-110`));});return()=>{alive=false;};},[]);
 useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');fetch(`/api/dungeons?locale=${locale}&v=raid-v3-20261228`,{signal:controller.signal}).then(async r=>{const body=await r.json();if(!r.ok)throw Error(body.error);return body as DungeonData;}).then(value=>{setData(value);setSelected(previous=>value.dungeons.some(d=>d.id===previous)?previous:value.dungeons[0]?.id??0);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[locale,retry]);
 useEffect(()=>{const controller=new AbortController();const refresh=()=>fetch(`/api/auctions/availability?market=${encodeURIComponent(market)}`,{signal:controller.signal,cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return r.json();}).then(j=>{if(!controller.signal.aborted)setAvailability({market,ids:j.itemIds});}).catch(()=>{if(!controller.signal.aborted)setAvailability({market,ids:[]});});void refresh();const timer=setInterval(refresh,60000);return()=>{controller.abort();clearInterval(timer);};},[market]);
 const dungeons=data?.dungeons??[],searching=!!globalQuery.trim();
 const matches=useMemo(()=>dungeonSearchMatches(data?.dungeons??[],globalQuery),[data,globalQuery]);
 const picker=dungeons.filter(d=>(kind==='all'||d.kind===kind)&&(!dungeonQuery.trim()||[d.name,d.english].some(n=>n.toLocaleLowerCase().includes(dungeonQuery.trim().toLocaleLowerCase()))));
 useEffect(()=>{const eligible=(data?.dungeons??[]).filter(d=>kind==='all'||d.kind===kind);const first=eligible.find(d=>!globalQuery.trim()||(matches.get(d.id)?.count??0)>0);if(first)setSelected(previous=>eligible.some(d=>d.id===previous&&(!globalQuery.trim()||(matches.get(d.id)?.count??0)>0))?previous:first.id);},[data,kind,globalQuery,matches]);
 useLayoutEffect(()=>{
  for(const animation of cardAnimations.current)animation.cancel();cardAnimations.current=[];
  if(detail||matchMedia('(prefers-reduced-motion: reduce)').matches){previousCardRects.current.clear();return;}
  for(const element of overview.current?.querySelectorAll<HTMLElement>('[data-dungeon-card]')??[]){
   const old=previousCardRects.current.get(element.dataset.dungeonCard!);if(!old)continue;
   const r=element.getBoundingClientRect(),dx=old.left-r.left-window.scrollX,dy=old.top-r.top-window.scrollY;
   if(Math.abs(dx)<1&&Math.abs(dy)<1)continue;
   // Bound travel for cards originally far below the viewport, while preserving direction.
   const travel=Math.max(-600,Math.min(600,dy)),opacity=Number(getComputedStyle(element).opacity); 
   cardAnimations.current.push(element.animate([{transform:`translate(${dx}px, ${travel}px)`,opacity:opacity*.7},{transform:'translate(0, 0)',opacity}],{duration:600,easing:'cubic-bezier(.22,1,.36,1)'}));
  }
  previousCardRects.current.clear();
 },[globalQuery,kind,dungeonQuery,data,detail]);
 useEffect(()=>()=>{for(const animation of cardAnimations.current)animation.cancel();},[]);
 const dungeon=dungeons.find(d=>d.id===selected);
 const [wing,setWing]=useState('all');
 const sections=dungeonWings(selected,dungeon?.bosses??[]);
 const bosses=sections.find(g=>g.labels.en===wing)?.bosses??dungeon?.bosses??[];
 const baseDrops=bosses.flatMap(b=>b.items.filter(i=>matchesDungeonDrop(i,query)&&(!qualities.length||qualities.includes(i.quality as FilterQuality))).map(item=>({item,boss:b})));
 const typeOptions=dungeonTypeOptions(baseDrops.map(row=>row.item));
 const filtered=itemType==='all'?baseDrops:baseDrops.filter(row=>(row.item.type?.id??'unknown')===itemType);
 useEffect(()=>{if(itemType!=='all'&&!typeOptions.some(option=>option.value===itemType))setItemType('all');},[itemType,typeOptions]);
 useEffect(()=>{
  const path=location.pathname;
  let frame=0;
  const restoreView=()=>{
   if(location.pathname!==path)return;
   const id=history.state?.dungeonDetailId;
   setControlsPinned(false);
   setDetail(Number.isSafeInteger(id));
   if(Number.isSafeInteger(id))setSelected(id);
   // Run after the browser restores the previous entry's scroll position.
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}));
  };
  if(history.state?.dungeonDetailId)restoreView();
  window.addEventListener('popstate',restoreView);
  return ()=>{window.removeEventListener('popstate',restoreView);cancelAnimationFrame(frame);};
 },[]);
 const backToDungeons=()=>{
  if(history.state?.dungeonDetailId){history.back();return;}
  setControlsPinned(false);
  setDetail(false);
  window.scrollTo({top:0,behavior:'instant'});
 };
 const controls=useRef<HTMLDivElement>(null);
 const bossCards=useRef<HTMLDivElement>(null),bossPositions=useRef(new Map<string,{left:number;top:number}>()),bossAnimations=useRef<Animation[]>([]);
 useLayoutEffect(()=>{
  const element=controls.current,root=bossCards.current;if(!detail||!element||!root)return;
  const measure=()=>root.style.setProperty('--dungeon-controls-height',`${Math.ceil(element.getBoundingClientRect().height)}px`);
  measure();const observer=new ResizeObserver(measure);observer.observe(element);
  return()=>observer.disconnect();
 },[detail]);
 useMasonryLayout(bossCards,`${detail}:${selected}:${wing}:${boss}:${query}:${qualities.join(',')}:${data?.checkedAt}:${locale}:${itemType}`);
 useBossHeaderPinned(bossCards,`${detail}:${selected}:${wing}:${boss}:${query}:${qualities.join(',')}:${data?.checkedAt}:${locale}:${itemType}`);
 const listScrollFrame=useRef(0);
 useEffect(()=>()=>cancelAnimationFrame(listScrollFrame.current),[]);
 const captureBosses=()=>{bossPositions.current=new Map([...bossCards.current?.querySelectorAll<HTMLElement>('[data-boss-card]')??[]].map(element=>{const rect=element.getBoundingClientRect();return [element.dataset.bossCard!,{left:rect.left+window.scrollX,top:rect.top+window.scrollY}];}));};
 const scrollToFirst=()=>{
  cancelAnimationFrame(listScrollFrame.current);
  // Wait for the menu to close and masonry to place the promoted card.
  listScrollFrame.current=requestAnimationFrame(()=>{listScrollFrame.current=requestAnimationFrame(()=>{
   const list=bossCards.current;if(!list)return;
   const headerHeight=document.querySelector('header')?.getBoundingClientRect().height??0,filterHeight=controls.current?.getBoundingClientRect().height??0;
   window.scrollTo({top:Math.max(0,window.scrollY+list.getBoundingClientRect().top-headerHeight-filterHeight),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });});
 };
 const selectBoss=(value:string)=>{captureBosses();setQuery('');setQualities([]);setItemType('all');setBoss(value);scrollToFirst();};
 useLayoutEffect(()=>{
  for(const animation of bossAnimations.current)animation.cancel();bossAnimations.current=[];
  if(!detail||matchMedia('(prefers-reduced-motion: reduce)').matches){bossPositions.current.clear();return;}
  for(const element of bossCards.current?.querySelectorAll<HTMLElement>('[data-boss-card]')??[]){const before=bossPositions.current.get(element.dataset.bossCard!);if(before===undefined)continue;const rect=element.getBoundingClientRect(),dx=before.left-rect.left-window.scrollX,dy=before.top-rect.top-window.scrollY;if(Math.abs(dx)<1&&Math.abs(dy)<1)continue;bossAnimations.current.push(element.animate([{transform:`translate(${dx}px,${Math.max(-600,Math.min(600,dy))}px)`,opacity:.6},{transform:'translate(0,0)',opacity:1}],{duration:600,easing:'cubic-bezier(.22,1,.36,1)'}));}
  bossPositions.current.clear();
 },[boss,detail]);
 useEffect(()=>()=>{for(const animation of bossAnimations.current)animation.cancel();},[]);
 const reset=()=>{setWing("all");setBoss('all');setQuery('');setQualities([]);setItemType('all');};
 return <Box className="sky-home" minH="100vh" bg="bg" color="fg"><SiteHeader onDungeonNavigate={detail?backToDungeons:undefined} active="dungeons" marketId={market} onRegionChange={region=>{const next=switchRegion([],classifyMarket({id:market,label:'',faction:'alliance'}),region);setMarket(next.id);rememberMarket(next.id);}}/>
 <Container as="main" maxW="1580px" py="6" px={{base:4,md:6,xl:8,'2xl':12}}><Text fontSize="sm" color="fg.muted" mb="5">{t('依副本與首領查詢掉落物品；搜尋物品可標示對應的副本與首領。')}</Text>
 <Box ref={overview} className="dungeon-search-panel" display={detail?'none':'block'} borderWidth="1px" borderRadius="xl" p={{base:'3',md:'4'}} mb="5">
 <SearchField label={t('搜尋所有副本的掉落物品')} value={globalQuery} onChange={v=>{captureOverview();setGlobalQuery(v);setKind('all');setDungeonQuery('');reset();}}/>
 <Flex gap="3" my="3" wrap="wrap" align="center"><Flex ref={kindTabs} className="dungeon-kind-tabs" role="group" aria-label={t('副本類型')} gap="1" flexShrink="0"><FilterIndicator group={kindTabs} active={kind} kind="topic" layoutKey={locale}/>{[['all','全部'],['dungeon','地下城'],['raid','團隊副本']].map(([value,label])=><Button key={value} data-topic={value} size="sm" variant="plain" aria-pressed={kind===value} onClick={()=>{captureOverview();setKind(value);setDungeonQuery('');reset();}}>{t(label)} <Text as="span" className="dungeon-kind-count" fontSize="xs">{dungeons.filter(d=>value==='all'||d.kind===value).length}</Text></Button>)}</Flex>{kind==='all'&&<Box className="dungeon-name-search"><SearchField label={t('搜尋副本名稱')} value={dungeonQuery} onChange={v=>{captureOverview();setDungeonQuery(v);}}/></Box>}</Flex>
 {loading&&!data&&<DungeonOverviewSkeleton/>}
 {dungeonOverviewGroups(picker,globalQuery,matches).map(group=><section className="dungeon-level-group" key={group.key} aria-label={group.key==='search'?group.label:group.level===null?t('暫未收錄'):`${t('等級')} ${group.level} ~ ${group.level+10}`}><Text as="h2" className="dungeon-level-heading" fontSize="md" fontWeight="600" mb="3"><span className="dungeon-level-heading-content">{group.key==='search'?group.label:group.level===null?t('暫未收錄'):`${t('等級')} ${group.level} ~ ${group.level+10}`}</span></Text><div className="dungeon-overview">{group.dungeons.map(d=><button key={d.id} data-dungeon-card={d.id} className="dungeon-cover" aria-label={d.name} data-match={searching&&(matches.get(d.id)?.count??0)>0} data-dim={searching&&!(matches.get(d.id)?.count??0)} onClick={()=>{history.pushState({dungeonDetailId:d.id},'',location.href);setSelected(d.id);reset();setQuery(globalQuery);setBoss(dungeonSearchBoss(d.bosses,globalQuery));setDetail(true);window.scrollTo({top:0,behavior:'instant'});}}>
 {d.background&&<img className="dungeon-cover-art" src={d.background} alt="" loading="lazy" onLoad={e=>applyArtworkAccent(e.currentTarget)}/>}<span className="dungeon-cover-shade"/><span className="dungeon-cover-content"><small>{t(d.kind==='raid'?'團隊副本':'地下城')} · {d.players??'—'} {t('人')}</small><strong>{d.name}</strong><span>{t('適合等級')} {d.range?d.range.join('–'):'—'} · {d.bosses.filter(b=>!b.trash&&!b.sourceType).length} {t('首領')}</span>{searching&&<span className="dungeon-cover-matches">{matches.get(d.id)?.count??0} {t('件符合物品')}</span>}</span></button>)}</div>{group.key==='search'&&!group.dungeons.length&&<Text fontSize="sm" color="fg.muted" py="3">{locale==='en'?`No instances drop items matching “${group.label}”`:locale==='ko'?`“${group.label}”에 해당하는 아이템을 드롭하는 인스턴스가 없습니다`:`找不到有符合「${group.label}」掉落物品的副本`}</Text>}</section>)}
 {!picker.length&&!loading&&<Text fontSize="sm" color="fg.muted">{t('找不到符合條件的副本')}</Text>}</Box>
 {error?<Box role="alert"><Text>{t(error)}</Text><Button mt="3" onClick={()=>setRetry(n=>n+1)}>{t('重試')}</Button></Box>:detail&&dungeon&&<Box borderWidth="1px" borderRadius="xl" p={{base:'3',md:'5'}}>
 <Button variant="plain" size="sm" mb="3" onClick={backToDungeons}><ArrowLeft size={16}/>{t('返回副本列表')}</Button>
 <div className="dungeon-cover dungeon-detail-cover">{dungeon.background&&<img className="dungeon-cover-art" src={dungeon.background} alt="" onLoad={e=>applyArtworkAccent(e.currentTarget)}/>}<span className="dungeon-cover-shade"/><div className="dungeon-cover-content"><small>{t(dungeon.kind==='raid'?'團隊副本':'地下城')} · {dungeon.players??'—'} {t('人')}</small><h1>{dungeon.name}</h1><span>{t('適合等級')}：{dungeon.range?dungeon.range.join('–'):t('尚未提供')}</span>{dungeon.name!==dungeon.english&&<span>{dungeon.english}</span>}</div></div>
 <Flex gap="3" wrap="wrap" my="3">{dungeon.new&&<Badge colorPalette="teal">{t('永恆新增')}</Badge>}</Flex>
 <Text fontSize="xs" color="fg.muted" mb="4">{t('掉落確認與掉落率分開標示；經典版參考率不代表永恆實際機率。')}</Text>
 {sections.length>0&&<Flex gap="2" mb="3" wrap="wrap" align="center" role="group" aria-label={locale==='en'?'Wing':locale==='ko'?'구역':'副本分區'}>
  {[{labels:{'zh-TW':'全部分區',en:'all',ko:'전체'},bosses:dungeon.bosses},...sections].map(group=>{
   const key=group.labels.en;
   const count=group.bosses.reduce((sum,b)=>sum+b.items.filter(i=>matchesDungeonDrop(i,query)&&(!qualities.length||qualities.includes(i.quality as FilterQuality))&&(itemType==='all'||(i.type?.id??'unknown')===itemType)).length,0);
   return <Button key={key} size="sm" variant={wing===key?'solid':'outline'} colorPalette={wing===key?'blue':'gray'} aria-pressed={wing===key} opacity={query.trim()&&!count&&wing!==key?.55:1} onClick={()=>{setWing(key);setBoss(dungeonSearchBoss(group.bosses,query));}}>
    {key==='all'&&locale==='en'?'All wings':group.labels[locale]}<span style={{opacity:.75}}>{count}</span>
   </Button>;
  })}
 </Flex>}
 <Box mb="3" className="dungeon-detail-search"><SearchField label={t('搜尋此副本的掉落物品')} value={query} onChange={v=>{setQuery(v);setBoss(dungeonSearchBoss(bosses,v));}}/></Box>
 <Box ref={controls} className="dungeon-controls" bg="bg" pt="3" pb="6"><div className="dungeon-filter-grid">
 <div className="dungeon-primary-select"><ItemTypeMenu label={t('首領篩選')} value={boss} options={[{value:'all',label:t('全部首領與怪物'),count:bosses.reduce((count,b)=>count+b.items.length,0)},...bosses.map(b=>({value:b.key,label:b.trash?t('其他怪物掉落'):b.name,count:b.items.length}))]} onChange={selectBoss}/></div>
 <Text className="dungeon-filter-count" fontSize="sm" color="fg.muted">{t('符合條件')} {filtered.length} {t('筆掉落紀錄')}</Text>
 <Box className="dungeon-filter-context"><DungeonContextBadge key={dungeon.id} dungeon={dungeon} controls={controls} onPinnedChange={setControlsPinned}/></Box>
 <Box className="dungeon-filter-back"><Box data-pinned={controlsPinned} opacity={controlsPinned?1:0} visibility={controlsPinned?'visible':'hidden'} pointerEvents={controlsPinned?'auto':'none'} aria-hidden={!controlsPinned} inert={!controlsPinned}><ParchmentBackButton label={t('返回副本列表')} onClick={backToDungeons}/></Box></Box>
 <Box className="dungeon-filter-quality"><QualityFilter selected={qualities} onChange={v=>{setQualities(v);setBoss('all');}}/></Box>
 <Box className="dungeon-filter-type"><ItemTypeMenu label={t('物品類別')} value={itemType} options={[{value:'all',label:t('全部類型'),count:new Set(baseDrops.map(row=>row.item.id)).size},...typeOptions.map(option=>({...option,label:t(option.label)}))]} onChange={value=>{setItemType(value);setBoss('all');scrollToFirst();}}/></Box>
 </div></Box>
 <div ref={bossCards} className="dungeon-boss-cards">{promoteDungeonBoss(bosses.filter(b=>!query.trim()&&!qualities.length&&itemType==='all'||filtered.some(row=>row.boss.key===b.key)),boss).map(b=><BossLootCard key={`${dungeon.id}:${b.key}:${query}:${qualities.join(',')}:${itemType}`} boss={b} items={filtered.filter(row=>row.boss.key===b.key).map(row=>row.item)} active={boss===b.key} onInspect={item=>setInfo(listing(item))}/>)}</div>
 {!filtered.length&&<Box textAlign="center" py="8"><Text color="fg.muted">{t('目前沒有符合條件的掉落紀錄')}</Text><Button size="sm" mt="4" onClick={()=>{setGlobalQuery('');reset();}}>{t('清除篩選')}</Button></Box>}
 </Box>}

 {data&&<Text fontSize="xs" color="fg.muted" mt="5">ForeverDB · {data.build} · {new Date(data.checkedAt).toLocaleDateString(locale==='zh-TW'?'zh-TW':locale)}{data.raidLootReference&&` · ${locale==='zh-TW'?'社群掉落補充':locale==='ko'?'커뮤니티 드롭 참고':'Community loot supplement'} ${data.raidLootReference.build} · ${new Date(data.raidLootReference.checkedAt).toLocaleDateString(locale==='zh-TW'?'zh-TW':locale)}`}</Text>}
 </Container><ItemInfoDialog marketId={market} item={info} onClose={()=>setInfo(null)} canViewMarket={item=>availability.market===market&&availability.ids.includes(item.itemId)} onViewMarket={item=>{location.href=auctionLink(market,item.name);}}/></Box>;
}
