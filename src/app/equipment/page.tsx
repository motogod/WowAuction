'use client';
import {Support} from "@/components/support";
import {useEffect,useLayoutEffect,useMemo,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowLeftRight,Sparkles,Shield,LockKeyhole,Unlock,ArrowUpRight,Info,X} from 'lucide-react';
import {SiteHeader} from '@/components/site-header';
import {Price} from '@/components/price';
import {ItemInfoDialog} from '@/components/item-info-dialog';
import {useI18n} from '@/components/i18n-provider';
import {growthSlots,growthStats,type GrowthItem,type GrowthSlot} from '@/lib/growth';
import {type EquipmentResult} from '@/lib/equipment-recommender';
import {equipmentSetScore,equipmentSwapSelection} from '@/lib/equipment-recommender';
import {classifyMarket,switchRegion,normalizeMarketId} from '@/lib/markets';
import {initialPreferences} from '@/lib/initial-preferences';
import {rememberedMarket,rememberMarket} from '@/lib/market-preference';
import {auctionLink} from '@/lib/auction-link';
import type {Listing} from '@/lib/model';
import './equipment.css';
import {automaticHitSettings,restoreEquipmentEncounter,isAutomaticEquipmentResult} from '@/lib/equipment-encounters';
import {EquipmentCandidateSkeleton} from '@/components/equipment-candidate-skeleton';
import {EquipmentAnalysis} from '@/components/equipment-analysis';
import {itemDetails} from '@/lib/item-info-cache';
import {animateEquipmentTransfer} from '@/lib/equipment-transfer';
import {equipmentRelicAssessment} from '@/lib/equipment-specialization';
import {equipmentStatText} from '@/lib/equipment-stats';
import {applyEquipmentSwap,carrySearchedCandidates,orderEquipmentCandidates} from '@/lib/equipment-local-swap';
import {equipmentResultChoice,equipmentResultMatchesDraft} from '@/lib/equipment-result-state';
import {equipmentSessions} from '@/lib/equipment-session';
import {resolveCharacterAction} from '@/lib/equipment-character-actions';
import {EquipmentCharacter} from '@/components/equipment-character';
import {availableEquipmentCharacters,pickEquipmentCharacter,type EquipmentCharacter as Character} from '@/lib/equipment-characters';
import {EquipmentSlotTooltip} from '@/components/equipment-slot-tooltip';
import {EquipmentContextBadge} from '@/components/equipment-context-badge';
import {EquipmentControls} from '@/components/equipment-controls';
import {initialEquipmentChoice,equipmentChoiceReady,type EquipmentChoice} from '@/lib/equipment-choice';
function equipmentMarketId(id:string){const normalized=normalizeMarketId(id),market=classifyMarket({id:normalized,label:'',faction:'alliance'});return market.faction==='neutral'?switchRegion([],{...market,faction:'alliance'},market.id.split('-')[0] as 'tw'|'us'|'eu'|'kr').id:normalized;}
const quality=Array.from({length:6},(_,index)=>`var(--eq-quality-${index})`);
function Artwork({item}:{item:GrowthItem}){const [failed,setFailed]=useState(false);return <span className="eq-art" style={{borderColor:quality[item.quality]??quality[1]}}>{!failed&&item.icon?<img src={item.icon} alt="" width={44} height={44} onError={()=>setFailed(true)}/>:<Shield size={23}/>}</span>;}
function asListing(item:GrowthItem):Listing{return {id:String(item.id),itemId:item.id,name:item.name,english:item.english,category:'',icon:item.icon,quantity:0,unitPrice:null,bid:null,quality:(["POOR","COMMON","UNCOMMON","RARE","EPIC","LEGENDARY"] as const)[item.quality]};}
export default function EquipmentPage(){
 const {locale}=useI18n();
 const [market,setMarket]=useState('tw-house-110'),[ready,setReady]=useState(false),[choice,setChoice]=useState<EquipmentChoice>(initialEquipmentChoice);
 const hitSettings=useMemo(()=>automaticHitSettings(choice),[choice.purpose,choice.encounter]);
 const [hitBonuses,setHitBonuses]=useState({racial:'0',talent:'0'});
 const hitBonus=Number(hitBonuses.racial||0)+Number(hitBonuses.talent||0);
 const [result,setResult]=useState<EquipmentResult|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[slot,setSlot]=useState<GrowthSlot>('head'),[locks,setLocks]=useState<Partial<Record<GrowthSlot,number>>>({}),[info,setInfo]=useState<Listing|null>(null),[paused,setPaused]=useState(false);
 const [pendingConditionChange,setPendingConditionChange]=useState<(()=>void)|null>(null);
 const [candidateQuery,setCandidateQuery]=useState(''),[candidateMatches,setCandidateMatches]=useState<GrowthItem[]>([]),[candidateSearching,setCandidateSearching]=useState(false);
 const [resultMarket,setResultMarket]=useState('');
 const needsAnalysis=!equipmentResultMatchesDraft(result,choice,market,resultMarket)||!!result&&Math.abs((result.options.hit?.externalHitPercent??0)-hitBonus)>1e-7;
 const [character,setCharacter]=useState<Character|null>(()=>availableEquipmentCharacters(1,'alliance').find(item=>item.id==='human-1-female')??null);
 const [loadingCharacter,setLoadingCharacter]=useState<Character|null>(null);
 const [characterSpec,setCharacterSpec]=useState<string|null>(null);
 const [hydratedKey,setHydratedKey]=useState('');
 const contextKey=`${market}:${locale}`;
 const controls=useRef<HTMLDivElement>(null),workspace=useRef<HTMLDivElement>(null),candidatePanel=useRef<HTMLElement>(null),candidateList=useRef<HTMLDivElement>(null),candidateSpacer=useRef<HTMLDivElement>(null);
 const transfer=useRef<AbortController|null>(null);
 const skipCandidateEntrance=useRef(false);
 useEffect(()=>()=>transfer.current?.abort(),[]);
 const requestId=useRef(0),controller=useRef<AbortController|null>(null);
 const preparedCharacter=useRef<Character|null>(null);
 const primeCharacter=(next:Character|null,nextSpec=choice.spec)=>{if(!next)return;const action=resolveCharacterAction(next,nextSpec);for(const src of new Set(action?[action.sheet]:[next.sheet,next.inkSheet])){const image=new Image();image.src=src;}};
 useEffect(()=>{const faction=classifyMarket({id:market,label:'',faction:'alliance'}).faction;preparedCharacter.current=choice.classId?pickEquipmentCharacter(choice.classId,faction):null;primeCharacter(preparedCharacter.current);},[choice.classId,choice.spec,market]);

 useEffect(()=>{let active=true;initialPreferences().then(p=>{if(active){setMarket(equipmentMarketId(new URLSearchParams(location.search).get('market')||rememberedMarket()||`${p.region}-house-110`));setReady(true);}});return()=>{active=false;controller.current?.abort();};},[]);
 // Hydrate only after market preferences resolve, and never save the previous context into a new one.
 useLayoutEffect(()=>{
  if(!ready)return;
  controller.current?.abort();requestId.current++;setBusy(false);setError('');setInfo(null);
  const saved=equipmentSessions.read(market,locale);
  if(!saved)setHitBonuses({racial:'0',talent:'0'});
  if(saved){
   setHitBonuses(saved.hitBonuses??{racial:'0',talent:'0'});
   const restored=restoreEquipmentEncounter(saved.choice,saved.result),keepResult=saved.result&&isAutomaticEquipmentResult(saved.result,equipmentResultChoice(saved.result));
   setChoice(restored);
   if(saved.result?.classEligibilityVersion===3&&(keepResult||saved.hitBonuses&&Math.abs((saved.result.options.hit?.externalHitPercent??0)-(Number(saved.hitBonuses.racial)+Number(saved.hitBonuses.talent)))<1e-7)){setResult(saved.result);setResultMarket(saved.resultMarket??saved.market);setSlot(saved.slot);setLocks(saved.locks);setPaused(saved.paused);setCharacter(saved.character?availableEquipmentCharacters(saved.character.classId).find(item=>item.id===saved.character!.id)??null:null);setCharacterSpec(saved.characterSpec);}
  }
  setHydratedKey(contextKey);
 },[ready,market,locale]);
 useEffect(()=>{
  if(!ready||busy||hydratedKey!==contextKey)return;
  equipmentSessions.write({market,locale,choice,hitSettings,hitBonuses,result,resultMarket:resultMarket||market,buyable:false,budget:'',slot,locks,paused,character:character?{id:character.id,classId:character.classId}:null,characterSpec});
 },[ready,busy,hydratedKey,contextKey,market,locale,choice,hitSettings,hitBonuses,result,resultMarket,slot,locks,paused,character,characterSpec]);
 const reset=()=>{transfer.current?.abort();controller.current?.abort();requestId.current++;setBusy(false);setError('');};
 const changeCondition=(action:()=>void)=>{
  if(Object.keys(locks).length){setPendingConditionChange(()=>action);return;}
  action();
 };
 const confirmConditionChange=()=>{
  const action=pendingConditionChange;
  setPendingConditionChange(null);
  setLocks({});
  action?.();
 };
 const generate=async(nextLocks=locks,reroll=false)=>{
  if(!equipmentChoiceReady(choice)){setError('請先輸入 1–60 級，並依序選擇職業、天賦與冒險方向。');return;}
  if(reroll)transfer.current?.abort();
  let nextCharacter=character;
  if(reroll||character?.classId!==choice.classId){
   const faction=classifyMarket({id:market,label:'',faction:'alliance'}).faction,pool=availableEquipmentCharacters(choice.classId!,faction);
   const prepared=preparedCharacter.current;
   nextCharacter=prepared&&pool.some(item=>item.id===prepared.id)?prepared:pickEquipmentCharacter(choice.classId!,faction);
   preparedCharacter.current=pickEquipmentCharacter(choice.classId!,faction);primeCharacter(preparedCharacter.current);
  }
  setLoadingCharacter(nextCharacter);
  controller.current?.abort();const abort=new AbortController();controller.current=abort;const id=++requestId.current;setBusy(true);setError('');
  const effectiveLocks=nextLocks;
  const params=new URLSearchParams({market,locale,class:String(choice.classId),level:choice.level,minLevel:'1',spec:choice.spec!,purpose:choice.purpose!,buyable:'0',locks:JSON.stringify(effectiveLocks)});
  if(hitSettings.targetDifference!==''&&choice.purpose==='dungeon')params.set('targetDiff',hitSettings.targetDifference);
  if(hitBonus>0)params.set('hitBonus',String(hitBonus));
  try{const response=await fetch(`/api/equipment?${params}`,{signal:abort.signal});const data=await response.json();if(!response.ok)throw Error(data.error);if(id!==requestId.current)return;setResult(carrySearchedCandidates(data,result));setResultMarket(market);setCharacter(nextCharacter);setCharacterSpec(choice.spec!);setLocks(Object.fromEntries(Object.entries(effectiveLocks).filter(([s,i])=>data.selected[s]?.id===i)));}
  catch(e){if(!abort.signal.aborted)setError(e instanceof Error?e.message:'配裝失敗，請重試。');}finally{if(id===requestId.current)setBusy(false);}
 };
 const submit=(event:FormEvent)=>{event.preventDefault();void generate(locks,true);};
 const current=classifyMarket({id:market,label:'',faction:'alliance'}),selected=result?.selected[slot],candidates=result?.candidates[slot]??[];
 useEffect(()=>{setCandidateQuery('');setCandidateMatches([]);},[slot,result?.catalogAt,resultMarket]);
 useEffect(()=>{
  const query=candidateQuery.trim();if(!result||query.length<2){setCandidateMatches([]);setCandidateSearching(false);return;}
  const term=query.toLocaleLowerCase();
  const listed=(result.candidates[slot]??[]).filter(item=>item.name.toLocaleLowerCase().includes(term)||item.english.toLocaleLowerCase().includes(term)).slice(0,8);
  setCandidateMatches(listed);
  const abort=new AbortController();setCandidateSearching(true);
  const timer=setTimeout(async()=>{
   const params=new URLSearchParams({q:query,slot,market:resultMarket||market,locale,class:String(result.options.classId),level:String(result.options.level),spec:result.options.spec,purpose:result.options.purpose});
   try{const response=await fetch(`/api/equipment/search?${params}`,{signal:abort.signal});if(!response.ok)throw Error();const data=await response.json() as {items:GrowthItem[]};if(!abort.signal.aborted)setCandidateMatches([...listed,...data.items.filter(item=>!listed.some(existing=>existing.id===item.id))].slice(0,8));}
   catch{if(!abort.signal.aborted)setCandidateMatches(listed);}
   finally{if(!abort.signal.aborted)setCandidateSearching(false);}
  },180);
  return()=>{clearTimeout(timer);abort.abort();};
 },[candidateQuery,slot,result,market,resultMarket,locale]);
 const showListedCandidate=(itemId:number)=>{
  setCandidateQuery('');setCandidateMatches([]);
  const list=candidateList.current,card=list?.querySelector<HTMLElement>(`[data-candidate-id="${itemId}"]`);if(!list||!card)return;
  if(matchMedia('(max-width:950px)').matches)card.scrollIntoView({behavior:'smooth',block:'center'});
  else list.scrollTo({top:list.scrollTop+card.getBoundingClientRect().top-list.getBoundingClientRect().top-(list.clientHeight-card.clientHeight)/2,behavior:'smooth'});
 };
 const addCandidate=(item:GrowthItem)=>{
  if(!result)return;
  const trial=equipmentSwapSelection(result.selected,slot,item,result.options.faction);
  if(!trial){setError('這件裝備與目前配裝不相容，請先調整衝突的裝備。');return;}
  const score=equipmentSetScore(trial,result.weights,result.options);
  skipCandidateEntrance.current=true;
  setResult(previous=>{if(!previous)return previous;const scores={...previous.candidateScores[slot],[item.id]:score};return {...previous,manualCandidates:{...previous.manualCandidates,[slot]:[item,...(previous.manualCandidates?.[slot]??[]).filter(candidate=>candidate.id!==item.id)]},candidates:{...previous.candidates,[slot]:orderEquipmentCandidates([item,...(previous.candidates[slot]??[]).filter(candidate=>candidate.id!==item.id)],scores,[item,...(previous.manualCandidates?.[slot]??[])])},candidateScores:{...previous.candidateScores,[slot]:scores},prices:{...previous.prices,[item.id]:previous.prices[item.id]??0}};});
  setCandidateQuery('');setCandidateMatches([]);setError('');
 };
 const candidateAnimationKey=`${slot}:${candidates.map(item=>`${item.id}:${result?.candidateScores[slot]?.[item.id]??0}`).join(',')}`;
 // Resolve the same localized item identity used by the item dialog, including unlisted gear.
 const visibleIds=[...new Set([...Object.values(result?.selected??{}),...candidates].map(item=>item.id))].sort((a,b)=>a-b).join(',');
 useEffect(()=>{
  if(!visibleIds)return;let active=true;const ids=visibleIds.split(',').map(Number);let next=0;
  void Promise.all(Array.from({length:4},async()=>{while(active&&next<ids.length){const id=ids[next++];try{
   const detail=await itemDetails.get(id,locale);if(!active||!detail.name)continue;
   setResult(previous=>{if(!previous)return previous;const rename=(item:GrowthItem)=>item.id===id?{...item,name:detail.name}:item;
    return {...previous,selected:Object.fromEntries(Object.entries(previous.selected).map(([slot,item])=>[slot,rename(item)])),candidates:Object.fromEntries(Object.entries(previous.candidates).map(([slot,items])=>[slot,items.map(rename)])),manualCandidates:previous.manualCandidates&&Object.fromEntries(Object.entries(previous.manualCandidates).map(([slot,items])=>[slot,items.map(rename)])),benefits:{...previous.benefits,metrics:previous.benefits.metrics.map(metric=>({...metric,from:metric.from.map(source=>source.itemId===id?{...source,name:detail.name}:source)}))}};
   });
  }catch{/* Keep the recorded name when translation is unavailable. */}}}));
  return()=>{active=false;};
 },[visibleIds,locale,result?.options]);
 const changeMarket=(id:string)=>{if(id===market)return;reset();setMarket(id);rememberMarket(id);history.replaceState(null,'',`/equipment?market=${encodeURIComponent(id)}`);};
 const pick=async(item:GrowthItem,source:HTMLElement)=>{
  if(busy||!result||item.id===result.selected[slot]?.id)return;
  const updated=applyEquipmentSwap(result,slot,item.id,locks);if(!updated){setError('這件裝備目前無法替換，請重新分析或選擇其他候選。');return;}
  const target=workspace.current?.querySelector<HTMLElement>(`[data-equipment-slot="${slot}"] .eq-slot-icon`);
  const origin=source.closest('.eq-candidate')?.querySelector<HTMLElement>('.eq-art')??source;
  transfer.current?.abort();const abort=new AbortController();transfer.current=abort;
  const animation=target?animateEquipmentTransfer(origin,target,item.icon,abort.signal):Promise.resolve();
  setResult(updated.result);setLocks(updated.locks);setError('');
  await animation;
 };
 const toggleLock=(s:GrowthSlot)=>{const next={...locks};if(next[s])delete next[s];else if(result?.selected[s])next[s]=result.selected[s]!.id;setLocks(next);};
 useLayoutEffect(()=>{
  if(candidateSpacer.current)candidateSpacer.current.style.height='0px';
  candidateList.current?.scrollTo({top:0,behavior:'instant'});
 },[slot]);
 useLayoutEffect(()=>{
  if(skipCandidateEntrance.current){skipCandidateEntrance.current=false;return;}
  if(busy||!result||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const cards=candidateList.current?.querySelectorAll<HTMLElement>('.eq-candidate, .eq-placeholder')??[];
  const animations=Array.from(cards,(card,index)=>card.animate([
   {opacity:0,transform:'translateY(20px)'},
   {opacity:1,transform:'translateY(0)'}
  ],{duration:340,delay:Math.min(index,5)*20,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'}));
  return()=>animations.forEach(animation=>animation.cancel());
 },[candidateAnimationKey,busy]);
 useLayoutEffect(()=>{if(busy)candidateList.current?.scrollTo({top:0,behavior:'instant'});},[busy]);
 const selectSlot=(next:GrowthSlot)=>{
  if(candidateSpacer.current)candidateSpacer.current.style.height='0px';
  candidateList.current?.scrollTo({top:0,behavior:'instant'});
  setSlot(next);
  if(matchMedia('(max-width:950px)').matches)requestAnimationFrame(()=>{
   const panel=candidatePanel.current;if(!panel)return;
   const headerBottom=document.querySelector('header')?.getBoundingClientRect().bottom??0;
   window.scrollTo({top:Math.max(0,window.scrollY+panel.getBoundingClientRect().top-Math.max(0,headerBottom)-12),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
 };
 const renderSlot=(s:typeof growthSlots[number])=>{const item=result?.selected[s.id],cosmetic=['shirt','tabard'].includes(s.id),blocked=s.id==='offhand'&&result?.selected.mainhand?.inventory===17;return <div className={`eq-slot-wrap ${slot===s.id?'is-active':''}`} key={s.id} data-equipment-slot={s.id} data-locked={!!locks[s.id]}><EquipmentSlotTooltip item={item} context={result?.options}><button type="button" className="eq-slot" aria-pressed={slot===s.id} onClick={()=>selectSlot(s.id)}><span className="eq-slot-icon">{item?<Artwork key={item.id} item={item}/>:<span className="eq-empty"><Shield size={21}/></span>}</span><span className="eq-slot-text"><small>{s.name}</small><strong style={{color:item?quality[item.quality]:undefined}}>{item?item.name:cosmetic?'外觀欄位':blocked?'雙手武器佔用':result?'無符合裝備':'等待推薦'}</strong>{item&&<em>需求等級 {item.requiredLevel}{result?.prices[item.id]>0?' · 拍賣可購':''}</em>}</span></button></EquipmentSlotTooltip>{item&&<button className="eq-lock" type="button" disabled={busy} aria-label={`${locks[s.id]?'解除鎖定':'鎖定'}${s.name}`} aria-pressed={!!locks[s.id]} onClick={()=>toggleLock(s.id)}><span className="eq-lock-icons" aria-hidden="true"><Unlock className="eq-lock-open-icon" size={13}/><LockKeyhole className="eq-lock-closed-icon" size={13}/></span></button>}</div>;};
 return <div className="sky-home eq-page"><SiteHeader active="equipment" marketId={market} onRegionChange={region=>changeMarket(switchRegion([],current,region).id)}/><main className="eq-main">
 <header className="eq-intro"><div><h1>下一場冒險，從配裝開始。</h1><p>選擇你的戰鬥方向，找到現在能穿的一套裝備。</p></div><span className="eq-beta"><Sparkles size={14}/> 配裝推薦</span></header>
 <div ref={controls}><EquipmentControls key={hydratedKey||'initial'} value={choice} onChange={next=>changeCondition(()=>{reset();setChoice(next);})} hitBonuses={hitBonuses} onHitBonusesChange={next=>changeCondition(()=>setHitBonuses(next))} onBeginConditionEdit={changeCondition} current={current} onMarketChange={changeMarket} onGenerate={submit} busy={busy} needsAnalysis={needsAnalysis} ready={ready&&hydratedKey===contextKey}/></div>
 {pendingConditionChange&&<div className="eq-unlock-dialog-backdrop"><div className="eq-unlock-dialog" role="alertdialog" aria-modal="true" aria-labelledby="eq-unlock-title" aria-describedby="eq-unlock-description"><h2 id="eq-unlock-title">目前有鎖定的裝備</h2><p id="eq-unlock-description">修改配裝條件前，要解除所有裝備鎖定嗎？</p><div><button type="button" onClick={()=>setPendingConditionChange(null)}>取消</button><button type="button" onClick={confirmConditionChange} autoFocus>確定，全部解鎖</button></div></div></div>}
 <EquipmentContextBadge choice={choice} controls={controls} workspace={workspace}/>

 {error&&<div className="eq-error" role="alert">{error}<button onClick={()=>void generate()}>重新嘗試</button></div>}
 <div ref={workspace} className="eq-workspace" data-has-result={!!result} aria-busy={busy}><section className="eq-character-panel"><div className="eq-panel-title"><span className="eq-character-level">總分</span>{result&&<strong className="eq-header-score" aria-label={`整套評分 ${result.score.toFixed(1)}`} title="整套評分">{result.score.toFixed(1)}</strong>}</div>
 <div className="eq-paperdoll"><div className="eq-slots eq-left">{growthSlots.filter(s=>s.side==='left').map(renderSlot)}</div><EquipmentCharacter character={busy?loadingCharacter??character:character} busy={busy} spec={busy?choice.spec:characterSpec}/><div className="eq-slots eq-right">{growthSlots.filter(s=>s.side==='right').map(renderSlot)}</div><div className="eq-weapons">{growthSlots.filter(s=>s.side==='bottom').map(renderSlot)}</div></div>
 {!result&&<p className="eq-hint">選好條件，產生你的第一套配裝。點部位可比較候選裝備。</p>}
 </section>
 {result&&<div className="eq-analysis-panel">{busy?<section className="eq-analysis eq-analysis-skeleton" aria-label="正在更新命中與裝備收益" role="status"><header><h2>命中與裝備收益</h2></header><div className="eq-hit-summary"><span className="eq-skeleton-block eq-analysis-skeleton-hit"/></div><p className="eq-hit-summary-note"><span className="eq-skeleton-block eq-analysis-skeleton-note"/></p><div className="eq-benefit-grid">{Array.from({length:8},(_,index)=><div className="eq-analysis-skeleton-metric" key={index}><span className="eq-skeleton-block eq-analysis-skeleton-name"/><span className="eq-skeleton-block eq-analysis-skeleton-value"/></div>)}</div><span className="eq-skeleton-block eq-analysis-skeleton-footer"/></section>:<EquipmentAnalysis result={result} onInspect={id=>{const item=Object.values(result.selected).find(i=>i.id===id);if(item)setInfo(asListing(item));}}/>}{!busy&&<Support place="gear"/>}</div>}
 <aside ref={candidatePanel} className="eq-candidates"><div className="eq-candidate-heading"><h2>{growthSlots.find(s=>s.id===slot)?.name}候選裝備</h2></div>
 {result&&!busy&&<div className="eq-candidate-search"><div className="eq-candidate-search-field"><input type="search" value={candidateQuery} onChange={event=>setCandidateQuery(event.target.value)} placeholder={`輸入物品名稱 找你指定的${growthSlots.find(part=>part.id===slot)?.name??''}`} aria-label="搜尋目前部位的裝備" autoComplete="off"/>{candidateQuery&&<button type="button" className="eq-candidate-search-clear" aria-label="清除裝備搜尋" onClick={()=>{setCandidateQuery('');setCandidateMatches([]);}}><X size={14}/></button>}</div>{candidateQuery.trim().length>=2&&<div className="eq-candidate-search-results" role="listbox" aria-label="裝備搜尋結果">{candidateMatches.length?candidateMatches.map(item=>{const listed=!!candidates.some(candidate=>candidate.id===item.id);return <button type="button" role="option" aria-selected={false} key={item.id} onClick={()=>listed?showListedCandidate(item.id):addCandidate(item)}><span style={{color:quality[item.quality]??quality[1]}}>{item.name}</span>{listed&&<small>已在清單 · 點擊查看</small>}</button>;}):<p>{candidateSearching?'搜尋中…':'沒有符合目前條件的裝備'}</p>}</div>}<p className="eq-candidate-score-note">估分只計入常駐屬性；觸發與使用效果尚未計分。</p></div>}
 <div ref={candidateList} className="eq-candidate-list" aria-busy={busy}>{busy?<EquipmentCandidateSkeleton count={Math.min(4,Math.max(3,candidates.length))}/>:!result?<div className="eq-placeholder"><Shield size={36}/><h3>為你的下一步做好準備</h3><p>每個部位都有不同的選擇，先從你的冒險方向開始。</p></div>:candidates.length===0?<div className="eq-placeholder"><Info size={25}/><h3>這個部位沒有符合裝備</h3><p>{['shirt','tabard'].includes(slot)?'襯衣與外袍保留為外觀欄位，不參與數值推薦。':'只推薦已確認來源的裝備。可試著放寬預算或可購買條件；雙手武器會佔用副手。'}</p></div>:candidates.map(item=><article className={`eq-candidate ${item.id===selected?.id?'is-selected':''} ${result?.manualCandidates?.[slot]?.some(manual=>manual.id===item.id)?'is-search-added':''}`} key={item.id} data-candidate-id={item.id}><button type="button" className="eq-candidate-open" aria-label={`查看${item.name}的屬性與來源`} onClick={()=>setInfo(asListing(item))}/><div className="eq-candidate-top"><Artwork item={item}/><div><strong className="eq-item-name" style={{color:quality[item.quality]}}>{item.name}</strong><small>需求 {item.requiredLevel} 級 · 替換後整套估分 {(result!.candidateScores[slot]?.[item.id]??result!.score).toFixed(1)}</small></div><button type="button" className="eq-swap" disabled={busy||item.id===selected?.id} aria-label={item.id===selected?.id?`${item.name}目前已裝備`:`換上${item.name}至${growthSlots.find(s=>s.id===slot)?.name}`} title={item.id===selected?.id?'目前已裝備':'換上此裝備'} onClick={event=>{event.stopPropagation();void pick(item,event.currentTarget);}}><span className="eq-swap-arrows" aria-hidden="true"><ArrowLeftRight className="eq-swap-arrow-left" size={18}/><ArrowLeftRight className="eq-swap-arrow-right" size={18}/></span></button></div><p>{[...equipmentStatText(item),...equipmentRelicAssessment(item,result!.options).effects].slice(0,4).join(' · ')||'以武器傷害／護甲評分'}</p>{result!.prices[item.id]>0&&<div className="eq-candidate-price"><Price value={result!.prices[item.id]}/><Link href={auctionLink(resultMarket||market,item.name)}>看拍賣 <ArrowUpRight size={12}/></Link></div>}<p className="eq-source">{item.routes.slice(0,2).map(r=>`${r.kind==='dungeon'?'副本':r.kind==='quest'?'任務':r.kind==='craft'?'製作':r.kind==='reputation'?'聲望':'來源'}：${r.name}${r.kind==='reputation'&&r.detail?` · ${r.detail}`:''}${r.reference?'（參考）':''}`).join('／')||'取得來源尚未收錄'}{item.rep?' · 另有聲望門檻':''}</p></article>)}<div ref={candidateSpacer} className="eq-candidate-scroll-space" aria-hidden="true"/></div></aside></div>
 {result?.warnings.map(w=><p role="status" className="eq-error" key={w}>{w}</p>)}
 <footer className="eq-method"><Info size={17}/><div><strong>推薦依據：以目前資料中可確認取得來源的裝備為範圍，依選擇方向加權評分，並檢查整套裝備相容性。</strong><p>支援九職業與各職業三種天賦方向、副本與戰場。依目前等級、陣營、裝備限制、雙手／雙持及唯一物品規則篩選；戰士狂怒 20 級前採單手搭盾，盜賊與獵人分別於 10／20 級後納入雙持。命中依目標與武器技能估算；種族與天賦命中可手動填入，系統不自動推定；尚未模擬套裝加成、觸發效果或戰鬥循環，因此不是 DPS 模擬或絕對最佳配裝。技能、任務、聲望及副本取得條件仍需於遊戲內確認。</p>{result&&<details><summary>查看本次評分權重</summary><p>{Object.entries(result.weights).map(([id,v])=>`${id==='dps'?'主手每秒傷害':id==='rangedDps'?'遠程每秒傷害':id==='armor'?'護甲':growthStats[Number(id)]??id} × ${v}`).join(' · ')}；副手武器傷害採主手權重的一半，獵人另計遠程傷害權重，其他職業遠程欄只計屬性。</p></details>}</div></footer>
 <ItemInfoDialog marketId={resultMarket||market} item={info} onClose={()=>setInfo(null)} onViewMarket={item=>{location.href=auctionLink(resultMarket||market,item.name);}}/>
 </main></div>;
}
