'use client';
import {useEffect,useId,useState} from 'react';
import {growthSlots} from '@/lib/growth';
import type {EquipmentMetric} from '@/lib/equipment-stats';
const number=(n:number)=>Number.isInteger(n)?String(n):n.toFixed(2);
export function EquipmentMetricGroup({metrics,selectedId,onToggle,onInspect,qualities}:{metrics:EquipmentMetric[];qualities:Record<number,number>;selectedId:string|null;onToggle:(id:string)=>void;onInspect:(id:number)=>void}){
 const selected=metrics.find(metric=>metric.id===selectedId),[previous,setPrevious]=useState<EquipmentMetric|undefined>(selected),[revealed,setRevealed]=useState(false),id=useId();
 useEffect(()=>{if(selected)setPrevious(selected);},[selected]);
 const hasSelection=!!selected;
 useEffect(()=>{
  if(!hasSelection){setRevealed(false);return;}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){setRevealed(true);return;}
  let second=0;
  // Paint the mounted content in its collapsed state before starting the transition.
  const first=requestAnimationFrame(()=>{second=requestAnimationFrame(()=>setRevealed(true));});
  return()=>{cancelAnimationFrame(first);cancelAnimationFrame(second);};
 },[hasSelection]);
 // Resolve from the current result first so re-equipping cannot leave old contributions visible.
 const displayed=selected??metrics.find(metric=>metric.id===previous?.id),open=hasSelection&&revealed;
 return <div className="eq-benefit-group">
  {metrics.map(metric=><button key={metric.id} id={`${id}-${metric.id}`} type="button" className="eq-metric-toggle" aria-expanded={selected?.id===metric.id} aria-controls={`${id}-panel`} onClick={()=>onToggle(metric.id)}><span className="eq-disclosure-arrow" data-open={selected?.id===metric.id} aria-hidden="true">▸</span><span>{metric.label}{metric.estimated?'（估算）':''}</span><strong>{number(metric.value)}{metric.unit}</strong></button>)}
  <div className="eq-metric-reveal" data-open={open} aria-hidden={!open} inert={!open}><div className="eq-metric-clip">{displayed&&<section className="eq-metric-panel" id={`${id}-panel`} aria-labelledby={`${id}-${displayed.id}`}>
   <ul>{displayed.from.map((source,index)=><li key={`${source.slot}:${source.itemId}:${index}`}><div className="eq-metric-source-heading"><button type="button" style={{color:`var(--eq-quality-${qualities[source.itemId]??1})`}} onClick={()=>onInspect(source.itemId)}>{source.name}</button><small>{growthSlots.find(slot=>slot.id===source.slot)?.name}</small></div><span>{source.origin} +{number(source.value)}{displayed.unit}</span></li>)}</ul>
  </section>}</div></div>
 </div>;
}
