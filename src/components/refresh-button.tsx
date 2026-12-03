'use client';
import {useI18n} from '@/components/i18n-provider';
import {useLayoutEffect,useRef,useState} from 'react';
import {Button,Spinner} from '@chakra-ui/react';
import {RefreshCw} from 'lucide-react';

export function RefreshButton({loading,onRefresh}:{loading:boolean;onRefresh:()=>void}){
 const {t:ui,locale:language}=useI18n();

 const content=useRef<HTMLSpanElement>(null),[width,setWidth]=useState<number>();
 useLayoutEffect(()=>{
  const element=content.current;if(!element)return;
  const measure=()=>setWidth(Math.ceil(element.getBoundingClientRect().width)+26);
  measure();const observer=new ResizeObserver(measure);observer.observe(element);
  return()=>observer.disconnect();
 },[]);
 return <Button size="sm" variant="outline" px="3" minW="0" flexShrink={0}
  w={width===undefined?undefined:`${width}px`} overflow="hidden" disabled={loading} aria-busy={loading}
  transition="width 300ms cubic-bezier(.2,.8,.2,1), background-color 150ms ease, border-color 150ms ease"
  _motionReduce={{transition:'none'}} onClick={onRefresh}>
  <span ref={content} style={{display:'inline-flex',alignItems:'center',gap:8,width:'max-content',flexShrink:0,whiteSpace:'nowrap'}}>
   {ui(loading?<Spinner boxSize="15px" flexShrink={0}/>:<RefreshCw size={15} style={{flexShrink:0}}/>)}
   {ui(loading?'更新中':'重新整理')}
  </span>
 </Button>;
}
