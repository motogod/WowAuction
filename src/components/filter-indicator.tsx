'use client';
import {useEffect,useRef,type RefObject} from 'react';
import {Box} from '@chakra-ui/react';
/** Measure in the scrolling group's own coordinates so scrolling never changes the target. */
export function FilterIndicator({group,active,kind,layoutKey=''}:{group:RefObject<HTMLDivElement|null>;active:string;kind:'scope'|'topic'|'nav';layoutKey?:string}){
 const indicator=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const root=group.current,element=indicator.current;if(!root||!element)return;
  const measure=()=>{
   const target=Array.from(root.querySelectorAll<HTMLElement>(`[data-${kind}]`)).find(button=>button.dataset[kind]===active);
   if(!target){delete element.dataset.ready;return;}
   const first=!element.dataset.ready;
   if(first)element.style.transition='none';
   element.style.width=`${target.offsetWidth}px`;
   element.style.height=kind==='scope'?'2px':`${target.offsetHeight}px`;
   element.style.transform=`translate(${target.offsetLeft}px,${target.offsetTop+(kind==='scope'?target.offsetHeight-2:0)}px)`;
   element.dataset.ready='true';
   if(first){element.getBoundingClientRect();element.style.removeProperty('transition');}
  };
  measure();const observer=new ResizeObserver(measure);observer.observe(root);
  for(const button of root.querySelectorAll<HTMLElement>('button'))observer.observe(button);
  return()=>observer.disconnect();
 },[group,active,kind,layoutKey]);
 return <Box ref={indicator} className={`filter-moving-indicator filter-moving-${kind}`} aria-hidden="true"/>;
}
