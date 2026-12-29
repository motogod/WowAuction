'use client';
import {useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {Box} from '@chakra-ui/react';

/** Preserve the outgoing value while the replacement slides into the same slot. */
export function AnimatedMarketValue({valueKey,children,align='start'}:{valueKey:string;children:ReactNode;align?:'start'|'end'}){
 const [frame,setFrame]=useState<{key:string;value:ReactNode;previous?:ReactNode}>({key:valueKey,value:children});
 const incoming=useRef<HTMLDivElement>(null),outgoing=useRef<HTMLDivElement>(null);
 if(frame.key!==valueKey)setFrame({key:valueKey,value:children,previous:frame.value});
 useLayoutEffect(()=>{
  if(frame.previous===undefined)return;
  const finish=()=>setFrame(current=>current.key===valueKey?{key:current.key,value:current.value}:current);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
  const options={duration:360,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both' as const};
  const exit=outgoing.current?.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(-12px)'}],options);
  const enter=incoming.current?.animate([{opacity:0,transform:'translateX(12px)'},{opacity:1,transform:'translateX(0)'}],options);
  if(enter)enter.onfinish=finish;else finish();
  return()=>{exit?.cancel();enter?.cancel();};
 },[valueKey]);
 return <Box display="inline-grid" position="relative" overflow="hidden" verticalAlign="bottom" fontVariantNumeric="tabular-nums">
  {frame.previous!==undefined&&<Box ref={outgoing} position="absolute" top="0" left={align==='start'?0:undefined} right={align==='end'?0:undefined} w="max-content" aria-hidden="true" pointerEvents="none">{frame.previous}</Box>}
  <Box ref={incoming} gridArea="1 / 1" justifySelf={align} w="max-content">{children}</Box>
 </Box>;
}
