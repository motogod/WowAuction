'use client';
import {useEffect,type RefObject} from 'react';
import {prefetchItemProperties} from '@/lib/item-properties-loader';
import type {Locale} from '@/lib/locales';
/** Only near-viewport rows; wait until idle and stop warming rows that scroll away. */
export function useItemPropertiesPrefetch(container:RefObject<HTMLElement|null>,ids:number[],locale:Locale){
 const idsKey=ids.join(',');
 useEffect(()=>{
  const connection=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection;
  if(connection?.saveData||['slow-2g','2g'].includes(connection?.effectiveType??''))return;
  const timers=new Map<Element,ReturnType<typeof setTimeout>>(),idleIds=new Set<number>();
  const observer=new IntersectionObserver(entries=>{for(const entry of entries){
   const timer=timers.get(entry.target);if(timer)clearTimeout(timer);timers.delete(entry.target);
   if(!entry.isIntersecting)continue;
   timers.set(entry.target,setTimeout(()=>{
    timers.delete(entry.target);observer.unobserve(entry.target);
    const id=Number((entry.target as HTMLElement).dataset.previewItem);if(!Number.isSafeInteger(id)||id<=0)return;
    if('requestIdleCallback' in window){const idleId=window.requestIdleCallback(()=>{idleIds.delete(idleId);prefetchItemProperties(id,locale);},{timeout:1000});idleIds.add(idleId);}else prefetchItemProperties(id,locale);
   },180));
  }},{rootMargin:'100px'});
  for(const row of container.current?.querySelectorAll('[data-preview-item]')??[])observer.observe(row);
  return()=>{observer.disconnect();for(const timer of timers.values())clearTimeout(timer);for(const id of idleIds)window.cancelIdleCallback(id);};
 },[container,idsKey,locale]);
}
