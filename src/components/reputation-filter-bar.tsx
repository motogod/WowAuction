'use client';
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {Box,Button,Collapsible,Flex,HStack,Portal} from '@chakra-ui/react';
import {ArrowUp} from 'lucide-react';
import {useI18n} from './i18n-provider';
export function ReputationFilterBar({faction,children,categorySelector,equipmentSelector,equipmentOpen}:{faction:{id:number;name:string;side:string};children:ReactNode;categorySelector:ReactNode;equipmentSelector:ReactNode;equipmentOpen:boolean}){
 const {t}=useI18n();
 const controls=useRef<HTMLDivElement>(null),floating=useRef<HTMLDivElement>(null);
 const [pinned,setPinned]=useState(false);
 useEffect(()=>{
  let frame=0;
  const measure=()=>{frame=0;const bar=controls.current;if(!bar)return;const top=document.querySelector('header')?.getBoundingClientRect().bottom??0;setPinned(Math.abs(bar.getBoundingClientRect().top-top)<=2);};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
  const observer=new ResizeObserver(schedule);
  for(const element of [controls.current,document.querySelector('header')])if(element)observer.observe(element);
  schedule();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
 },[]);
 useLayoutEffect(()=>{
  if(!pinned||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const targets=[...(controls.current?.querySelectorAll<HTMLElement>('[data-docked-reputation]')??[]),...(floating.current?.querySelectorAll<HTMLElement>('[data-docked-reputation]')??[])];
  const animations=targets.flatMap((target,index)=>{
   const result=[target.animate([{opacity:0,transform:'translateY(-20px) scaleY(.94)'},{opacity:1,transform:'translateY(3px) scaleY(1.02)',offset:.68},{opacity:1,transform:'translateY(-1px)',offset:.86},{opacity:1,transform:'translateY(0)'}],{duration:440,delay:index*55,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})];
   const image=target.querySelector('img');if(image)result.push(image.animate([{opacity:.1,transform:'translate(10px,-6px)'},{opacity:.8,transform:'translate(-2px,1px)',offset:.75},{opacity:.65,transform:'translate(0,0)'}],{duration:360,delay:110+index*55,easing:'ease-out',fill:'backwards'}));
   return result;
  });
  return()=>animations.forEach(animation=>animation.cancel());
 },[pinned,faction.id]);
 const back=()=>document.querySelector('.rep-picker')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
 const badge=<Button data-docked-reputation="" size="xs" h="7" maxW={{base:'220px',md:'200px'}} pl="2.5" pr={faction.side==='neutral'?'2.5':'6'} position="relative" overflow="hidden" bg={faction.side==='alliance'?'#1d4e89':faction.side==='horde'?'#9c2626':'#946200'} color="white" _hover={{filter:'brightness(1.15)'}} onClick={back} title={faction.name} aria-label={`${t('搜尋聲望勢力')} · ${faction.name}`}>{faction.side!=='neutral'&&<img src={`/factions/${faction.side}.png`} alt="" width={28} height={34} style={{position:'absolute',right:-8,top:-3,opacity:.65,objectFit:'contain'}}/>}<Box as="span" position="relative" truncate>{faction.name}</Box></Button>;
 return <>
  <Box ref={controls} position="sticky" top="var(--site-header-height, 56px)" zIndex="20" bg="bg" mb="3">
   <Flex align="center" gap="2" justify="space-between" wrap="wrap" py="3" borderBottomWidth="1px">
    <Flex flex={{base:'1 1 100%',md:'1'}} minW="0" align="center" wrap="wrap" gap="2">{children}<Box display={{base:'none',md:'block'}} opacity={pinned?1:0} visibility={pinned?'visible':'hidden'} pointerEvents={pinned?'auto':'none'} aria-hidden={!pinned} inert={!pinned} transition="opacity 260ms ease" _motionReduce={{transition:'none'}}>{badge}</Box></Flex><Box ml="auto" flexShrink={0}>{categorySelector}</Box>
   </Flex>
   <Collapsible.Root open={equipmentOpen} lazyMount unmountOnExit><Collapsible.Content overflow="hidden" _open={{animationDuration:'550ms',animationTimingFunction:'ease-in-out'}} _closed={{animationDuration:'450ms',animationTimingFunction:'ease-in-out'}} _motionReduce={{animationDuration:'0ms'}}><Flex justify="flex-end" py="3" className="rep-equipment-selector-enter">{equipmentSelector}</Flex></Collapsible.Content></Collapsible.Root>
  </Box>
  <Portal><Box ref={floating} display={{base:'block',md:'none'}} position="fixed" right="4" bottom="calc(env(safe-area-inset-bottom, 0px) + 20px)" zIndex="30" opacity={pinned?1:0} visibility={pinned?'visible':'hidden'} pointerEvents={pinned?'auto':'none'} aria-hidden={!pinned} inert={!pinned} transform={pinned?'translateY(0)':'translateY(18px)'} transition="opacity 260ms ease, transform 420ms ease, visibility 260ms" _motionReduce={{transition:'none'}}><HStack p="1.5" gap="1.5" bg="bg" borderWidth="1px" borderRadius="xl" boxShadow="lg">{badge}<ArrowUp size={14}/></HStack></Box></Portal>
 </>;
}
