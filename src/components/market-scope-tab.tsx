'use client';
import {useI18n} from '@/components/i18n-provider';
import {startTransition,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {FilterIndicator} from './filter-indicator';
import {Badge,Box,Button,HStack} from '@chakra-ui/react';
type Scope='active'|'all'|'watch';
function MarketScopeTab({label,count,active,onClick,id}:{label:string;count:number;active:boolean;onClick:()=>void;id:Scope}){
 const {t:ui}=useI18n();
 return <Button data-scope={id} size="sm" h="10" colorPalette="teal" variant="plain" position="relative" bg="transparent" color={active?'teal.fg':'fg.muted'} fontWeight={active?'600':'400'} aria-pressed={active} onClick={onClick} px="2" borderRadius="0" minW="0" flexShrink={0} overflow="hidden" _hover={{color:'teal.fg'}} transition="color 150ms ease" _motionReduce={{transition:'none'}}>
  <span style={{display:'inline-flex',alignItems:'center',gap:8,width:'max-content',flexShrink:0,whiteSpace:'nowrap'}}>{ui(label)}<Badge data-scope-count="" colorPalette={active?'teal':'gray'}>{ui(count.toLocaleString())}</Badge></span>
  <Box aria-hidden="true" position="absolute" pointerEvents="none" bottom="0" left="2" right="2" h="2px" borderRadius="full" bg="teal.solid" opacity={active?1:0} transform={active?'scaleX(1)':'scaleX(.6)'} transition="opacity 150ms ease, transform 180ms ease" _motionReduce={{transition:'none'}}/>
 </Button>;
}
export function MarketScopeTabs({items,selected,onChange,flush=false}:{flush?:boolean;items:{id:Scope;label:string;count:number}[];selected:Scope;onChange:(scope:Scope)=>void}){
 const {t:ui,locale}=useI18n();
 const group=useRef<HTMLDivElement>(null),positions=useRef(new Map<string,number>()),[active,setActive]=useState(selected);
 useEffect(()=>setActive(selected),[selected]);
 const layoutKey=items.map(item=>`${item.id}:${item.label}:${item.count}`).join('|');
 useLayoutEffect(()=>{
  const root=group.current;if(!root)return;
  const next=new Map<string,number>(),animations:Animation[]=[];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const button of root.querySelectorAll<HTMLElement>('[data-scope]')){
   const id=button.dataset.scope!,left=button.offsetLeft,previous=positions.current.get(id);next.set(id,left);
   if(!reduced&&previous!==undefined&&Math.abs(previous-left)>1)animations.push(button.animate([{transform:`translateX(${previous-left}px)`},{transform:'translateX(0)'}],{duration:200,easing:'cubic-bezier(.2,.8,.2,1)'}));
  }
  positions.current=next;
  return()=>animations.forEach(animation=>animation.cancel());
 },[layoutKey,active,locale]);
 return <HStack className="sky-scope-tabs" ref={group} position="relative" w="fit-content" maxW="full" overflowX="auto" css={{scrollbarWidth:'none',overflowAnchor:'none','&::-webkit-scrollbar':{display:'none'}}} mb={flush?'0':'4'} gap="2" aria-label={ui('商品顯示範圍')}>{<FilterIndicator group={group} active={active} kind="scope" layoutKey={`${layoutKey}:${locale}`}/>}{items.map(item=><MarketScopeTab key={item.id} {...item} active={active===item.id} onClick={()=>{setActive(item.id);startTransition(()=>onChange(item.id));}}/>)}</HStack>;
}
