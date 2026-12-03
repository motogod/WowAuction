'use client';
import {useEffect,useRef,type RefObject} from 'react';
import type {RefreshFeedback,PriceField} from '@/lib/refresh-feedback';
/** Only a successful explicit refresh plays feedback; sorting and market switches don't. */
export function useRefreshFeedback(feedback:RefreshFeedback,market:string,body:RefObject<HTMLTableSectionElement|null>){
 const light=useRef<HTMLSpanElement>(null),seen=useRef(0),animations=useRef<Animation[]>([]);
 useEffect(()=>{
  animations.current.forEach(a=>a.cancel());animations.current=[];
  if(feedback.sequence===seen.current)return;
  seen.current=feedback.sequence;
  if(feedback.marketId!==market||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(light.current)animations.current.push(light.current.animate([
   {opacity:.3,transform:'scale(.8)',boxShadow:'0 0 0 0 rgba(45,212,191,0)'},
   {opacity:1,transform:'scale(1.25)',boxShadow:'0 0 9px 3px rgba(45,212,191,.55)',offset:.25},
   {opacity:.3,transform:'scale(1)',boxShadow:'0 0 0 5px rgba(45,212,191,0)'}
  ],{duration:1100,easing:'ease-out'}));
  for(const row of body.current?.querySelectorAll<HTMLElement>('[data-item-id]')??[]){
   if(row.dataset.rowMarket&&row.dataset.rowMarket!==feedback.marketId)continue;
   const changes=feedback.changes[row.dataset.itemId??''];if(!changes)continue;
   for(const cell of row.querySelectorAll<HTMLElement>('[data-price-field]')){
    const direction=changes[cell.dataset.priceField as PriceField];if(!direction)continue;
    const color=direction==='up'?'rgba(239,68,68,.2)':'rgba(34,197,94,.2)';
    animations.current.push(cell.animate([{backgroundColor:'transparent'},{backgroundColor:color,offset:.15},{backgroundColor:'transparent'}],{duration:1600,easing:'ease-out'}));
   }
  }
 },[feedback,market,body]);
 useEffect(()=>()=>{animations.current.forEach(a=>a.cancel());},[]);
 return light;
}
