'use client';
import {useI18n} from '@/components/i18n-provider';
import {useEffect,useRef,useState} from 'react';
import {Box,IconButton} from '@chakra-ui/react';
import {Star} from 'lucide-react';
import {watchParticles} from './watch-particles';
export function WatchToggle({name,watched,disabled,onToggle,pulse=0}:{pulse?:number;name:string;watched:boolean;disabled:boolean;onToggle:()=>void}){
 const {t:ui,locale:language}=useI18n();

 const [burst,setBurst]=useState(0),cleanups=useRef<(()=>void)[]>([]);
 useEffect(()=>{if(pulse&&watched)setBurst(pulse);},[pulse,watched]);
 useEffect(()=>()=>{cleanups.current.forEach(cleanup=>cleanup());},[]);
 return <IconButton data-watch-toggle="" size="xs" variant="ghost" flexShrink={0} overflow="visible" borderRadius="full" color={watched?'var(--watch-alert-color)':'fg.muted'} bg="transparent" _hover={{color:'var(--watch-alert-color)',bg:'yellow.subtle'}} aria-label={ui(`${watched?'取消追蹤':'追蹤'}${name}`)} title={ui(watched?'取消追蹤':'加入我的追蹤')} aria-pressed={watched} disabled={disabled} onClick={event=>{if(!watched){setBurst(n=>n+1);cleanups.current.forEach(cleanup=>cleanup());cleanups.current=[watchParticles(event.currentTarget)];}else setBurst(0);onToggle();}}><Box position="relative" display="inline-flex"><Star key={`${watched}-${burst}`} size={17} fill={watched?'currentColor':'none'} className={watched&&burst?'watch-star-pop':undefined}/>{ui(watched&&burst>0&&<Box key={burst} position="absolute" inset="0" pointerEvents="none" aria-hidden="true" className="watch-sparkles">{ui([0,1,2,3].map(i=><Box key={i} as="span" className={`watch-spark watch-spark-${i}`}>✦</Box>))}</Box>)}</Box></IconButton>;
}
