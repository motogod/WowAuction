'use client';
import {AlertInbox} from './in-app-alerts';
import {useI18n} from '@/components/i18n-provider';
import {createContext,useCallback,useContext,useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {Dispatch,ReactNode,SetStateAction} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useTheme} from 'next-themes';
import {Badge,Box,Button,Container,Grid,HStack,IconButton,Separator,Text,NativeSelect,Dialog,Portal,Stack,CloseButton} from '@chakra-ui/react';
import {ChartNoAxesCombined,Globe,Languages,Moon,Gavel,Sun,Menu,Filter} from 'lucide-react';
import {regions,type Region} from '@/lib/markets';
import {OPEN_AUCTION_FILTERS} from '@/lib/ui-events';
import {auctionLink} from '@/lib/auction-link';
type HeaderInfo={active:'home'|'auctions';marketId?:string;query?:string;demo?:boolean;onRegionChange?:(region:Region)=>void};
const HeaderContext=createContext<Dispatch<SetStateAction<HeaderInfo>>|null>(null);
/** Pages publish market context; the visible header lives in the shared layout. */
export function SiteHeader({active,marketId,query,demo=false,onRegionChange}:HeaderInfo){
 const setInfo=useContext(HeaderContext),action=useRef(onRegionChange);
 useEffect(()=>{action.current=onRegionChange;},[onRegionChange]);
 const chooseRegion=useCallback((region:Region)=>action.current?.(region),[]),canChangeRegion=!!onRegionChange;
 useEffect(()=>{setInfo?.({active,marketId,query,demo,onRegionChange:canChangeRegion?chooseRegion:undefined});},[active,marketId,query,demo,setInfo,canChangeRegion,chooseRegion]);
 return null;
}
export function SiteShell({children}:{children:ReactNode}){
 const {t:ui,locale:language}=useI18n();

 const [info,setInfo]=useState<HeaderInfo>({active:'home'});
 return <HeaderContext.Provider value={setInfo}><Navigation info={info}/>{ui(children)}</HeaderContext.Provider>;
}
function Navigation({info}:{info:HeaderInfo}){
 const header=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{
  const element=header.current;if(!element)return;
  const measure=()=>document.documentElement.style.setProperty('--site-header-height',`${Math.ceil(element.getBoundingClientRect().height)}px`);
  measure();const observer=new ResizeObserver(measure);observer.observe(element);
  return()=>{observer.disconnect();document.documentElement.style.removeProperty('--site-header-height');};
 },[]);
 const {t:ui,locale:language,setLocale}=useI18n();

 const [mobileMenu,setMobileMenu]=useState(false);
 useEffect(()=>{const wide=matchMedia('(min-width: 768px)'),close=()=>{if(wide.matches)setMobileMenu(false);};wide.addEventListener('change',close);return()=>wide.removeEventListener('change',close);},[]);
 const pathname=usePathname(),active=pathname.startsWith('/auctions')?'auctions':'home';
 const {resolvedTheme,setTheme}=useTheme();const [mounted,setMounted]=useState(false);useEffect(()=>setMounted(true),[]);
 const [themeFlip,setThemeFlip]=useState<{fromDark:boolean;toDark:boolean;sequence:number}|null>(null);
 useEffect(()=>{if(!themeFlip)return;const timer=setTimeout(()=>setThemeFlip(previous=>previous===themeFlip?null:previous),500);return()=>clearTimeout(timer);},[themeFlip]);
 const toggleTheme=()=>{const fromDark=resolvedTheme==='dark';setThemeFlip(previous=>({fromDark,toDark:!fromDark,sequence:(previous?.sequence??0)+1}));setTheme(fromDark?'light':'dark');};
 const home=info.marketId?`/?${new URLSearchParams({market:info.marketId})}`:'/';
 const links=[{id:'home',label:'市場總覽',href:home,icon:ChartNoAxesCombined},{id:'auctions',label:'拍賣場',href:auctionLink(info.marketId,active==='auctions'?info.query:undefined),icon:Gavel}] as const;
 return <Box ref={header} as="header" position="sticky" top="0" zIndex="40" borderBottomWidth="1px" bg="bg" color="fg" colorPalette="teal" fontFamily="Arial, 'PingFang TC', 'Microsoft JhengHei', sans-serif"><Container maxW="1920px" px={{base:4,md:6,xl:8,'2xl':12}}><Grid templateColumns={{base:'minmax(0, 1fr) auto',lg:'auto 1fr auto'}} alignItems="center" columnGap={{base:3,md:7}}>
  <HStack gap="6" minW="0" py={{base:2,lg:0}}><Link href={home} style={{minWidth:0}}><HStack gap="3" minW="0"><Text fontWeight="700" fontSize={{base:'md',md:'lg'}} truncate title={ui("魔獸世界永恆拍賣行")}>{ui("魔獸世界永恆拍賣行")}</Text></HStack></Link><Separator orientation="vertical" h="5" hideBelow="lg"/></HStack>
  <HStack hideBelow="md" as="nav" aria-label={ui("主要導覽")} position="relative" gap={{base:3,md:5}} w="fit-content" h={{base:'12',lg:'18'}} gridColumn={{base:'1 / -1',lg:'2'}} gridRow={{base:'3',sm:'2',lg:'1'}}>{ui(links.map(link=>{const selected=active===link.id,Icon=link.icon;return <Button key={link.id} asChild size="sm" variant="plain" h="10" fontSize={{base:"xs",md:"sm"}} px={{base:2,md:3}} gap="2" borderRadius="md" bg="transparent" color={selected?'teal.fg':'fg.muted'} fontWeight={selected?'600':'500'} _hover={{bg:'bg.muted',color:selected?'teal.fg':'fg'}} transition="background-color 150ms ease, color 150ms ease"><Link data-nav={link.id} href={link.href} aria-current={selected?'page':undefined}><Icon size={17} strokeWidth={selected?2.2:1.8}/>{ui(link.label)}</Link></Button>;}))}</HStack>
  <HStack hideBelow="md" gap={{base:2,md:3}} align="end" justify="end" w={{base:'full',sm:'auto'}} gridColumn={{base:'1 / -1',sm:'2',lg:'3'}} gridRow={{base:'2',sm:'1'}} pb={{base:2,sm:0}}><Box flex={{base:'1.15',sm:'initial'}} minW="0" w={{sm:'144px'}}>
   <Box position="relative"><Box position="absolute" zIndex="1" left="2.5" top="50%" transform="translateY(-50%)" color="teal.fg" pointerEvents="none"><Globe size={14}/></Box><NativeSelect.Root size="xs" disabled={!info.onRegionChange}><NativeSelect.Field id="site-market-region" pl="8" pr="6" fontSize="xs" bg={{base:'teal.50',_dark:'color-mix(in srgb, var(--chakra-colors-teal-400) 8%, transparent)'}} borderColor="teal.muted" _hover={{borderColor:'teal.500'}} aria-label={ui('市場地區')} value={info.marketId?.split('-')[0]??'tw'} onChange={event=>info.onRegionChange?.(event.target.value as Region)}>{regions.map(region=><option key={region} value={region}>{ui(({tw:'台服',us:'美服',eu:'歐服',kr:'韓服'})[region])} {region.toUpperCase()}</option>)}</NativeSelect.Field><NativeSelect.Indicator color="teal.fg"/></NativeSelect.Root></Box>
  </Box><Box flex={{base:'1',sm:'initial'}} minW="0" w={{sm:'128px'}}>
   <Box position="relative"><Box position="absolute" zIndex="1" left="2.5" top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none"><Languages size={14}/></Box><NativeSelect.Root size="xs"><NativeSelect.Field id="site-display-language" pl="8" pr="6" fontSize="xs" borderColor="border.emphasized" _hover={{borderColor:'fg.muted'}} aria-label={ui('顯示語言')} value={language} onChange={e=>setLocale(e.target.value as 'zh-TW'|'en'|'ko')}><option value="zh-TW">繁體中文</option><option value="en">English</option><option value="ko">한국어</option></NativeSelect.Field><NativeSelect.Indicator/></NativeSelect.Root></Box>
  </Box><AlertInbox/><IconButton size="sm" variant="ghost" aria-label={ui(mounted&&resolvedTheme==='dark'?'切換淺色模式':'切換深色模式')} onClick={toggleTheme}><Box key={themeFlip?.sequence??'idle'} boxSize="18px" position="relative" css={{perspective:'90px'}} aria-hidden="true">{themeFlip?<><Box as="span" className="theme-icon-flip-out" position="absolute" inset="0">{themeFlip.fromDark?<Sun size={18}/>:<Moon size={18} color="#D97706" fill="#FACC15"/>}</Box><Box as="span" className="theme-icon-flip-in" position="absolute" inset="0">{themeFlip.toDark?<Sun size={18}/>:<Moon size={18} color="#D97706" fill="#FACC15"/>}</Box></>:mounted&&resolvedTheme==='dark'?<Sun size={18}/>:<Moon size={18} color="#D97706" fill="#FACC15"/>}</Box></IconButton></HStack>

 <HStack hideFrom="md" gap="1" justify="end" gridColumn="2" gridRow="1">
  {active==='auctions'&&<IconButton size="sm" variant="ghost" aria-label={ui('篩選商品')} title={ui('篩選商品')} onClick={()=>window.dispatchEvent(new Event(OPEN_AUCTION_FILTERS))}><Filter size={18}/></IconButton>}
  <AlertInbox/>
  <Dialog.Root open={mobileMenu} onOpenChange={event=>setMobileMenu(event.open)} placement="bottom" size="sm"><Dialog.Trigger asChild><IconButton size="sm" variant="ghost" aria-label={ui('開啟選單')}><Menu size={20}/></IconButton></Dialog.Trigger><Portal><Dialog.Backdrop/><Dialog.Positioner><Dialog.Content mx="3" mb="3" maxH="85dvh" borderRadius="xl"><Dialog.Header alignItems="center" justifyContent="space-between"><Dialog.Title>{ui('選單與設定')}</Dialog.Title><Dialog.CloseTrigger asChild position="static"><CloseButton size="sm" aria-label={ui('關閉選單')}/></Dialog.CloseTrigger></Dialog.Header><Dialog.Body overflowY="auto" pb="6"><Stack gap="5">
   <Stack gap="1" as="nav" aria-label={ui('主要導覽')}>{links.map(link=>{const Icon=link.icon;return <Button key={link.id} asChild variant="ghost" justifyContent="start" color={active===link.id?'teal.fg':'fg'} bg={active===link.id?'teal.subtle':'transparent'}><Link href={link.href} aria-current={active===link.id?'page':undefined} onClick={()=>setMobileMenu(false)}><Icon size={18}/>{ui(link.label)}</Link></Button>;})}</Stack>
   <Stack gap="2"><Text fontSize="sm" fontWeight="500">{ui('市場地區')}</Text><NativeSelect.Root disabled={!info.onRegionChange}><NativeSelect.Field id="mobile-market-region" aria-label={ui('市場地區')} value={info.marketId?.split('-')[0]??'tw'} onChange={event=>info.onRegionChange?.(event.target.value as Region)}>{regions.map(region=><option key={region} value={region}>{ui(({tw:'台服',us:'美服',eu:'歐服',kr:'韓服'})[region])} {region.toUpperCase()}</option>)}</NativeSelect.Field><NativeSelect.Indicator/></NativeSelect.Root></Stack>
   <Stack gap="2"><Text fontSize="sm" fontWeight="500">{ui('顯示語言')}</Text><NativeSelect.Root><NativeSelect.Field id="mobile-display-language" aria-label={ui('顯示語言')} value={language} onChange={event=>setLocale(event.target.value as 'zh-TW'|'en'|'ko')}><option value="zh-TW">繁體中文</option><option value="en">English</option><option value="ko">한국어</option></NativeSelect.Field><NativeSelect.Indicator/></NativeSelect.Root></Stack>
   <Button variant="outline" justifyContent="start" onClick={toggleTheme}><Box as="span" display="inline-flex" key={themeFlip?.sequence??'mobile-idle'} className={themeFlip?'theme-icon-flip-in':undefined}>{mounted&&resolvedTheme==='dark'?<Sun size={18}/>:<Moon size={18} color="#D97706" fill="#FACC15"/>}</Box>{ui(mounted&&resolvedTheme==='dark'?'切換淺色模式':'切換深色模式')}</Button>
  </Stack></Dialog.Body></Dialog.Content></Dialog.Positioner></Portal></Dialog.Root>
 </HStack>
 </Grid></Container></Box>;
}
