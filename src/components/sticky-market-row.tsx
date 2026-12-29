'use client';
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode,type RefObject} from 'react';
import {Box,Button,Grid,HStack,Portal} from '@chakra-ui/react';
import {ArrowUp} from 'lucide-react';
import type {Market} from '@/lib/model';
import {realmAppearance} from '@/lib/realm-appearance';
import {serverTypeNames,factionNames} from '@/lib/markets';
import {useI18n} from './i18n-provider';
/** Keep the selected market visible after the original selectors scroll out of view. */
export function StickyMarketRow({market,selector,sticky,children,floatingOnly=false,desktopOnly=false}:{desktopOnly?:boolean;market?:Market;selector:RefObject<HTMLDivElement|null>;sticky?:RefObject<HTMLDivElement|null>;children?:ReactNode;floatingOnly?:boolean}){
 const {t}=useI18n();
 const [visible,setVisible]=useState(false),[width,setWidth]=useState(140);
 const content=useRef<HTMLDivElement>(null),floating=useRef<HTMLDivElement>(null),previousVisible=useRef(false);
 useEffect(()=>{
  let frame=0;
  const measure=()=>{
   frame=0;const original=selector.current,bar=sticky?.current;if(!original||(!floatingOnly&&!bar))return;
   const style=bar?getComputedStyle(bar):undefined;
   const gap=parseFloat(style?.getPropertyValue('--auction-sticky-gap')??'')||0;
   const inset=parseFloat(style?.getPropertyValue('--auction-controls-inset')??'')||0;
   const top=(document.querySelector('header')?.getBoundingClientRect().bottom??0)+gap+inset;
   const pinned=floatingOnly||!!bar&&Math.abs(bar.getBoundingClientRect().top-top)<=2;
   setVisible(pinned&&original.getBoundingClientRect().bottom<=top);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
  const observer=new ResizeObserver(schedule);
  for(const element of [selector.current,sticky?.current,document.querySelector('header')])if(element)observer.observe(element);
  schedule();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
 },[selector,sticky,floatingOnly]);
 useLayoutEffect(()=>{
  const element=content.current;if(!element)return;
  const measure=()=>setWidth(Math.ceil(element.getBoundingClientRect().width));
  measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
 },[market?.id]);
 useLayoutEffect(()=>{
  if(previousVisible.current===visible)return;
  previousVisible.current=visible;
  if(!market||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const destinations=[...(content.current?.querySelectorAll<HTMLElement>('[data-docked-market]')??[]),...(floating.current?.querySelectorAll<HTMLElement>('[data-docked-market]')??[])];
  const animations:Animation[]=[];
  destinations.forEach((destination,index)=>{
   if(visible){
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
   }else{
    animations.push(destination.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-10px)'}],{duration:160,easing:'ease-out'}));
   }
  });
  return()=>animations.forEach(animation=>animation.cancel());
 },[visible,market?.id,selector]);
 const returnToSelectors=()=>selector.current?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
 return <><Grid display={floatingOnly?'none':undefined} templateColumns={{base:'minmax(0, 1fr)',md:'minmax(0, 1fr) auto'}} alignItems="center" columnGap="3" mb={desktopOnly?"0":"4"}>
  <Box minW="0">{children}</Box>
  <Box display={{base:'none',md:'block'}} position="relative" justifySelf="end" w={visible?`${width}px`:'0px'} h={visible?'36px':'0px'} mt={{base:visible?'2':'0',sm:'0'}} opacity={visible?1:0} transform={visible?'translateY(0)':'translateY(-8px)'} overflow="hidden" pointerEvents={visible?'auto':'none'} aria-hidden={!visible} inert={!visible} transition="width 320ms cubic-bezier(.2,.8,.2,1), height 240ms ease, opacity 240ms ease, transform 320ms ease, margin-top 240ms ease" _motionReduce={{transition:'none'}}>
   <HStack ref={content} position="absolute" right="0" top="1" w="max-content" gap="2" aria-label={t('目前市場')}>
    {market&&<><Button data-docked-market="server" type="button" size="xs" h="7" minW="14" px="2.5" position="relative" overflow="hidden" bg={realmAppearance(market.serverType).background} color="white" _hover={{filter:'brightness(1.15)'}} onClick={returnToSelectors} title={t('變更伺服器類型')}>{realmAppearance(market.serverType).icon&&<img src={realmAppearance(market.serverType).icon} alt="" width={24} height={30} style={{position:'absolute',right:-8,top:-1,opacity:0.65,objectFit:'cover',borderRadius:'50%'}}/>}<Box as="span" position="relative">{t(serverTypeNames[market.serverType??'unknown'])}</Box></Button>
    <Button data-docked-market="faction" type="button" size="xs" h="7" minW="14" px="2.5" position="relative" overflow="hidden" bg={market.faction==='alliance'?'#1d4e89':market.faction==='horde'?'#9c2626':'#946200'} color="white" _hover={{filter:'brightness(1.15)'}} onClick={returnToSelectors} title={t('變更陣營')}>{market.faction!=='neutral'&&<img src={`/factions/${market.faction}.png`} alt="" width={24} height={30} style={{position:'absolute',right:-8,top:-1,opacity:0.65,objectFit:'contain'}}/>}<Box as="span" position="relative">{t(market.faction==='neutral'?'中立':factionNames[market.faction])}</Box></Button></>}
   </HStack>
  </Box>
 </Grid>
 {!desktopOnly&&<Portal><Box ref={floating} display={{base:'block',md:'none'}} position="fixed" right="4" bottom="calc(env(safe-area-inset-bottom, 0px) + 20px)" zIndex="30" opacity={visible&&market?1:0} transform={visible?'translateY(0) scale(1)':'translateY(18px) scale(.96)'} pointerEvents={visible&&market?'auto':'none'} aria-hidden={!visible||!market} inert={!visible||!market} transition="opacity 260ms ease, transform 420ms cubic-bezier(.2,.8,.2,1)" _motionReduce={{transition:'none'}}>
  {market&&<Button type="button" h="auto" minH="11" p="1.5" gap="1.5" borderWidth="1px" bg="bg" color="fg" borderRadius="xl" boxShadow="lg" aria-label={`${t('回到頂部')} · ${t(serverTypeNames[market.serverType??'unknown'])} · ${t(market.faction==='neutral'?'中立':factionNames[market.faction])}`} onClick={()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}>
   <Box as="span" data-docked-market="server" display="inline-flex" alignItems="center" justifyContent="center" position="relative" overflow="hidden" minW="12" h="8" px="2" borderRadius="md" bg={realmAppearance(market.serverType).background} color="white" fontSize="xs">
    {realmAppearance(market.serverType).icon&&<img src={realmAppearance(market.serverType).icon} alt="" width={24} height={30} style={{position:'absolute',right:-8,top:1,opacity:.65,objectFit:'cover',borderRadius:'50%'}}/>}<Box as="span" position="relative">{t(serverTypeNames[market.serverType??'unknown'])}</Box>
   </Box>
   <Box as="span" data-docked-market="faction" display="inline-flex" alignItems="center" justifyContent="center" position="relative" overflow="hidden" minW="12" h="8" px="2" borderRadius="md" bg={market.faction==='alliance'?'#1d4e89':market.faction==='horde'?'#9c2626':'#946200'} color="white" fontSize="xs">
    {market.faction!=='neutral'&&<img src={`/factions/${market.faction}.png`} alt="" width={24} height={30} style={{position:'absolute',right:-8,top:1,opacity:.65,objectFit:'contain'}}/>}<Box as="span" position="relative">{t(market.faction==='neutral'?'中立':factionNames[market.faction])}</Box>
   </Box><ArrowUp size={14}/>
  </Button>}
 </Box></Portal>}</>;
}
