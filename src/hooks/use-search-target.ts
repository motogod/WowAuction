'use client';
import {useEffect,useRef} from 'react';
import type {RefObject} from 'react';
import {normalizeItemSearch} from '@/lib/item-search';
export function useSearchTarget(body:RefObject<HTMLTableSectionElement|null>,query:string,market:string,ids:number[],loading:boolean){
 const previous=useRef(''),term=normalizeItemSearch(query),identity=ids.join(',');
 useEffect(()=>{
  if(!term){previous.current='';return;}if(loading||!identity)return;
  const key=`${market}:${term}:${identity}`;if(previous.current===key)return;
  const animations:Animation[]=[];
  const timer=setTimeout(()=>{
   const icons=body.current?.querySelectorAll<HTMLElement>('[data-search-exact="true"]');if(!icons?.length)return;previous.current=key;
   if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const dark=document.documentElement.classList.contains('dark'),color=dark?'#5EEAD4':'#0F766E',glow=dark?'rgba(94,234,212,.5)':'rgba(13,148,136,.3)';
   for(const icon of icons){
    const border=getComputedStyle(icon).borderColor;
    animations.push(icon.animate([{borderColor:border,boxShadow:'0 0 0 0 transparent',offset:0},{borderColor:color,boxShadow:`0 0 0 1px ${color}, 0 0 14px ${glow}`,offset:.2},{borderColor:color,boxShadow:`0 0 0 1px ${color}, 0 0 8px ${glow}`,offset:.65},{borderColor:border,boxShadow:'0 0 0 0 transparent',offset:1}],{duration:1100,easing:'ease-out'}));
    for(const corner of icon.querySelectorAll<HTMLElement>('[data-lock-corner]')){
     const position=corner.dataset.lockCorner??'',x=position.includes('left')?-4:4,y=position.includes('top')?-4:4;
     animations.push(corner.animate([{opacity:0,transform:`translate(${x}px,${y}px)`,offset:0},{opacity:1,transform:'translate(0,0)',offset:.25},{opacity:1,transform:'translate(0,0)',offset:.7},{opacity:0,transform:'translate(0,0)',offset:1}],{duration:1100,easing:'cubic-bezier(.2,.8,.2,1)'}));
    }
   }
  },450);
  return()=>{clearTimeout(timer);animations.forEach(animation=>animation.cancel());};
 },[body,term,market,identity,loading]);
}
