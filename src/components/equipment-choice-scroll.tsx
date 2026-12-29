'use client';
import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {scrollEdges} from '@/lib/scroll-edges';

export function EquipmentChoiceScroll({children,label,resetKey}:{children:ReactNode;label:string;resetKey:string}){
 const viewport=useRef<HTMLDivElement>(null),id=useId();
 const [edges,setEdges]=useState({left:false,right:false});
 useLayoutEffect(()=>{
  const element=viewport.current;if(!element)return;
  element.scrollLeft=0;
  const measure=()=>{const next=scrollEdges(element.scrollLeft,element.clientWidth,element.scrollWidth);setEdges(previous=>previous.left===next.left&&previous.right===next.right?previous:next);};
  measure();element.addEventListener('scroll',measure,{passive:true});
  const observer=new ResizeObserver(measure);observer.observe(element);if(element.firstElementChild)observer.observe(element.firstElementChild);
  return()=>{observer.disconnect();element.removeEventListener('scroll',measure);};
 },[resetKey]);
 const scroll=(direction:number)=>{const element=viewport.current;if(!element)return;element.scrollBy({left:direction*Math.max(90,element.clientWidth*.75),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
 return <div className="eq-choice-scroll-shell">
  <div id={id} ref={viewport} className="eq-choice-scroll">{children}</div>
  {edges.left&&<button className="eq-scroll-arrow eq-scroll-left" type="button" aria-label={`向左捲動${label}`} title="向左查看其他選項" aria-controls={id} onClick={()=>scroll(-1)}><ChevronLeft size={16}/></button>}
  {edges.right&&<button className="eq-scroll-arrow eq-scroll-right" type="button" aria-label={`向右捲動${label}`} title="向右查看其他選項" aria-controls={id} onClick={()=>scroll(1)}><ChevronRight size={16}/></button>}
 </div>;
}
