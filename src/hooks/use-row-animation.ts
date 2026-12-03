'use client';
import {useLayoutEffect,useRef} from 'react';
/** Reveal changed table data upward without moving rows across one another. */
export function useRowAnimation(order:string,market:string){
 const ref=useRef<HTMLTableSectionElement>(null);
 const previous=useRef('');
 const animations=useRef<Animation[]>([]);
 useLayoutEffect(()=>{
 const body=ref.current;if(!body)return;
 animations.current.forEach(animation=>animation.cancel());animations.current=[];
 const key=`${market}:${order}`;
 const rows=Array.from(body.querySelectorAll<HTMLTableRowElement>('tr[data-item-id]'));
 if(rows.length&&previous.current!==key&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
 for(const row of rows)for(const cell of Array.from(row.cells))for(const content of Array.from(cell.children))animations.current.push(content.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:350,easing:'cubic-bezier(.2,.8,.2,1)'}));
 }
 previous.current=key;
 },[order,market]);
 useLayoutEffect(()=>()=>{animations.current.forEach(animation=>animation.cancel());},[]);
 return ref;
}
