'use client';
import {useLayoutEffect,type RefObject} from 'react';

/** A sticky header is pinned only after it moves away from its card's normal top. */
export function useBossHeaderPinned(root:RefObject<HTMLDivElement|null>,layoutKey:string){
 useLayoutEffect(()=>{
  const element=root.current;if(!element)return;
  const headers=Array.from(element.querySelectorAll<HTMLElement>('.dungeon-boss-card-header'));
  let frame=0;
  const measure=()=>{
   frame=0;
   const states=headers.map(header=>{
    const card=header.parentElement;
    return {header,pinned:!!card&&header.getBoundingClientRect().top>card.getBoundingClientRect().top+2};
   });
   for(const {header,pinned} of states)header.dataset.pinned=String(pinned);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
  const observer=new ResizeObserver(schedule);
  observer.observe(element);
  for(const header of headers)observer.observe(header.parentElement!);
  const controls=document.querySelector('.dungeon-controls'),siteHeader=document.querySelector('header');
  if(controls)observer.observe(controls);
  if(siteHeader)observer.observe(siteHeader);
  measure();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
 },[root,layoutKey]);
}
