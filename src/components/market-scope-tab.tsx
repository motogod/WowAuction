'use client';
import {useI18n} from '@/components/i18n-provider';
import {startTransition,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Badge,Box,Button,HStack} from '@chakra-ui/react';
type Scope='active'|'all'|'watch';
function MarketScopeTab({label,count,active,onClick,id}:{label:string;count:number;active:boolean;onClick:()=>void;id:Scope}){
 const {t:ui,locale:language}=useI18n();

 const content=useRef<HTMLSpanElement>(null);
 const [width,setWidth]=useState<number>();
 useLayoutEffect(()=>{
 const element=content.current;if(!element)return;
 const measure=()=>setWidth(Math.ceil(element.getBoundingClientRect().width)+16);
 measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
 },[label,count]);
 return <Button data-scope={id} size="sm" h="10" colorPalette="teal" variant="plain" position="relative" bg="transparent" color={active?'teal.fg':'fg.muted'} fontWeight={active?'600':'400'} aria-pressed={active} onClick={onClick} px="2" borderRadius="0" minW="0" flexShrink={0} w={width?`${width}px`:undefined} overflow="hidden" _hover={{color:'teal.fg'}} transition="width 280ms cubic-bezier(.2,.8,.2,1), color 150ms ease" _motionReduce={{transition:'none'}}><span ref={content} style={{display:'inline-flex',alignItems:'center',gap:8,width:'max-content',flexShrink:0,whiteSpace:'nowrap'}}>{ui(label)}<Badge data-scope-count="" colorPalette={active?'teal':'gray'}>{ui(count.toLocaleString())}</Badge></span></Button>;
}
export function MarketScopeTabs({items,selected,onChange,flush=false}:{flush?:boolean;items:{id:Scope;label:string;count:number}[];selected:Scope;onChange:(scope:Scope)=>void}){
 const {t:ui,locale:language}=useI18n();

 const group=useRef<HTMLDivElement>(null),[active,setActive]=useState(selected),[line,setLine]=useState({left:0,width:0});
 useEffect(()=>setActive(selected),[selected]);
 useLayoutEffect(()=>{
 const root=group.current;if(!root)return;
 const measure=()=>{const button=root.querySelector<HTMLElement>(`[data-scope="${active}"]`);if(button)setLine({left:button.offsetLeft+8,width:Math.max(0,button.offsetWidth-16)});};
 measure();const observer=new ResizeObserver(measure);for(const button of root.querySelectorAll('[data-scope]'))observer.observe(button);return()=>observer.disconnect();
 },[active]);
 return <HStack ref={group} position="relative" w="fit-content" maxW="full" overflowX="auto" css={{scrollbarWidth:'none','&::-webkit-scrollbar':{display:'none'}}} mb={flush?"0":"4"} gap="2" aria-label={ui("商品顯示範圍")}>{ui(items.map(item=><MarketScopeTab key={item.id} {...item} active={active===item.id} onClick={()=>{setActive(item.id);startTransition(()=>onChange(item.id));}}/>))}<Box aria-hidden="true" position="absolute" pointerEvents="none" bottom="0" left="0" h="2px" borderRadius="full" bg="teal.solid" w={`${line.width}px`} transform={`translateX(${line.left}px)`} transition="transform 220ms cubic-bezier(.2,.8,.2,1), width 220ms cubic-bezier(.2,.8,.2,1)" _motionReduce={{transition:'none'}}/></HStack>;
}
