'use client';
import {useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {equipmentIcon,equipmentIconColor} from '@/lib/equipment-classes';
import {equipmentEncounters,encounterNote} from '@/lib/equipment-encounters';
import {equipmentPurposeInfo} from '@/lib/equipment-purpose';
import {equipmentTalentGuide} from '@/lib/equipment-talent-guide';
import type {EquipmentChoice,EquipmentChoiceStage} from '@/lib/equipment-choice';
type Card={id:string;title:string;description:string;note:string;icon:string;color:string;selected:boolean};
type Guide={key:string;label:string;kind:'talent'|'purpose'|'encounter';cards:Card[]};
export function EquipmentSelectionGuide({stage,value,busy,onTalentSelect,onPurposeSelect,onEncounterSelect}:{stage:EquipmentChoiceStage;value:EquipmentChoice;busy:boolean;onTalentSelect:(id:string)=>void;onPurposeSelect:(purpose:'battleground'|'dungeon')=>void;onEncounterSelect:(encounter:'raid'|'normal')=>void}){
 const next=useMemo<Guide|null>(()=>{
  if(stage==='class'||stage==='ready')return null;
  if(stage==='spec')return {key:`spec:${value.classId}`,label:'天賦方向簡介',kind:'talent',cards:equipmentTalentGuide(value.classId).map(spec=>({id:spec.id,title:spec.name,description:spec.description,note:`配裝參考：${spec.focus}`,icon:equipmentIcon(spec.icon),color:equipmentIconColor(spec.icon),selected:value.spec===spec.id}))};
  if(stage==='encounter')return {key:`encounter:${value.classId}:${value.spec}`,label:'副本目標配裝方向',kind:'encounter',cards:equipmentEncounters.map(e=>({id:e.id,title:e.name,description:e.description,note:encounterNote(value,e.difference),icon:equipmentIcon(e.icon),color:e.color,selected:value.encounter===e.id}))};
  const purposes=['battleground','dungeon'] as const;
  return {key:`${stage}:${value.classId}:${value.spec}:${value.purpose}`,label:'冒險類型配裝方向',kind:'purpose',cards:purposes.map(purpose=>{const info=equipmentPurposeInfo(purpose,value.classId,value.spec);return {id:purpose,title:`${info.name}｜${info.focus}`,description:info.description,note:info.targetNote,icon:equipmentIcon(info.icon),color:info.color,selected:value.purpose===purpose};})};
 },[stage,value.classId,value.spec,value.purpose,value.encounter]);
 const [shown,setShown]=useState<Guide|null>(null),[height,setHeight]=useState(0),[phase,setPhase]=useState('entering');
 const content=useRef<HTMLDivElement>(null),current=useRef<Guide|null>(null),open=useRef(false);
 useEffect(()=>{
  open.current=!!next;
  if(next&&current.current?.key===next.key){current.current=next;setShown(next);setPhase('entering');return;}
  const replace=()=>{current.current=next;setShown(next);setPhase('entering');if(!next)setHeight(0);};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){replace();return;}
  setPhase('leaving');if(!next)setHeight(0);
  const timer=setTimeout(replace,current.current?next?120:320:0);
  return()=>clearTimeout(timer);
 },[next]);
 useLayoutEffect(()=>{
  const element=content.current;if(!element){setHeight(0);return;}
  const measure=()=>setHeight(open.current?element.getBoundingClientRect().height:0);
  measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
 },[shown]);
 return <div className="eq-guide-reveal" style={{height}} aria-hidden={!next}>{shown&&<div ref={content} key={shown.key} className="eq-guide-content" data-phase={phase}><section aria-label={shown.label} className={`eq-purpose-guide eq-guide-${shown.kind}`}>
 {shown.cards.map(card=><button key={card.id} type="button" className={`eq-guide-card ${card.selected?'is-selected':''}`} style={{'--eq-guide-color':card.color} as CSSProperties} aria-pressed={card.selected} aria-label={`選擇${card.title}`} aria-describedby={`eq-guide-${shown.kind}-${card.id}`} disabled={busy||phase==='leaving'||next?.key!==shown.key} onClick={()=>{if(shown.kind==='talent')onTalentSelect(card.id);else if(shown.kind==='encounter'&&(card.id==='raid'||card.id==='normal'))onEncounterSelect(card.id);else if(card.id==='battleground'||card.id==='dungeon')onPurposeSelect(card.id);}}><strong><img src={card.icon} width={24} height={24} alt=""/>{card.title}</strong><span id={`eq-guide-${shown.kind}-${card.id}`} className="eq-guide-card-description">{card.description}</span>{card.note&&<small>{card.note}</small>}</button>)}
 </section></div>}</div>;
}
