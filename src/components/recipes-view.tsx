'use client';
import {RecipeProfit} from './craft-profit';
import {createPortal} from 'react-dom';
import {useEffect,useLayoutEffect,useId,useMemo,useRef,useState,type CSSProperties} from 'react';
import {Badge,Box,Button,Container,Flex,HStack,IconButton,Input,Portal,Skeleton,Stack,Text} from '@chakra-ui/react';
import {ArrowLeft,ArrowUp,BookOpen,ChevronDown,ChevronLeft,ChevronRight,PackageSearch,Search,X} from 'lucide-react';
import {SiteHeader} from '@/components/site-header';
import {ParchmentBackButton} from '@/components/parchment-back-button';
import '@/app/recipes/recipes.css';
import {ItemInfoDialog} from '@/components/item-info-dialog';
import {QualityFilter} from '@/components/quality-filter';
import type {FilterQuality} from '@/lib/quality-filter';
import {ItemName} from '@/components/item-name';
import {useI18n} from '@/components/i18n-provider';
import {initialPreferences} from '@/lib/initial-preferences';
import {rememberMarket,rememberedMarket} from '@/lib/market-preference';
import {classifyMarket,normalizeMarketId,switchRegion} from '@/lib/markets';
import {itemDisplayName} from '@/lib/locales';
import {auctionLink} from '@/lib/auction-link';
import {RecipeTypeFilter} from './recipe-type-filter';
import {recipeTypeOptions,matchesRecipeType,recipeType} from '@/lib/recipe-types';
import {filterRecipeList,type RecipeList,type RecipeEntry} from '@/lib/recipe-list';
import {professionAppearance} from '@/lib/profession-appearance';
import {iconCandidates} from '@/lib/crafting-icons';
import type {CraftItem} from '@/lib/crafting';
import type {Listing} from '@/lib/model';

// Divisible by every supported column count (1–4), so intermediate pages fill complete rows.
const pageSize=60;
const professions=['鍊金術','鍛造','工程學','裁縫','製皮','附魔','烹飪','急救','採礦','草藥學','剝皮','釣魚','其他技能書'];
function asListing(item:CraftItem):Listing{return {id:String(item.id),itemId:item.id,name:item.name,english:item.english??item.name,localized:item.localized,category:item.classification?.subclassName??'',icon:item.icon??undefined,quality:item.quality,quantity:0,unitPrice:null,bid:null};}
function RecipeIcon({item,small=false}:{item:CraftItem;small?:boolean}){
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>setAttempt(0),[item.id,item.icon]);
 const src=iconCandidates(item.icon)[attempt];
 return <span className={`recipe-icon${small?' recipe-icon-small':''}`} aria-hidden="true">{src?<img key={src} src={src} width={small?26:36} height={small?26:36} alt="" loading="lazy" onError={()=>setAttempt(value=>value+1)}/>:<BookOpen size={small?15:20}/>}</span>;
}
function RecipeRow({recipe,onInspect,expanded,onToggle}:{recipe:RecipeEntry;onInspect:(item:CraftItem)=>void;expanded:boolean;onToggle:()=>void}){
 const {t}=useI18n();
 const primary=recipe.book??recipe.craftedItem!;
 return <article className="recipe-entry" data-expanded={expanded} role="button" tabIndex={0} aria-label={`${t('物品介紹')} · ${recipe.name}`} onClick={event=>{if((event.target as Element).closest('button, a, input, select, textarea'))return;if(window.getSelection()?.toString())return;onInspect(primary);}} onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='Enter'||event.key===' '){event.preventDefault();onInspect(primary);}}}>
  <div className="recipe-row">
   <div className="recipe-main"><RecipeIcon key={primary.id} item={primary}/><div className="recipe-name"><button type="button" className="recipe-item-link recipe-title" onClick={()=>onInspect(primary)}><ItemName item={{...primary,name:recipe.name}}/></button><Text fontSize="xs" color="fg.muted" mt="1">{recipe.book?t('配方書'):t('製作配方')}{recipe.itemLevel!==null?` · ${t('物品等級')} ${recipe.itemLevel}`:''}</Text>{recipe.source==='classic1x'&&<Badge size="xs" mt="1">{t('經典版參考')}</Badge>}</div></div>
   <div className="recipe-source">{recipe.sources.length?<Flex gap="1.5" wrap="wrap">{recipe.sources.map((source,index)=><Badge key={index} size="xs" variant="subtle" title={source.reference?t(source.referenceLabel??'來源參考'):undefined}>{t(source.label)}{source.name?` · ${source.name}`:''}{source.reference?` · ${t(source.referenceLabel??'來源參考')}`:''}</Badge>)}</Flex>:<Text fontSize="xs" color="fg.muted">{t('學習來源未收錄')}</Text>}</div>
   <div className="recipe-card-actions"><div className="recipe-skill" title={t('技能需求')}><span>{t('技能需求')}</span><strong>{recipe.skill??t('未收錄')}</strong></div><IconButton className="recipe-expand" size="sm" variant="ghost" aria-label={`${t(expanded?'收合':'查看詳情')} · ${recipe.name}`} aria-expanded={expanded} aria-controls={`details-${recipe.key}`} onClick={onToggle}><ChevronDown size={17}/></IconButton></div>
  </div>
 </article>;
}
function RecipeDetails({market,recipe,onInspect,listed,onMarket}:{market:string;recipe:RecipeEntry;onInspect:(item:CraftItem)=>void;listed:boolean;onMarket:(item:CraftItem)=>void}){
 const {t}=useI18n();
 const primary=recipe.book??recipe.craftedItem!;
 return <Stack id={`details-${recipe.key}`} className="recipe-details" gap="3">
   <Box><div className="recipe-detail-heading"><Text fontSize="sm" fontWeight="600" flexShrink={0}>{t('合成材料')}</Text>{listed&&<Button className="recipe-market-reveal" size="xs" variant="outline" colorPalette="teal" onClick={()=>onMarket(primary)}>{t('拍賣場')}</Button>}</div>{recipe.reagents.length?<div className="recipe-materials">{recipe.reagents.map((reagent,index)=><button type="button" className="recipe-material" style={{'--material-delay':`${180+Math.min(index,8)*55}ms`} as CSSProperties} key={`${reagent.item.id}:${index}`} onClick={()=>onInspect(reagent.item)}><RecipeIcon item={reagent.item} small/><span className="recipe-material-name"><ItemName item={reagent.item}/></span><span className="recipe-material-quantity">× {reagent.quantity}</span></button>)}</div>:<Text fontSize="sm" color="fg.muted">{t('材料明細尚未收錄。')}</Text>}</Box>
   {recipe.reagents.length>0&&<Box maxW="480px" w="full" mx="auto"><RecipeProfit key={market} recipe={recipe} market={market}/></Box>}
  </Stack>;
}

