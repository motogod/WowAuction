'use client';
import {useEffect,useState,type RefObject} from 'react';
import {Box,Button,Portal} from '@chakra-ui/react';
import {ArrowUp} from 'lucide-react';
import {equipmentClass,equipmentSpec,equipmentIcon,equipmentIconColor} from '@/lib/equipment-classes';
import {equipmentPurposeInfo} from '@/lib/equipment-purpose';
import {equipmentEncounters} from '@/lib/equipment-encounters';
import type {EquipmentChoice} from '@/lib/equipment-choice';
export function EquipmentContextBadge({choice,controls,workspace}:{choice:EquipmentChoice;controls:RefObject<HTMLDivElement|null>;workspace:RefObject<HTMLDivElement|null>}){
 const [visible,setVisible]=useState(false);
 useEffect(()=>{
  let frame=0;
  const measure=()=>{frame=0;const original=controls.current,gear=workspace.current;if(!original||!gear)return;const top=document.querySelector('header')?.getBoundingClientRect().bottom??0;setVisible(original.getBoundingClientRect().bottom<=top+12&&gear.getBoundingClientRect().top<window.innerHeight);};
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
  const observer=new ResizeObserver(schedule);
  for(const element of [controls.current,workspace.current,document.querySelector('header')])if(element)observer.observe(element);
  schedule();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
 },[controls,workspace]);
 const cls=equipmentClass(choice.classId??0),spec=choice.classId&&choice.spec?equipmentSpec(choice.classId,choice.spec):null;
 const purpose=choice.purpose?equipmentPurposeInfo(choice.purpose,choice.classId,choice.spec):null;
 const encounter=choice.purpose==='dungeon'?equipmentEncounters.find(e=>e.id===choice.encounter):null;
 const badges=[...(cls?[{name:cls.name,icon:cls.icon,color:cls.color}]:[]),...(spec?[{name:spec.name,icon:spec.icon,color:equipmentIconColor(spec.icon)}]:[]),...(purpose?[{name:purpose.name,icon:purpose.icon,color:purpose.color}]:[]),...(encounter?[encounter]:[])];
 const show=visible&&badges.length>0;
 return <Portal><Box display={{base:'block',md:'none'}} position="fixed" right="4" bottom="calc(env(safe-area-inset-bottom, 0px) + 20px)" zIndex="30" maxW="calc(100vw - 32px)" opacity={show?1:0} visibility={show?'visible':'hidden'} pointerEvents={show?'auto':'none'} aria-hidden={!show} inert={!show} transform={show?'translateY(0) scale(1)':'translateY(18px) scale(.96)'} transition="opacity 260ms ease, transform 420ms cubic-bezier(.2,.8,.2,1), visibility 260ms" _motionReduce={{transition:'none'}}>
  <Button type="button" h="auto" minH="11" maxW="full" p="1.5" gap="1.5" flexWrap="wrap" justifyContent="flex-end" borderWidth="1px" bg="bg" color="fg" borderRadius="xl" boxShadow="lg" aria-label={`返回修改配裝條件：${badges.map(b=>b.name).join('、')}`} onClick={()=>controls.current?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'})}>
   {badges.map(b=><Box as="span" key={b.name} display="inline-flex" alignItems="center" gap="1" h="8" px="2" borderRadius="md" fontSize="xs" color="fg" style={{background:`color-mix(in srgb, ${b.color} 25%, transparent)`}}><img src={equipmentIcon(b.icon)} alt="" width={18} height={18} style={{borderRadius:2}}/>{b.name}</Box>)}<ArrowUp size={14}/>
  </Button>
 </Box></Portal>;
}
