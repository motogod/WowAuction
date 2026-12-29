'use client';
import {useEffect,useState,type ReactNode,type RefObject} from 'react';

/** React only to deliberate vertical gestures, not scroll changes caused by the animation. */
export function MobileAutoHideRow({sticky,disabled=false,children}:{sticky:RefObject<HTMLDivElement|null>;disabled?:boolean;children:ReactNode}){
 const [hidden,setHidden]=useState(false);
 useEffect(()=>{
  const mobile=matchMedia('(max-width: 767px)');
  let touch:{x:number;y:number}|null=null,distance=0;
  const pinned=()=>{const bar=sticky.current,top=document.querySelector('header')?.getBoundingClientRect().bottom??0;return !!bar&&Math.abs(bar.getBoundingClientRect().top-top)<=2;};
  const reset=()=>{if(disabled||!mobile.matches||!pinned()){distance=0;setHidden(false);}};
  const gesture=(delta:number,target:EventTarget|null)=>{
   if(disabled||!mobile.matches||!pinned()||(target instanceof Element&&target.closest('[role="dialog"]'))){reset();return;}
   if(Math.abs(delta)<1)return;
   distance=Math.sign(distance)===Math.sign(delta)?distance+delta:delta;
   if(Math.abs(distance)>=18){setHidden(distance>0);distance=0;}
  };
  const start=(event:TouchEvent)=>{const point=event.touches[0];touch=point?{x:point.clientX,y:point.clientY}:null;distance=0;};
  const move=(event:TouchEvent)=>{
   const point=event.touches[0];if(!point||!touch)return;
   const dx=touch.x-point.clientX,dy=touch.y-point.clientY;touch={x:point.clientX,y:point.clientY};
   if(Math.abs(dy)>Math.abs(dx))gesture(dy,event.target);
  };
  const wheel=(event:WheelEvent)=>{if(Math.abs(event.deltaY)>Math.abs(event.deltaX))gesture(event.deltaMode===1?event.deltaY*16:event.deltaY,event.target);};
  reset();mobile.addEventListener('change',reset);window.addEventListener('scroll',reset,{passive:true});
  window.addEventListener('touchstart',start,{passive:true});window.addEventListener('touchmove',move,{passive:true});window.addEventListener('wheel',wheel,{passive:true});
  return()=>{mobile.removeEventListener('change',reset);window.removeEventListener('scroll',reset);window.removeEventListener('touchstart',start);window.removeEventListener('touchmove',move);window.removeEventListener('wheel',wheel);};
 },[sticky,disabled]);
 return <div className="mobile-auto-hide-row" data-collapsed={hidden} aria-hidden={hidden} inert={hidden}><div className="mobile-auto-hide-row-clip">{children}</div></div>;
}
