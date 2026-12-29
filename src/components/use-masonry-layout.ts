'use client';
import {useLayoutEffect,type RefObject} from 'react';
import {masonryLayout} from '@/lib/masonry-layout';
/** ResizeObserver reflows expanding cards directly, without React renders per animation frame. */
export function useMasonryLayout(container:RefObject<HTMLDivElement|null>,layoutKey:string){
 useLayoutEffect(()=>{
  const root=container.current;if(!root)return;
  let frame=0,lastWidth=0;
  const layout=()=>{
   frame=0;const width=root.clientWidth;if(!width)return;lastWidth=width;
   const cards=[...root.querySelectorAll<HTMLElement>(':scope > [data-boss-card]')];
   const sizing=masonryLayout(width,cards.map(()=>0));root.dataset.masonry='true';
   // Set every width first, then measure all heights, then write every position.
   for(const card of cards){const next=`${sizing.cardWidth}px`;if(card.style.width!==next)card.style.width=next;}
   const result=masonryLayout(width,cards.map(card=>card.offsetHeight));
   cards.forEach((card,index)=>{const p=result.positions[index];card.style.position='absolute';card.style.left=`${p.left}px`;card.style.top=`${p.top}px`;});
   root.style.height=`${result.height}px`;
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(layout);};
  const observer=new ResizeObserver(entries=>{if(entries.some(entry=>entry.target!==root||root.clientWidth!==lastWidth))schedule();});
  observer.observe(root);for(const card of root.querySelectorAll(':scope > [data-boss-card]'))observer.observe(card);
  layout();return()=>{observer.disconnect();cancelAnimationFrame(frame);};
 },[container,layoutKey]);
}