function RecipeGroup({market,recipes,columns,expandedKey,onToggle,onInspect,listedIds,onMarket}:{market:string;listedIds:ReadonlySet<number>;onMarket:(item:CraftItem)=>void;recipes:RecipeEntry[];columns:number;expandedKey:string|null;onToggle:(key:string)=>void;onInspect:(item:CraftItem)=>void}){
 const selected=recipes.find(recipe=>recipe.key===expandedKey);
 const [previous,setPrevious]=useState<RecipeEntry|undefined>(selected);
 useEffect(()=>{if(selected)setPrevious(selected);},[selected]);

 const displayed=selected??previous;
 const index=displayed?recipes.findIndex(recipe=>recipe.key===displayed.key):0;
 return <div className="recipe-group" data-expanded={!!selected} style={{'--selected-column':Math.max(0,index)} as CSSProperties}>
  {recipes.map(recipe=><RecipeRow key={recipe.key} recipe={recipe} expanded={recipe.key===expandedKey} onToggle={()=>onToggle(recipe.key)} onInspect={onInspect}/>)}
  <div className="recipe-expansion" data-open={!!selected} aria-hidden={!selected} inert={!selected}>
   <div className="recipe-expansion-clip">
    {displayed&&<div className="recipe-detail-panel" data-first={index===0} data-last={index===columns-1}>
     <div className="recipe-detail-content" key={displayed.key}><RecipeDetails market={market} recipe={displayed} onInspect={onInspect} listed={listedIds.has((displayed.book??displayed.craftedItem!).id)} onMarket={onMarket}/></div>
    </div>}
   </div>
  </div>
 </div>;
}

