'use client';
import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {EquipmentMetricGroup} from './equipment-metric-group';
import {EquipmentDisclosure} from './equipment-disclosure';
import {equipmentHitNotes} from '@/lib/equipment-hit';
import {equipmentPurposeInfo} from '@/lib/equipment-purpose';
import {equipmentEncounters} from '@/lib/equipment-encounters';
import {equipmentIcon} from '@/lib/equipment-classes';
import type {EquipmentResult} from '@/lib/equipment-recommender';
export function EquipmentAnalysis({result,onInspect}:{result:EquipmentResult;onInspect:(id:number)=>void}){
 const root=useRef<HTMLElement>(null);
 const hit=result.hit,[selectedMetric,setSelectedMetric]=useState<string|null>(null),[columns,setColumns]=useState(2);
 useLayoutEffect(()=>{
  const element=root.current;if(!element)return;
  const measure=(width:number)=>setColumns(width>=1000?3:width>=600?2:1);
  const style=getComputedStyle(element);measure(element.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight));
  const observer=new ResizeObserver(entries=>{for(const entry of entries)measure(entry.contentRect.width);});observer.observe(element);
  return()=>observer.disconnect();
 },[]);
 const qualities=Object.fromEntries(Object.values(result.selected).map(item=>[item.id,item.quality]));
 const metrics=result.benefits.metrics.filter(metric=>metric.id!=='hit'),groups=Array.from({length:Math.ceil(metrics.length/columns)},(_,index)=>metrics.slice(index*columns,(index+1)*columns));
 const purpose=result.options.purpose,encounter=purpose==='dungeon'?equipmentEncounters.find(row=>row.difference===result.hit.targetDifference):undefined;
 const bonus=result.options.hit?.externalHitPercent??0;
 return <section ref={root} className="eq-analysis" style={{'--eq-metric-columns':columns} as CSSProperties} aria-label="配裝屬性與命中檢查"><header><h2>命中與裝備收益</h2></header>
 <p className="eq-hit-context">本次條件：<span><img src={equipmentIcon(equipmentPurposeInfo(purpose).icon)} alt=""/>{purpose==='battleground'?'戰場':'副本'}</span> · {purpose==='battleground'?'同級目標':<span>{encounter&&<img src={equipmentIcon(encounter.icon)} alt=""/>}{encounter?.name??`高 ${result.hit.targetDifference} 級目標`}</span>} · 自填命中 +{bonus}%</p>
 {hit.target===null?<p className="eq-hit-healer">治療配裝不設命中門檻，優先比較治療與續航收益。</p>:<>
  <div className="eq-hit-summary" role="status">
   <span className="eq-hit-comparison"><span className="eq-hit-metric">裝備命中 <strong>{hit.gear.toFixed(2)}%</strong></span><span className="eq-hit-divider">／</span><span className="eq-hit-metric">建議命中 <strong>{(hit.requiredFromGear??hit.target).toFixed(2)}%</strong></span><span className="eq-hit-divider">／</span><span className="eq-hit-metric">總命中 <strong>{(hit.gear+hit.external).toFixed(2)}%</strong><span className={`eq-hit-state eq-hit-state-mobile eq-hit-${hit.status}`}>{hit.status==='short'?`還差 ${Math.max(.01,hit.remaining??0).toFixed(2)}%`:'✓ 已達標'}</span></span></span>
   <span className={`eq-hit-state eq-hit-state-desktop eq-hit-${hit.status}`}>{hit.status==='short'?`還差 ${Math.max(.01,hit.remaining??0).toFixed(2)}%`:'✓ 已達標'}</span>
   {hit.excess!==null&&hit.excess>=.005&&<small>高於建議 {hit.excess.toFixed(2)}%</small>}
  </div>
  <p className="eq-hit-summary-note">依已選冒險類型估算，只計裝備提供的加成。</p>
 </>}

 <div className="eq-benefit-grid">{groups.map(group=><EquipmentMetricGroup key={group[0].id} metrics={group} qualities={qualities} selectedId={selectedMetric} onToggle={id=>setSelectedMetric(previous=>previous===id?null:id)} onInspect={onInspect}/>)}</div>
 <EquipmentDisclosure className="eq-analysis-notes" title="換算範圍、命中來源與依據">
 {hit.target!==null&&<p>對 {hit.targetLevel} 級目標估算{hit.kind==='spell'?'法術':hit.kind==='ranged'?'遠程':'物理技能'}命中。{hit.whiteTarget!==null?`雙持普通攻擊的基礎目標另為 ${hit.whiteTarget.toFixed(2)}%，技能達標不代表普通攻擊也達標。`:''}{hit.kind==='physical'?`法術基礎目標另為 ${hit.spellTarget.toFixed(2)}%，未套用特定技能加成。`:''}</p>}
 <ul>{result.benefits.metrics.find(m=>m.id==='hit')?.from.map((source,index)=><li key={`${source.slot}:${index}`}><button type="button" style={{color:`var(--eq-quality-${qualities[source.itemId]??1})`}} onClick={()=>onInspect(source.itemId)}>{source.name}</button>：+{source.value.toFixed(2)}%（{source.origin}）</li>)}</ul>{[...result.benefits.notes,...equipmentHitNotes].map(note=><p key={note}>{note}</p>)}<p>只納入已確認來源或通過檢核的聲望獎勵；來源不明或缺完整配方者不列入。空部位代表此條件沒有可推薦裝備。</p><p>命中未達主要目標前提高其權重，達標後只保留少量權重；這是配裝評分，不是戰鬥模擬。<a href={result.benefits.sources[0]} target="_blank" rel="noreferrer">檢視 Forever 換算資料</a></p></EquipmentDisclosure>
 </section>;
}
