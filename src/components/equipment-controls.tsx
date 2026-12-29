'use client';
import {useEffect,useRef,useState,type FormEvent,type CSSProperties} from 'react';
import {ChevronRight,RefreshCw,Sparkles} from 'lucide-react';
import {equipmentEncounters} from '@/lib/equipment-encounters';
import {equipmentPurposeInfo} from '@/lib/equipment-purpose';
import {EquipmentSelectionGuide} from './equipment-selection-guide';
import {MarketSelector} from './market-selector';
import {FilterIndicator} from './filter-indicator';
import {EquipmentChoiceScroll} from './equipment-choice-scroll';
import {equipmentClasses,equipmentClass,equipmentSpec,equipmentIcon,equipmentIconColor,normalizeEquipmentLevel} from '@/lib/equipment-classes';
import {chooseEquipmentClass,chooseEquipmentSpec,chooseEquipmentPurpose,chooseEquipmentEncounter,editEquipmentChoice,equipmentChoiceStage,equipmentChoiceReady,type EquipmentChoice,type EquipmentChoiceStage} from '@/lib/equipment-choice';
import {classifyMarket,supportedServerTypes,switchMarket} from '@/lib/markets';
import type {Market} from '@/lib/model';
const purposes=(['battleground','dungeon'] as const).map(id=>{const {name,icon,color}=equipmentPurposeInfo(id);return {id,name,icon,color};});
export function EquipmentControls({value,onChange,hitBonuses,onHitBonusesChange,onBeginConditionEdit,current,onMarketChange,onGenerate,busy,ready,needsAnalysis}:{value:EquipmentChoice;onChange:(value:EquipmentChoice)=>void;hitBonuses:{racial:string;talent:string};onHitBonusesChange:(value:{racial:string;talent:string})=>void;onBeginConditionEdit:(action:()=>void)=>void;current:Market;onMarketChange:(id:string)=>void;onGenerate:(event:FormEvent)=>void;busy:boolean;ready:boolean;needsAnalysis:boolean}){
 const target=equipmentChoiceStage(value),[panel,setPanel]=useState({stage:target,classId:value.classId}),[leaving,setLeaving]=useState(false);
 const [hitOpen,setHitOpen]=useState(false);
 const levelInput=useRef<HTMLInputElement>(null),options=useRef<HTMLDivElement>(null),panelRoot=useRef<HTMLDivElement>(null),mounted=useRef(false);
 useEffect(()=>{
  if(panel.stage===target)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){setPanel({stage:target,classId:value.classId});setLeaving(false);return;}
  setLeaving(true);const timer=setTimeout(()=>{setPanel({stage:target,classId:value.classId});setLeaving(false);},160);
  return()=>clearTimeout(timer);
 },[target,panel.stage,value.classId]);
 useEffect(()=>{if(!mounted.current){mounted.current=true;return;}panelRoot.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true});},[panel.stage]);
 const region=current.id.split('-')[0];
 const markets=[{type:'pvp',ids:[110,113,116]},{type:'pve',ids:[111,114,117]},{type:'rp',ids:[119,120,121]},{type:'rppvp',ids:[123,124,125]}].filter(group=>supportedServerTypes(region).includes(group.type as NonNullable<Market['serverType']>)).flatMap(group=>group.ids.map(id=>classifyMarket({id:`${region}-house-${id}`,label:'',faction:'alliance'}))).filter(m=>m.faction!=='neutral');
 const cls=equipmentClass(value.classId??0),shownClass=equipmentClass(panel.classId??value.classId??1),talent=value.classId&&value.spec?equipmentSpec(value.classId,value.spec):null;
 const totalSteps=value.purpose==='dungeon'?4:3;
 const steps:Record<EquipmentChoiceStage,{label:string;index:number}>={class:{label:'職業',index:1},spec:{label:`${shownClass?.name??''} · 選擇天賦`,index:2},purpose:{label:'這次的冒險',index:3},encounter:{label:'副本目標',index:4},ready:{label:'條件已選好',index:totalSteps}};
 const choices=panel.stage==='class'?equipmentClasses.map(c=>({id:String(c.id),name:c.name,icon:c.icon,color:c.color})):panel.stage==='spec'?(shownClass?.specs??[]).map(s=>({id:s.id,name:s.name,icon:s.icon,color:equipmentIconColor(s.icon)})):panel.stage==='purpose'?purposes:panel.stage==='encounter'?equipmentEncounters:[];
 const active=panel.stage==='class'?String(value.classId??''):panel.stage==='spec'?value.spec??'':panel.stage==='encounter'?value.encounter??'':value.purpose??'';
 const choose=(id:string)=>{if(panel.stage==='class')onChange(chooseEquipmentClass(value,Number(id)));else if(panel.stage==='spec')onChange(chooseEquipmentSpec(value,id));else if(panel.stage==='purpose')onChange(chooseEquipmentPurpose(value,id as 'dungeon'|'battleground'));else if(panel.stage==='encounter')onChange(chooseEquipmentEncounter(value,id as 'raid'|'normal'));};
 const badge=(id:string,label:string,action:(()=>void)|undefined,icon?:string)=>{
  const content=<>{icon&&<img src={icon} width={18} height={18} alt=""/>}<span>{label}</span>{action&&<ChevronRight size={11}/>}</>;
  return action?<button key={`${id}:${label}`} data-condition={id} type="button" className="eq-choice-badge" onClick={action} title={`修改${label}`} disabled={busy}>{content}</button>:<span key={`${id}:${label}`} data-condition={id} className="eq-choice-badge eq-badge-static">{content}</span>;
 };
 return <form className="eq-controls eq-step-controls" onSubmit={onGenerate}>
  <div className="eq-step-row"><div className="eq-market-choices"><MarketSelector markets={markets} current={current} onChange={change=>{const next=switchMarket(markets,current,change);if(next)onMarketChange(next.id);}}/></div>
   <div className="eq-level-row">
   <label className="eq-level-field" htmlFor="equipment-level">等級<input ref={levelInput} id="equipment-level" type="text" inputMode="numeric" pattern="(?:[1-9]|[1-5][0-9]|60)" maxLength={2} autoComplete="off" required value={value.level} aria-label="等級，1 到 60" placeholder="1–60" onChange={e=>onChange({...value,level:normalizeEquipmentLevel(e.target.value)})}/></label>
   </div>
   <div className={`eq-choice-panel ${leaving?'is-leaving':''}`} ref={panelRoot} aria-busy={busy}>
    <div className="eq-choice-caption"><span aria-live="polite">{steps[panel.stage].label}</span><small>{steps[panel.stage].index} / {totalSteps}</small></div>
    <div key={`${panel.stage}:${panel.classId}`} className="eq-choice-incoming">
     {panel.stage==='ready'?<button className="eq-generate" data-needs-analysis={needsAnalysis&&ready&&!busy&&equipmentChoiceReady(value)} disabled={busy||!ready||!equipmentChoiceReady(value)} type="submit">{busy?<RefreshCw size={17} className="eq-spin"/>:<Sparkles size={17}/>} {busy?'正在分析裝備…':'產生推薦配裝'}</button>:<EquipmentChoiceScroll label={steps[panel.stage].label} resetKey={`${panel.stage}:${panel.classId}`}><div ref={options} className={`eq-choice-options eq-options-${panel.stage}`} style={{'--eq-active-choice-color':choices.find(c=>c.id===active)?.color} as CSSProperties} role="group" aria-label={steps[panel.stage].label}><FilterIndicator group={options} active={active} kind="topic" layoutKey={panel.stage}/>{choices.map(c=><button data-topic={c.id} type="button" key={c.id} style={{'--eq-choice-color':c.color} as CSSProperties} aria-pressed={active===c.id} disabled={busy||leaving} onClick={()=>choose(c.id)}><img src={equipmentIcon(c.icon)} width={42} height={42} alt="" aria-hidden="true"/><span>{c.name}</span></button>)}</div></EquipmentChoiceScroll>}
    </div>
   </div>
  </div>
  <EquipmentSelectionGuide stage={panel.stage} value={value} busy={busy} onTalentSelect={id=>onChange(chooseEquipmentSpec(value,id))} onPurposeSelect={purpose=>onChange(chooseEquipmentPurpose(value,purpose))} onEncounterSelect={encounter=>onChange(chooseEquipmentEncounter(value,encounter))}/>
  <div className="eq-choice-trail" aria-label="已選配裝條件">
   <div className="eq-condition-chain" role="group" aria-label="等級與配裝方向">
   <div className="eq-condition-row">{value.level&&badge('level',`${value.level} 級`,()=>onBeginConditionEdit(()=>{levelInput.current?.focus();levelInput.current?.select();}))}{cls&&badge('class',cls.name,()=>onChange(editEquipmentChoice(value,'class')),equipmentIcon(cls.icon))}</div>
   <div className="eq-condition-row">{talent&&badge('spec',talent.name,()=>onChange(editEquipmentChoice(value,'spec')),equipmentIcon(talent.icon))}{value.purpose&&badge('purpose',equipmentPurposeInfo(value.purpose,value.classId,value.spec).badge,()=>onChange(editEquipmentChoice(value,'purpose')),equipmentIcon(purposes.find(p=>p.id===value.purpose)!.icon))}</div>
   <div className="eq-condition-row">{value.purpose==='dungeon'&&value.encounter&&badge('encounter',equipmentEncounters.find(e=>e.id===value.encounter)!.name,()=>onChange(editEquipmentChoice(value,'encounter')),equipmentIcon(equipmentEncounters.find(e=>e.id===value.encounter)!.icon))}{target==='ready'&&badge('hit',`命中 +${Number(hitBonuses.racial||0)+Number(hitBonuses.talent||0)}%`,()=>onBeginConditionEdit(()=>setHitOpen(open=>!open)))}</div>
   </div>
   <span className="eq-trail-hint">{target==='ready'?'點選條件標籤可返回修改':'依序選擇職業、天賦與冒險方向'}</span>
  </div>
  <div className="eq-hit-adjust"><button type="button" className="eq-hit-adjust-toggle" aria-expanded={hitOpen} aria-controls="eq-hit-adjust-fields" onClick={()=>setHitOpen(open=>!open)}>我的種族/天賦命中 <ChevronRight size={13} className={hitOpen?'is-open':undefined}/></button><div id="eq-hit-adjust-fields" aria-hidden={!hitOpen} inert={!hitOpen} className={`eq-hit-adjust-fields ${hitOpen?'is-open':''}` }><label>種族命中 <span><input type="number" min="0" max="10" step="1" inputMode="numeric" value={hitBonuses.racial} disabled={busy} onChange={event=>{const next=event.target.value;if(next===''||/^\d{0,2}$/.test(next)&&Number(next)<=10)onHitBonusesChange({...hitBonuses,racial:next});}}/>%</span></label><label>天賦命中 <span><input type="number" min="0" max="10" step="1" inputMode="numeric" value={hitBonuses.talent} disabled={busy} onChange={event=>{const next=event.target.value;if(next===''||/^\d{0,2}$/.test(next)&&Number(next)<=10)onHitBonusesChange({...hitBonuses,talent:next});}}/>%</span></label></div></div>
 </form>;
}
