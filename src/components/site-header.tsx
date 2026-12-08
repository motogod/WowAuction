'use client';
import {AlertInbox} from './in-app-alerts';
import {useI18n} from '@/components/i18n-provider';
import {createContext,useCallback,useContext,useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {Dispatch,MouseEvent,ReactNode,SetStateAction} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useTheme} from 'next-themes';
import {Badge,Box,Button,Container,Grid,HStack,IconButton,Separator,Text,Popover,Dialog,Portal,Stack,CloseButton} from '@chakra-ui/react';
import {ChartNoAxesCombined,Globe,Languages,Moon,Gavel,Compass,Sun,Menu,Filter,ChevronDown,Check} from 'lucide-react';
import {regions,type Region} from '@/lib/markets';
import {OPEN_AUCTION_FILTERS} from '@/lib/ui-events';
import {auctionLink} from '@/lib/auction-link';
type HeaderInfo={active:'home'|'auctions'|'growth'|'recipes';marketId?:string;query?:string;demo?:boolean;onRegionChange?:(region:Region)=>void;onAuctionNavigate?:()=>void};
const HeaderContext=createContext<Dispatch<SetStateAction<HeaderInfo>>|null>(null);
/** Pages publish market context; the visible header lives in the shared layout. */
export function SiteHeader({active,marketId,query,demo=false,onRegionChange,onAuctionNavigate}:HeaderInfo){
 const setInfo=useContext(HeaderContext),action=useRef(onRegionChange),auctionAction=useRef(onAuctionNavigate);
 useEffect(()=>{action.current=onRegionChange;auctionAction.current=onAuctionNavigate;},[onRegionChange,onAuctionNavigate]);
 const chooseAuction=useCallback(()=>auctionAction.current?.(),[]),canNavigateAuction=!!onAuctionNavigate;
 const chooseRegion=useCallback((region:Region)=>action.current?.(region),[]),canChangeRegion=!!onRegionChange;
 useEffect(()=>{setInfo?.({active,marketId,query,demo,onRegionChange:canChangeRegion?chooseRegion:undefined,onAuctionNavigate:canNavigateAuction?chooseAuction:undefined});},[active,marketId,query,demo,setInfo,canChangeRegion,chooseRegion,canNavigateAuction,chooseAuction]);
 return null;
}
export function SiteShell({children}:{children:ReactNode}){
 const {t:ui,locale:language}=useI18n();

 const [info,setInfo]=useState<HeaderInfo>({active:'home'});
 return <HeaderContext.Provider value={setInfo}><Navigation info={info}/>{ui(children)}</HeaderContext.Provider>;
}
/** Inline choices avoid tiny browser-native popups and stay inside the dialog focus trap. */
function MobileSettingSelect({id,label,value,options,disabled=false,onChange}:{id:string;label:string;value:string;options:{value:string;label:string}[];disabled?:boolean;onChange:(value:string)=>void}){
 const [open,setOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null);
 return <Stack gap="2"><Button ref={trigger} id={id} variant="outline" w="full" h="12" px="3" fontSize="md" fontWeight="normal" justifyContent="space-between" disabled={disabled} aria-label={label} aria-expanded={open} aria-controls={`${id}-choices`} onClick={()=>setOpen(previous=>!previous)}>
  {options.find(option=>option.value===value)?.label}<Box as="span" display="inline-flex" transform={open?'rotate(180deg)':'none'} transition="transform 200ms ease" _motionReduce={{transition:'none'}}><ChevronDown size={18}/></Box>
 </Button><Box id={`${id}-choices`} display="grid" gridTemplateRows={open?'1fr':'0fr'} visibility={open?'visible':'hidden'} transition="grid-template-rows 200ms ease, visibility 200ms" _motionReduce={{transition:'none'}}><Box minH="0" overflow="hidden"><Stack gap="1" p="1" borderWidth="1px" borderRadius="md" bg="bg" aria-label={label}>
  {options.map(option=><Button key={option.value} variant="plain" w="full" minH="12" h="auto" py="3" px="3" fontSize="md" justifyContent="space-between" color={value===option.value?'teal.fg':'fg'} bg={value===option.value?'teal.subtle':'transparent'} _hover={{bg:value===option.value?'teal.subtle':'bg.muted',color:value===option.value?'teal.fg':'fg'}} transition="background-color 150ms ease, color 150ms ease" aria-pressed={value===option.value} onClick={()=>{onChange(option.value);setOpen(false);trigger.current?.focus({preventScroll:true});}}>{option.label}{value===option.value&&<Check size={18}/>}</Button>)}
 </Stack></Box></Box></Stack>;
}
function HeaderSettingMenu({id,label,value,options,disabled=false,onChange,icon,accent=false}:{id:string;label:string;value:string;options:{value:string;label:string}[];disabled?:boolean;onChange:(value:string)=>void;icon:ReactNode;accent?:boolean}){
 const [open,setOpen]=useState(false);
 useEffect(()=>{const narrow=matchMedia('(max-width: 767px)'),close=()=>{if(narrow.matches)setOpen(false);};narrow.addEventListener('change',close);return()=>narrow.removeEventListener('change',close);},[]);
 return <Popover.Root open={open} onOpenChange={event=>setOpen(event.open)} positioning={{placement:'bottom-end',gutter:8,strategy:'fixed'}} lazyMount unmountOnExit>
  <Popover.Trigger asChild><Button id={id} variant="outline" h="8" w="full" px="2.5" gap="2" fontSize="xs" fontWeight="normal" justifyContent="space-between" disabled={disabled} aria-label={label} color={accent?'teal.fg':'fg'} bg={accent?'teal.subtle':undefined} borderColor={accent?'teal.muted':'border.emphasized'} _hover={{borderColor:accent?'teal.500':'fg.muted',bg:accent?'teal.subtle':'bg.muted'}}>
   <HStack gap="2" minW="0">{icon}<Text truncate>{options.find(option=>option.value===value)?.label}</Text></HStack><Box as="span" display="inline-flex" flexShrink={0} transform={open?'rotate(180deg)':'none'} transition="transform 180ms ease" _motionReduce={{transition:'none'}}><ChevronDown size={14}/></Box>
  </Button></Popover.Trigger>
  <Portal><Popover.Positioner zIndex="popover"><Popover.Content w="220px" maxW="calc(100vw - 24px)" maxH="70dvh" overflowY="auto" p="2" borderRadius="lg" shadow="lg" bg="bg" color="fg" colorPalette="teal" zIndex="popover">
   <Popover.Title px="3" py="2" fontSize="xs" color="fg.muted">{label}</Popover.Title>
   <Stack gap="1" aria-label={label}>
    {options.map(option=><Button key={option.value} variant="plain" w="full" minH="12" h="auto" px="3" py="2" fontSize="md" fontWeight="normal" justifyContent="space-between" borderRadius="md" aria-pressed={value===option.value} color={value===option.value?'teal.fg':'fg'} bg={value===option.value?'teal.subtle':'transparent'} _hover={{bg:value===option.value?'teal.subtle':'bg.muted',color:value===option.value?'teal.fg':'fg'}} transition="background-color 150ms ease, color 150ms ease" onClick={()=>{onChange(option.value);setOpen(false);}}>
     {option.label}{value===option.value&&<Check size={18}/>}</Button>)}
   </Stack>
  </Popover.Content></Popover.Positioner></Portal>
 </Popover.Root>;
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
 const pathname=usePathname(),active=pathname.startsWith('/auctions')?'auctions':pathname.startsWith('/growth')?'growth':pathname.startsWith('/recipes')?'recipes':'home';
 const {resolvedTheme,setTheme}=useTheme();const [mounted,setMounted]=useState(false);useEffect(()=>setMounted(true),[]);
 const [themeFlip,setThemeFlip]=useState<{fromDark:boolean;toDark:boolean;sequence:number}|null>(null);
 useEffect(()=>{if(!themeFlip)return;const timer=setTimeout(()=>setThemeFlip(previous=>previous===themeFlip?null:previous),500);return()=>clearTimeout(timer);},[themeFlip]);
 const toggleTheme=()=>{const fromDark=resolvedTheme==='dark';setThemeFlip(previous=>({fromDark,toDark:!fromDark,sequence:(previous?.sequence??0)+1}));setTheme(fromDark?'light':'dark');};
 const handleNavigation=(event:MouseEvent<HTMLAnchorElement>,id:string)=>{
  if(id!=='auctions'||pathname!=='/auctions'||!info.onAuctionNavigate||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();info.onAuctionNavigate();
 };
 const home=info.marketId?`/?${new URLSearchParams({market:info.marketId})}`:'/';
 const links=[{id:'home',label:'市場總覽',href:home,icon:ChartNoAxesCombined},{id:'auctions',label:'拍賣場',href:auctionLink(info.marketId,active==='auctions'?info.query:undefined),icon:Gavel},{id:'growth',label:'聲望獎勵',href:info.marketId?`/growth?${new URLSearchParams({market:info.marketId})}`:'/growth',icon:Compass}] as const;
 return <Box ref={header} as="header" position="sticky" top="0" zIndex="40" borderBottomWidth="1px" bg="bg" color="fg" colorPalette="teal" fontFamily="Arial, 'PingFang TC', 'Microsoft JhengHei', sans-serif"><Container maxW="1920px" px={{base:4,md:6,xl:8,'2xl':12}}><Grid templateColumns={{base:'minmax(0, 1fr) auto',xl:'auto 1fr auto'}} alignItems="center" columnGap={{base:3,md:7}}>
  <HStack gap="6" minW="0" py={{base:2,xl:0}}><Link className="site-brand-link" aria-label={ui("魔獸世界永恆拍賣行")} href={home} style={{minWidth:0}}><HStack gap="3" minW="0"><Text className="site-brand-text" data-text={ui("魔獸世界永恆拍賣行")} fontWeight="700" fontSize={{base:'md',md:'lg'}} truncate title={ui("魔獸世界永恆拍賣行")}>{ui("魔獸世界永恆拍賣行")}</Text></HStack></Link><Separator orientation="vertical" h="5" hideBelow="xl"/></HStack>
  <HStack hideBelow="md" as="nav" aria-label={ui("主要導覽")} position="relative" gap={{base:3,md:5}} w="fit-content" h={{base:'12',xl:'18'}} gridColumn={{base:'1 / -1',xl:'2'}} gridRow={{base:'3',sm:'2',xl:'1'}}>{ui(links.map(link=>{const selected=active===link.id,Icon=link.icon;return <Button key={link.id} asChild size="sm" variant="plain" h="10" fontSize={{base:"xs",md:"sm"}} px={{base:2,md:3}} gap="2" borderRadius="md" bg="transparent" color={selected?'teal.fg':'fg.muted'} fontWeight={selected?'600':'500'} _hover={{bg:'bg.muted',color:selected?'teal.fg':'fg'}} transition="background-color 150ms ease, color 150ms ease"><Link data-nav={link.id} href={link.href} onClick={event=>handleNavigation(event,link.id)} aria-current={selected?'page':undefined}><Icon size={17} strokeWidth={selected?2.2:1.8}/>{ui(link.label)}</Link></Button>;}))}</HStack>
  <HStack hideBelow="md" gap={{base:2,md:3}} align="end" justify="end" w={{base:'full',sm:'auto'}} gridColumn={{base:'1 / -1',sm:'2',xl:'3'}} gridRow={{base:'2',sm:'1'}} pb={{base:2,sm:0}}><Box flex={{base:'1.15',sm:'initial'}} minW="0" w={{sm:'144px'}}>
   <HeaderSettingMenu id="site-market-region" label={ui('地區')} value={info.marketId?.split('-')[0]??'tw'} disabled={!info.onRegionChange} icon={<Globe size={14}/>} accent options={regions.map(region=>({value:region,label:`${ui(({tw:'台服',us:'美服',eu:'歐服',kr:'韓服'})[region])} ${region.toUpperCase()}`}))} onChange={value=>info.onRegionChange?.(value as Region)}/>
  </Box><Box flex={{base:'1',sm:'initial'}} minW="0" w={{sm:'128px'}}>
   <HeaderSettingMenu id="site-display-language" label={ui('顯示語言')} value={language} icon={<Languages size={14}/>} options={[{value:'zh-TW',label:'繁體中文'},{value:'en',label:'English'},{value:'ko',label:'한국어'}]} onChange={value=>setLocale(value as 'zh-TW'|'en'|'ko')}/>
  </Box><AlertInbox/><IconButton size="sm" variant="ghost" aria-label={ui(mounted&&resolvedTheme==='dark'?'切換淺色模式':'切換深色模式')} onClick={toggleTheme}><Box key={themeFlip?.sequence??'idle'} boxSize="18px" position="relative" css={{perspective:'90px'}} aria-hidden="true">{themeFlip?<><Box as="span" className="theme-icon-flip-out" position="absolute" inset="0">{themeFlip.fromDark?<Sun size={18}/>:<Moon size={18} color="#D97706" fill="#FACC15"/>}</Box><Box as="span" className="theme-icon-flip-in" position="absolute" inset="0">{themeFlip.toDark?<Sun size={18}/>:<Moon size={18} color="#D97706" fill="#FACC15"/>}</Box></>:mounted&&resolvedTheme==='dark'?<Sun size={18}/>:<Moon size={18} color="#D97706" fill="#FACC15"/>}</Box></IconButton></HStack>

 <HStack hideFrom="md" gap="1" justify="end" gridColumn="2" gridRow="1">
  {active==='auctions'&&<IconButton size="sm" variant="ghost" color={{base:"blue.600",_dark:"blue.300"}} _hover={{bg:"blue.subtle"}} aria-label={ui('篩選商品')} title={ui('篩選商品')} onClick={()=>window.dispatchEvent(new Event(OPEN_AUCTION_FILTERS))}><Filter size={18}/></IconButton>}
  <AlertInbox/>
  <Dialog.Root open={mobileMenu} onOpenChange={event=>setMobileMenu(event.open)} placement="bottom" size="sm"><Dialog.Trigger asChild><IconButton size="sm" variant="ghost" aria-label={ui('開啟選單')}><Menu size={20}/></IconButton></Dialog.Trigger><Portal><Dialog.Backdrop/><Dialog.Positioner><Dialog.Content mx="3" mb="3" maxH="85dvh" borderRadius="xl"><Dialog.Header alignItems="center" justifyContent="space-between"><Dialog.Title>{ui('選單與設定')}</Dialog.Title><Dialog.CloseTrigger asChild position="static"><CloseButton size="sm" aria-label={ui('關閉選單')}/></Dialog.CloseTrigger></Dialog.Header><Dialog.Body overflowY="auto" pb="6"><Stack gap="5">
   <Stack gap="1" as="nav" aria-label={ui('主要導覽')}>{links.map(link=>{const Icon=link.icon;return <Button key={link.id} asChild variant="ghost" justifyContent="start" color={active===link.id?'teal.fg':'fg'} bg={active===link.id?'teal.subtle':'transparent'}><Link href={link.href} aria-current={active===link.id?'page':undefined} onClick={event=>{handleNavigation(event,link.id);setMobileMenu(false);}}><Icon size={18}/>{ui(link.label)}</Link></Button>;})}</Stack>
   <Stack gap="2"><HStack gap="1.5" align="center"><Globe size={14} aria-hidden="true"/><Text fontSize="sm" fontWeight="500">{ui('地區')}</Text></HStack><MobileSettingSelect id="mobile-market-region" label={ui('地區')} value={info.marketId?.split('-')[0]??'tw'} disabled={!info.onRegionChange} options={regions.map(region=>({value:region,label:`${ui(({tw:'台服',us:'美服',eu:'歐服',kr:'韓服'})[region])} ${region.toUpperCase()}`}))} onChange={value=>info.onRegionChange?.(value as Region)}/></Stack>
   <Stack gap="2"><HStack gap="1.5" align="center"><Languages size={14} aria-hidden="true"/><Text fontSize="sm" fontWeight="500">{ui('顯示語言')}</Text></HStack><MobileSettingSelect id="mobile-display-language" label={ui('顯示語言')} value={language} options={[{value:'zh-TW',label:'繁體中文'},{value:'en',label:'English'},{value:'ko',label:'한국어'}]} onChange={value=>setLocale(value as 'zh-TW'|'en'|'ko')}/></Stack>
   <Button variant="outline" justifyContent="start" onClick={toggleTheme}><Box as="span" display="inline-flex" key={themeFlip?.sequence??'mobile-idle'} className={themeFlip?'theme-icon-flip-in':undefined}>{mounted&&resolvedTheme==='dark'?<Sun size={18}/>:<Moon size={18} color="#D97706" fill="#FACC15"/>}</Box>{ui(mounted&&resolvedTheme==='dark'?'切換淺色模式':'切換深色模式')}</Button>
  </Stack></Dialog.Body></Dialog.Content></Dialog.Positioner></Portal></Dialog.Root>
 </HStack>
 </Grid></Container></Box>;
}