type RecipesViewProps={active?:boolean;embedded?:boolean;externalQuery?:string;onQueryChange?:(value:string)=>void;categorySlot?:HTMLElement|null;initialMarket?:string;onBack?:()=>void;onMarket?:(item:CraftItem|Listing,market:string)=>void};
export default function RecipesView({initialMarket,onBack,onMarket,active=true,embedded=false,externalQuery,onQueryChange,categorySlot}:RecipesViewProps){
 const {t,locale}=useI18n();
 const controls=useRef<HTMLDivElement>(null),floatingProfession=useRef<HTMLDivElement>(null);
 const [pinned,setPinned]=useState(false);
 useEffect(()=>{
  if(!active){setPinned(false);return;}
  let frame=0;
  const measure=()=>{frame=0;const bar=controls.current;if(!bar)return;const top=document.querySelector('header')?.getBoundingClientRect().bottom??0;setPinned(bar.getBoundingClientRect().top<=top+1);};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
  const observer=new ResizeObserver(schedule);
  for(const element of [controls.current,document.querySelector('header')])if(element)observer.observe(element);
  schedule();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
 },[active]);
 const professionCutoutId=`profession-cutout-${useId().replaceAll(':','')}`;
 const [data,setData]=useState<RecipeList|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const resetScrollOnProfessionChange=useRef(false);
 const [profession,setProfession]=useState('鍊金術'),[localQuery,setLocalQuery]=useState(''),[page,setPage]=useState(1),[info,setInfo]=useState<Listing|null>(null),[market,setMarket]=useState(initialMarket??'tw-house-110');
 useLayoutEffect(()=>{
  if(!resetScrollOnProfessionChange.current)return;
  resetScrollOnProfessionChange.current=false;
  window.scrollTo({top:0,behavior:'instant'});
 },[profession]);

 useLayoutEffect(()=>{
  if(!active||!pinned||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const destinations=[...(controls.current?.querySelectorAll<HTMLElement>('[data-docked-profession]')??[]),...(floatingProfession.current?.querySelectorAll<HTMLElement>('[data-docked-profession]')??[])];
  const animations:Animation[]=[];
  destinations.forEach((destination,index)=>{
   animations.push(destination.animate([
    {opacity:0,transform:'translateY(-20px) scaleY(.94)',offset:0},
    {opacity:1,transform:'translateY(3px) scaleY(1.02)',offset:.68},
    {opacity:1,transform:'translateY(-1px) scaleY(1)',offset:.86},
    {opacity:1,transform:'translateY(0) scaleY(1)',offset:1}
   ],{duration:440,delay:index*55,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));
   const image=destination.querySelector('img');
   if(image)animations.push(image.animate([
    {opacity:.1,transform:'translate(10px,-6px)'},
    {opacity:.8,transform:'translate(-2px,1px)',offset:.75},
    {opacity:.65,transform:'translate(0,0)'}
   ],{duration:360,delay:110+index*55,easing:'ease-out',fill:'backwards'}));
  });
  return()=>animations.forEach(animation=>animation.cancel());
 },[active,pinned,profession]);
 const query=externalQuery??localQuery;
 const setQuery=(value:string)=>{setLocalQuery(value);onQueryChange?.(value);};
 const previousQuery=useRef(externalQuery);
 useEffect(()=>{if(previousQuery.current!==externalQuery){previousQuery.current=externalQuery;setPage(1);setExpandedKey(null);}},[externalQuery]);
 const [qualities,setQualities]=useState<FilterQuality[]>([]),[typeFilter,setTypeFilter]=useState('all');
 const [listed,setListed]=useState<{market:string;ids:Set<number>}>({market:'',ids:new Set()});
 const [restored,setRestored]=useState(false);const restoreY=useRef<number|null>(null);
 const [expandedKey,setExpandedKey]=useState<string|null>(null),[columns,setColumns]=useState(1);
 useEffect(()=>{const queries=[matchMedia('(min-width: 360px)'),matchMedia('(min-width: 960px)'),matchMedia('(min-width: 1280px)')];const update=()=>setColumns(queries[2].matches?4:queries[1].matches?3:queries[0].matches?2:1);update();queries.forEach(query=>query.addEventListener('change',update));return()=>queries.forEach(query=>query.removeEventListener('change',update));},[]);
 useEffect(()=>{
  try{const saved=JSON.parse(sessionStorage.getItem('recipes-view-v1')??'null');if(saved){if(Array.isArray(saved.qualities))setQualities(saved.qualities.filter((value:unknown):value is FilterQuality=>value==='EPIC'||value==='RARE'||value==='UNCOMMON'));if(typeof saved.profession==='string')setProfession(saved.profession);if(typeof saved.typeFilter==='string')setTypeFilter(saved.typeFilter);if(typeof saved.query==='string')setQuery(saved.query);if(Number.isSafeInteger(saved.page)&&saved.page>0)setPage(saved.page);if(typeof saved.expandedKey==='string')setExpandedKey(saved.expandedKey);if(!embedded&&Number.isFinite(saved.scrollY))restoreY.current=saved.scrollY;}}catch{}
  setRestored(true);
 },[]);
 useEffect(()=>{
  if(!restored||!active)return;
  const save=()=>{try{sessionStorage.setItem('recipes-view-v1',JSON.stringify({profession,typeFilter,query,page,expandedKey,qualities,scrollY:restoreY.current??window.scrollY}));}catch{}};
  save();window.addEventListener('scroll',save,{passive:true});window.addEventListener('pagehide',save);
  return()=>{window.removeEventListener('scroll',save);window.removeEventListener('pagehide',save);};
 },[restored,active,profession,typeFilter,query,page,expandedKey,qualities]);
 useEffect(()=>{
  if(!restored||loading||!data||restoreY.current===null)return;
  const timer=setTimeout(()=>{window.scrollTo({top:restoreY.current??0,behavior:'instant'});restoreY.current=null;},750);
  return()=>clearTimeout(timer);
 },[restored,loading,data,columns]);
 useEffect(()=>{
  const controller=new AbortController();
  const refresh=()=>fetch(`/api/auctions/availability?market=${encodeURIComponent(market)}`,{signal:controller.signal,cache:'no-store'}).then(async response=>{if(!response.ok)throw Error();return response.json();}).then(value=>{if(!controller.signal.aborted)setListed({market,ids:new Set<number>(value.itemIds)});}).catch(()=>{if(!controller.signal.aborted)setListed({market,ids:new Set()});});
  void refresh();const timer=setInterval(refresh,60000);window.addEventListener('focus',refresh);
  return()=>{controller.abort();clearInterval(timer);window.removeEventListener('focus',refresh);};
 },[market]);
 useEffect(()=>{if(!active)setInfo(null);},[active]);
 const listedIds=listed.market===market?listed.ids:new Set<number>();
 const viewMarket=(item:CraftItem|Listing)=>{if(onMarket){onMarket(item,market);return;}location.href=auctionLink(market,itemDisplayName(item,locale));};

 useEffect(()=>{if(initialMarket){setMarket(initialMarket);return;}let active=true;initialPreferences().then(settings=>{if(active)setMarket(normalizeMarketId(new URLSearchParams(location.search).get('market')||rememberedMarket()||`${settings.region}-house-110`));});return()=>{active=false;};},[initialMarket]);
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError(false);
  fetch(`/api/recipes?locale=${locale}&v=catalog-book-links-v4`,{signal:controller.signal}).then(async response=>{if(!response.ok)throw Error();return response.json() as Promise<RecipeList>;}).then(value=>{if(!controller.signal.aborted)setData(value);}).catch(()=>{if(!controller.signal.aborted)setError(true);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[locale,retry]);
 const counts=useMemo(()=>{const result=new Map<string,number>();for(const recipe of data?.recipes??[])result.set(recipe.profession,(result.get(recipe.profession)??0)+1);return result;},[data]);
 const searchCounts=useMemo(()=>{const result=new Map<string,number>();if(!query.trim())return result;for(const recipe of filterRecipeList(data?.recipes??[],'all',query,locale,qualities))result.set(recipe.profession,(result.get(recipe.profession)??0)+1);return result;},[data,query,locale,qualities]);
 const searchTotal=[...searchCounts.values()].reduce((sum,count)=>sum+count,0);
 const options=[...professions.filter(value=>counts.has(value)),...[...counts.keys()].filter(value=>!professions.includes(value))];
 const professionRecipes=useMemo(()=>filterRecipeList(data?.recipes??[],profession,'',locale),[data,profession,locale]);
 const typeOptions=useMemo(()=>recipeTypeOptions(professionRecipes),[professionRecipes]);
 const typeCounts=useMemo(()=>{
  const rows=filterRecipeList(professionRecipes,profession,'',locale,qualities),counts=new Map<string,number>([['all',rows.length]]);
  for(const row of rows){const id=recipeType(row).id;counts.set(id,(counts.get(id)??0)+1);}return counts;
 },[professionRecipes,profession,locale,qualities]);
 useEffect(()=>{if(data&&typeFilter!=='all'&&!typeOptions.some(option=>option.id===typeFilter)){setTypeFilter('all');setPage(1);setExpandedKey(null);}},[data,typeOptions,typeFilter]);
 const filtered=useMemo(()=>filterRecipeList(professionRecipes,profession,query,locale,qualities).filter(recipe=>matchesRecipeType(recipe,typeFilter)),[professionRecipes,profession,query,locale,qualities,typeFilter]);
 const pages=Math.max(1,Math.ceil(filtered.length/pageSize)),currentPage=Math.min(page,pages),start=(currentPage-1)*pageSize;
 const appearance=professionAppearance(profession);
 const returnToProfessions=()=>document.querySelector('.recipe-profession-options')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
 const professionBadge=<Button data-docked-profession="" size="xs" h="7" minW="14" pl="2.5" pr="6" position="relative" overflow="hidden" bg={appearance.color} color="white" _hover={{filter:'brightness(1.15)'}} onClick={returnToProfessions} aria-label={`${t('專業分類')} · ${t(profession)}`}><img src={appearance.icon} alt="" width={36} height={36} style={{position:'absolute',right:-12,top:-4,objectFit:'cover',opacity:.65,filter:`url(#${professionCutoutId})`}}/><Box as="span" position="relative">{t(profession)}</Box></Button>;
 const categories=<Flex className="recipe-profession-options" data-ready={options.length>0} role="group" aria-label={t('專業分類')} gap="2" wrap="wrap"><svg width="0" height="0" aria-hidden="true" focusable="false" style={{position:'absolute',pointerEvents:'none'}}><defs><filter id={professionCutoutId} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  3 3 3 0 -0.36" result="backgroundMask"/><feComposite in="SourceGraphic" in2="backgroundMask" operator="in"/></filter></defs></svg>{options.map(value=>{
  const appearance=professionAppearance(value);
  return <Button key={value} className="recipe-profession-button" data-search-match={!!searchCounts.get(value)} style={{'--profession-color':appearance.color} as CSSProperties} size="sm" variant="plain" aria-pressed={profession===value} onClick={()=>{if(value!==profession){resetScrollOnProfessionChange.current=true;setTypeFilter('all');if(!query.trim())setQualities([]);}setProfession(value);setPage(1);setExpandedKey(null);}}>
   <span className="recipe-profession-art" aria-hidden="true"><img src={appearance.icon} alt="" width={56} height={56} style={{filter:`url(#${professionCutoutId})`}}/></span>
   <span className="recipe-profession-label">{t(value)}</span><span className="recipe-profession-count">{query.trim()?searchCounts.get(value)??0:counts.get(value)}</span>
  </Button>;
 })}{query.trim()&&<Text flexBasis="100%" fontSize="xs" color="fg.muted" role="status">{locale==='zh-TW'?`所有專業共找到 ${searchTotal} 筆；發亮的專業有符合配方，點擊查看。`:locale==='ko'?`전체 전문 기술에서 ${searchTotal}개를 찾았습니다. 강조된 전문 기술을 선택해 확인하세요.`:`${searchTotal} matches across all professions. Select a highlighted profession to view them.`}</Text>}</Flex>;
 return <Box minH={embedded?undefined:"100vh"} bg="bg" color="fg">{!embedded&&<SiteHeader active="recipes" marketId={market} onRegionChange={region=>{const next=switchRegion([],classifyMarket({id:market,label:'',faction:'alliance'}),region);setMarket(next.id);rememberMarket(next.id);}}/>}
  <Container as={embedded?"div":"main"} maxW={embedded?"full":"1440px"} py={embedded?0:{base:6,md:9}} px={embedded?0:{base:4,md:7}}>
   {!embedded&&onBack&&<Button mb="5" variant="outline" size="sm" onClick={onBack}><ArrowLeft size={16}/>{t('回拍賣場')}</Button>}
   {!embedded&&<Flex justify="space-between" gap="4" wrap="wrap" align="end" mb="7"><Box><HStack color="teal.fg" mb="2"><BookOpen size={17}/><Text fontSize="xs">{t('探索製作與學習目標')}</Text></HStack><Text as="h1" fontSize={{base:'2xl',md:'3xl'}} fontWeight="700">{t('專業配方')}</Text><Text mt="2" color="fg.muted" fontSize="sm">{t('依專業瀏覽已收錄配方、製作產物與材料。')}</Text></Box>{data&&!loading&&<Badge size="lg" variant="subtle">{data.recipes.length.toLocaleString()} {t('筆配方')}</Badge>}</Flex>}
   {embedded?(categorySlot?createPortal(categories,categorySlot):null):<>   <Box borderWidth="1px" borderRadius="lg" p={{base:4,md:5}} mb="5">
    <Flex gap="4" justify="space-between" wrap="wrap" align="center" mb="4"><Text fontWeight="600" fontSize="sm">{t('專業分類')}</Text><Box position="relative" w={{base:'full',md:'360px'}}><Box position="absolute" left="3" top="50%" transform="translateY(-50%)" color={query.trim()?'teal.fg':'fg.muted'} _dark={{color:query.trim()?'teal.300':'#d4d4d8'}} transition="color 150ms ease" pointerEvents="none" zIndex={1}><Search size={17}/></Box><Input type="search" pl="10" pr="10" value={query} borderWidth="1px" borderColor={query.trim()?'teal.600':'border'} bg={query.trim()?'teal.50':'bg'} _dark={{borderColor:query.trim()?'teal.400':'#71717a',bg:query.trim()?'#0b2422':'#141416'}} _hover={{borderColor:query.trim()?'teal.500':'border.emphasized'}} _focusVisible={{outline:'none',borderColor:'teal.500',boxShadow:'0 0 0 3px var(--chakra-colors-teal-subtle)',_dark:{borderColor:'teal.300'}}} transition="border-color 150ms ease, background-color 150ms ease, box-shadow 150ms ease" _motionReduce={{transition:'none'}} onChange={event=>{setQuery(event.target.value);setPage(1);setExpandedKey(null);}} placeholder={t('搜尋配方、成品或物品')} aria-label={t('搜尋配方、成品或物品')}/>{query&&<IconButton aria-label={t('清除搜尋')} title={t('清除搜尋條件')} size="xs" variant="ghost" colorPalette="teal" color="teal.fg" _hover={{bg:'teal.subtle'}} position="absolute" right="1.5" top="1.5" onClick={()=>{setQuery('');setPage(1);setExpandedKey(null);}}><X size={14}/></IconButton>}</Box></Flex>
    {categories}
   </Box></>}
   <Flex ref={controls} position="sticky" top="var(--site-header-height, 56px)" zIndex="20" bg="bg" py="2" mb="3" align="center" gap="3" wrap="wrap" justify="space-between" aria-live="polite" boxShadow={pinned?'0 1px 0 var(--chakra-colors-border)':undefined}><HStack gap="3" wrap="wrap" flex="1" minW="0"><RecipeTypeFilter options={typeOptions} counts={typeCounts} selected={typeFilter} onChange={value=>{if(value!==typeFilter)setQuery('');setTypeFilter(value);setPage(1);setExpandedKey(null);}}/><Box ml="auto" opacity={pinned?1:0} visibility={pinned?'visible':'hidden'} pointerEvents={pinned?'auto':'none'} aria-hidden={!pinned} inert={!pinned} order={{base:0,md:1}}><ParchmentBackButton label={t('回拍賣場')} onClick={()=>onBack?onBack():location.assign(auctionLink(market))}/></Box><Text fontSize="sm" color="fg.muted" w={{base:'full',md:'auto'}}>{locale==='en'?`Matching ${t(profession)} recipes`:locale==='ko'?`${t(profession)} 조건에 맞는 제조법`:`符合${t(profession)}條件`} {loading?'—':filtered.length.toLocaleString()} {locale==='zh-TW'?t('筆配方'):''}</Text><Box display={{base:'none',md:'block'}} opacity={pinned?1:0} transform={pinned?'translateY(0)':'translateY(-8px)'} pointerEvents={pinned?'auto':'none'} visibility={pinned?'visible':'hidden'} transition="opacity 300ms ease, transform 400ms ease" _motionReduce={{transition:'none'}}>{professionBadge}</Box></HStack><Flex align="center" gap="3" wrap="wrap"><Text fontSize="xs" color="fg.muted">{t('技能需求由高到低；未收錄等級排最後。')}</Text><QualityFilter selected={qualities} onChange={value=>{setQualities(value);setPage(1);setExpandedKey(null);}}/></Flex></Flex>
   {loading?<div className="recipe-list">{[0,1,2,3,4,5,6,7].map(value=><Skeleton key={value} h="170px" borderRadius="lg"/>)}</div>:error?<Box role="alert" borderWidth="1px" borderRadius="lg" p="6"><Text>{t('配方資料暫時無法載入。')}</Text><Button mt="3" size="sm" onClick={()=>setRetry(value=>value+1)}>{t('重新嘗試')}</Button></Box>:!filtered.length?<Box textAlign="center" py="16" borderWidth="1px" borderRadius="lg"><PackageSearch size={28} style={{margin:'auto'}}/><Text mt="4">{query.trim()&&searchTotal>0?locale==='zh-TW'?'這個專業沒有符合配方；請點選上方發亮的專業。':locale==='ko'?'이 전문 기술에는 일치하는 제조법이 없습니다. 위에서 강조된 전문 기술을 선택하세요.':'No matches in this profession. Select a highlighted profession above.':t('找不到符合條件的配方')}</Text>{(qualities.length>0||typeFilter!=='all')&&<Text fontSize="sm" color="fg.muted">{t('目前的品質或類別篩選沒有符合配方，請調整條件或清除篩選。')}</Text>}<Button mt="3" size="sm" variant="outline" onClick={()=>{setQuery('');setQualities([]);setTypeFilter('all');setPage(1);setExpandedKey(null);}}>{t('清除篩選')}</Button></Box>:<>
    <div className="recipe-list" style={{'--recipe-columns':columns} as CSSProperties}>{Array.from({length:Math.ceil(Math.min(pageSize,filtered.length-start)/columns)},(_,index)=>{
     const group=filtered.slice(start+index*columns,Math.min(start+(index+1)*columns,start+pageSize));
     return <RecipeGroup market={market} key={`${locale}:${group[0].key}`} recipes={group} listedIds={listedIds} onMarket={viewMarket} columns={columns} expandedKey={expandedKey} onToggle={key=>setExpandedKey(previous=>previous===key?null:key)} onInspect={item=>setInfo(asListing(item))}/>;
    })}</div>
    <Flex justify="space-between" align="center" gap="3" wrap="wrap" mt="5"><Text fontSize="xs" color="fg.muted">{start+1}–{Math.min(start+pageSize,filtered.length)} / {filtered.length.toLocaleString()}</Text><HStack gap="3" as="nav" aria-label={t('配方分頁')}><Button size="sm" variant="outline" disabled={currentPage===1} aria-label={t('上一頁')} onClick={()=>{setPage(currentPage-1);setExpandedKey(null);}}><ChevronLeft size={16}/></Button><Text fontSize="sm" aria-live="polite">{currentPage} / {pages}</Text><Button size="sm" variant="outline" disabled={currentPage===pages} aria-label={t('下一頁')} onClick={()=>{setPage(currentPage+1);setExpandedKey(null);}}><ChevronRight size={16}/></Button></HStack></Flex>
   </>}
   <Stack as="footer" gap="2" mt="7" pt="5" borderTopWidth="1px" color="fg.muted" fontSize="xs"><Text>{t('收錄範圍依現有資料；技能需求、材料或來源缺漏時不推算。')}</Text><Text>{t('「其他技能書」包含尚無專業分類的技能書。')}</Text>{data&&!data.booksComplete&&<Text>{t('配方書與製作紀錄尚未全部對應，僅整併已確認的關係。')}</Text>}{data?.checkedAt&&<Text>{t('製作資料更新')} · {new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'Asia/Taipei'}).format(new Date(data.checkedAt))}</Text>}</Stack>
  </Container><Portal><Box ref={floatingProfession} display={{base:'block',md:'none'}} position="fixed" right="4" bottom="calc(env(safe-area-inset-bottom, 0px) + 20px)" zIndex="30" opacity={active&&pinned?1:0} visibility={active&&pinned?'visible':'hidden'} transform={pinned?'translateY(0)':'translateY(18px)'} pointerEvents={active&&pinned?'auto':'none'} transition="opacity 260ms ease, transform 420ms ease, visibility 260ms" _motionReduce={{transition:'none'}}><Box p="1.5" bg="bg" borderWidth="1px" borderRadius="xl" boxShadow="lg"><Flex gap="1.5" align="center">{professionBadge}<Box color="fg.muted" pointerEvents="none"><ArrowUp size={14}/></Box></Flex></Box></Box></Portal><ItemInfoDialog marketId={market} item={info} onClose={()=>setInfo(null)} canViewMarket={item=>listedIds.has(item.itemId)} onViewMarket={viewMarket}/>
 </Box>;
}
