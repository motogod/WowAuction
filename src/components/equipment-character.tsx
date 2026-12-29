'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import {Shield} from 'lucide-react';
import type {EquipmentCharacter as Character} from '@/lib/equipment-characters';
import {equipmentClass} from '@/lib/equipment-classes';
import {resolveCharacterAction} from '@/lib/equipment-character-actions';
import {characterFit} from '@/lib/equipment-character-fit';
/**
 * Static character art. Walk sheets show their first pose; warriors with a spec show that spec's final action pose
 * (axe ready, twin blades, shield raised). While a build is generated, the first pose is shown as an ink sketch.
 */
export function EquipmentCharacter({character,busy,spec}:{character:Character|null;busy:boolean;spec?:string|null}){
 const action=resolveCharacterAction(character,spec),sheet=action?.sheet??character?.sheet,inkSheet=action?.sheet??character?.inkSheet;
 const [loaded,setLoaded]=useState(''),[failed,setFailed]=useState('');
 const key=character?`${sheet}:${inkSheet}`:'';
 useEffect(()=>{if(!character)return;let active=true;void Promise.all([...new Set([sheet!,inkSheet!])].map(src=>new Promise<void>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve();image.onerror=()=>reject(Error('image'));image.src=src;}))).then(()=>{if(active)setLoaded(key);}).catch(()=>{if(active)setFailed(key);});return()=>{active=false;};},[key,character,sheet,inkSheet]);
 const finalFrame=action?action.cues.length-1:0,frame=busy?0:finalFrame;
 const label=character?`${character.raceName}・${character.gender==='male'?'男':'女'}${equipmentClass(character.classId)?.name??''}`:'職業示意角色';
 const style=character?{'--eq-character-color':`url("${sheet}")`,'--eq-character-ink':`url("${inkSheet}")`,'--eq-character-row':character.gender==='male'?0:1,'--eq-action-x':`${frame/finalFrame*100||0}%`,'--eq-action-aspect':action?.aspect??2/3,'--eq-comic-tint':equipmentClass(character.classId)?.color??'#c79c6e',...characterFit(sheet!,character.gender)} as CSSProperties:undefined;
 return <figure className="eq-character eq-comic" style={style}><ComicInkFilter/><div className="eq-aura" aria-hidden="true"/>{character&&loaded===key?<div className={`eq-warrior ${action?'eq-character-action':character.layout==='paired4'?'eq-character-paired':''}`} data-class={character.classId} data-action-frame={action?frame:undefined} role="img" aria-label={`${label}，${busy?'黑白手繪靜態插畫':'彩色漫畫靜態插畫'}，${busy?'固定姿勢':action?action.finalPose:character.classId===1?'持武器待機':'站姿'}`}><div className="eq-ground" aria-hidden="true"/><span className="eq-walk-sheet eq-walk-color" aria-hidden="true"/><span className="eq-walk-sheet eq-walk-ink" aria-hidden="true"/></div>:<div className="eq-character-loading" role="status"><Shield size={36}/><span>{failed===key?'角色圖片暫時無法載入':character?'角色準備中…':'此職業角色素材準備中'}</span></div>}<figcaption><span className={busy?'eq-character-busy-label':undefined}>{busy?'正在整理你的推薦配裝…':label}</span>AI 製作角色插畫</figcaption></figure>;
}
/** Comic-cover inking: bold silhouette outline plus soft cel-shaded color bands, applied over the existing sprite art. */
function ComicInkFilter(){
 const cel='0 .08 .22 .4 .58 .76 .9 1';
 return <svg className="eq-comic-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="eq-comic-ink" x="-4%" y="-3%" width="108%" height="106%" colorInterpolationFilters="sRGB">
  <feColorMatrix in="SourceGraphic" type="saturate" values="1.3" result="vivid"/>
  <feComponentTransfer in="vivid" result="banded"><feFuncR type="discrete" tableValues={cel}/><feFuncG type="discrete" tableValues={cel}/><feFuncB type="discrete" tableValues={cel}/></feComponentTransfer>
  <feComposite in="banded" in2="vivid" operator="arithmetic" k2=".55" k3=".45" result="paint"/>
  <feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="grown"/>
  <feFlood floodColor="#0d0907"/><feComposite in2="grown" operator="in" result="outline"/>
  <feMerge><feMergeNode in="outline"/><feMergeNode in="paint"/></feMerge>
 </filter></svg>;
}
