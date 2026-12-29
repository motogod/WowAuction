'use client';
import {useEffect,useLayoutEffect,useRef,useState,type RefObject} from 'react';
import {Box,Button,HStack,Portal} from '@chakra-ui/react';
import {ArrowUp} from 'lucide-react';
import {useI18n} from './i18n-provider';
import {imageDungeonAccent} from '@/lib/dungeon-accent';
import type {Dungeon} from '@/lib/dungeons';
export function DungeonContextBadge({dungeon,controls,onPinnedChange}:{dungeon:Dungeon;controls:RefObject<HTMLDivElement|null>;onPinnedChange?:(pinned:boolean)=>void}){
 const {t}=useI18n(),desktop=useRef<HTMLDivElement>(null),floating=useRef<HTMLDivElement>(null);
 const [pinned,setPinned]=useState(false),[accent,setAccent]=useState('#718b91');
 useEffect(()=>{onPinnedChange?.(pinned);},[pinned,onPinnedChange]);
 useEffect(()=>{
  let frame=0;
  const measure=()=>{frame=0;const bar=controls.current;if(!bar)return;const edge=document.querySelector('header')?.getBoundingClientRect().bottom??0;setPinned(Math.abs(bar.getBoundingClientRect().top-edge)<=2);};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
  const observer=new ResizeObserver(schedule);for(const element of [controls.current,document.querySelector('header')])if(element)observer.observe(element);
  schedule();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
 },[controls,dungeon.id]);
 useLayoutEffect(()=>{
  if(!pinned||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const targets=[...(desktop.current?.querySelectorAll<HTMLElement>('[data-docked-dungeon]')??[]),...(floating.current?.querySelectorAll<HTMLElement>('[data-docked-dungeon]')??[])];
  const animations=targets.flatMap((target,index)=>{
   const list=[target.animate([{opacity:0,transform:'translateY(-20px) scaleY(.94)'},{opacity:1,transform:'translateY(3px) scaleY(1.02)',offset:.68},{opacity:1,transform:'translateY(-1px)',offset:.86},{opacity:1,transform:'translateY(0)'}],{duration:440,delay:index*55,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})];
   const img=target.querySelector('img');if(img)list.push(img.animate([{opacity:.1,transform:'translate(10px,-6px) scale(1.08)'},{opacity:.65,transform:'translate(0,0) scale(1)'}],{duration:360,delay:110,easing:'ease-out',fill:'backwards'}));
   return list;
  });return()=>animations.forEach(animation=>animation.cancel());
 },[pinned,dungeon.id]);
 const back=()=>document.querySelector('.dungeon-detail-cover')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
 const badge=<Button data-docked-dungeon="" size="xs" h="7" maxW={{base:'220px',md:'200px'}} px="3" position="relative" overflow="hidden" borderWidth="1px" style={{background:`color-mix(in srgb, ${accent} 42%, #10151b)`,borderColor:accent}} color="white" _hover={{filter:'brightness(1.15)'}} onClick={back} title={dungeon.name} aria-label={`${t('回到副本介紹')} · ${dungeon.name}`}>
  {dungeon.background&&<img src={dungeon.background} alt="" onLoad={event=>setAccent(imageDungeonAccent(event.currentTarget))} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:.65}}/>}<Box position="absolute" inset="0" bg="linear-gradient(90deg, rgba(0,0,0,.65), rgba(0,0,0,.12))"/><Box as="span" position="relative" truncate textShadow="0 1px 3px #000">{dungeon.name}</Box>
 </Button>;
 return <><Box ref={desktop} display={{base:'none',md:'block'}} opacity={pinned?1:0} visibility={pinned?'visible':'hidden'} pointerEvents={pinned?'auto':'none'} aria-hidden={!pinned} inert={!pinned} transition="opacity 260ms ease" _motionReduce={{transition:'none'}}>{badge}</Box><Portal><Box ref={floating} display={{base:'block',md:'none'}} position="fixed" right="4" bottom="calc(env(safe-area-inset-bottom, 0px) + 20px)" zIndex="30" opacity={pinned?1:0} visibility={pinned?'visible':'hidden'} pointerEvents={pinned?'auto':'none'} aria-hidden={!pinned} inert={!pinned} transform={pinned?'translateY(0)':'translateY(18px)'} transition="opacity 260ms ease, transform 420ms ease, visibility 260ms" _motionReduce={{transition:'none'}}><HStack p="1.5" gap="1.5" bg="bg" borderWidth="1px" borderRadius="xl" boxShadow="lg">{badge}<ArrowUp size={14}/></HStack></Box></Portal></>;
}
