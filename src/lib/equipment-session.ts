import type {EquipmentChoice} from './equipment-choice';
import type {EquipmentResult} from './equipment-recommender';
import type {GrowthSlot} from './growth';
import {growthSlots} from './growth';
import {equipmentClass,equipmentSpec} from './equipment-classes';
import type {Locale} from './locales';
import type {HitSettings} from './equipment-hit-presets';
export type EquipmentSession={market:string;locale:Locale;choice:EquipmentChoice;hitSettings:HitSettings;hitBonuses?:{racial:string;talent:string};result:EquipmentResult|null;resultMarket?:string;buyable:boolean;budget:string;slot:GrowthSlot;locks:Partial<Record<GrowthSlot,number>>;paused:boolean;character:{id:string;classId:number}|null;characterSpec:string|null};
type Storage=Pick<globalThis.Storage,'getItem'|'setItem'>;
const STORAGE_KEY='wow-equipment-sessions-v1',LIMIT=4;
const record=(value:unknown):value is Record<string,any>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const validSlot=(slot:string)=>growthSlots.some(s=>s.id===slot);
const finite=(value:unknown)=>typeof value==='number'&&Number.isFinite(value);
const strings=(value:unknown)=>Array.isArray(value)&&value.every(item=>typeof item==='string');
const numbers=(value:unknown)=>record(value)&&Object.values(value).every(finite);
function validItem(value:any){return record(value)&&Number.isSafeInteger(value.id)&&value.id>0&&['name','english','icon'].every(key=>typeof value[key]==='string')&&['quality','level','requiredLevel','classId','subclass','inventory','armor','dps'].every(key=>finite(value[key]))&&Array.isArray(value.stats)&&value.stats.every((s:any)=>Array.isArray(s)&&s.length===2&&s.every(finite))&&Array.isArray(value.effects)&&value.effects.every((s:any)=>typeof s==='string')&&Array.isArray(value.routes)&&value.routes.every((r:any)=>record(r)&&typeof r.name==='string'&&typeof r.kind==='string');}
function validResult(value:any){
 if(value===null)return true;
 if(!record(value)||!record(value.options)||!record(value.selected)||!record(value.candidates)||!record(value.candidateScores)||!record(value.prices)||!record(value.totals)||!record(value.weights)||!record(value.hit)||!record(value.benefits)||!Array.isArray(value.benefits.metrics)||!Array.isArray(value.benefits.notes)||!Array.isArray(value.benefits.sources)||!Array.isArray(value.warnings)||!record(value.sourceCounts)||!finite(value.score)||!finite(value.buyableCount)||!finite(value.totalPrice)||typeof value.catalogAt!=='string'||!(value.updatedAt===null||typeof value.updatedAt==='string'))return false;
 const options=value.options,classId=options.classId??1;
 if(!equipmentClass(classId)||!equipmentSpec(classId,options.spec)||!Number.isInteger(options.level)||options.level<1||options.level>60||!['dungeon','battleground'].includes(options.purpose))return false;
 if(!Object.entries(value.selected).every(([slot,item])=>validSlot(slot)&&validItem(item))||!Object.entries(value.candidates).every(([slot,items])=>validSlot(slot)&&Array.isArray(items)&&items.every(validItem)))return false;
 if(value.replacementPool!==undefined&&(!record(value.replacementPool)||!Object.entries(value.replacementPool).every(([slot,items])=>validSlot(slot)&&Array.isArray(items)&&items.every(validItem))))return false;
 if(value.manualCandidates!==undefined&&(!record(value.manualCandidates)||!Object.entries(value.manualCandidates).every(([slot,items])=>validSlot(slot)&&Array.isArray(items)&&items.every(validItem))))return false;
 if(!numbers(value.weights)||!numbers(value.totals)||!Object.values(value.prices).every(price=>price===null||finite(price))||!Object.entries(value.candidateScores).every(([slot,scores])=>validSlot(slot)&&numbers(scores)))return false;
 if(!strings(value.warnings)||!strings(value.benefits.notes)||!strings(value.benefits.sources)||!value.benefits.metrics.every((metric:any)=>record(metric)&&['id','label','unit'].every(key=>typeof metric[key]==='string')&&finite(metric.value)&&Array.isArray(metric.from)&&metric.from.every((source:any)=>record(source)&&typeof source.name==='string'&&typeof source.origin==='string'&&validSlot(source.slot)&&finite(source.value)&&Number.isSafeInteger(source.itemId))))return false;
 return ['gear','external','targetLevel','targetDifference','physicalTarget','spellTarget'].every(key=>finite(value.hit[key]))&&['target','whiteTarget','remaining','excess'].every(key=>value.hit[key]===null||finite(value.hit[key]))&&['reached','short','not-applicable'].includes(value.hit.status)&&['none','physical','ranged','spell'].includes(value.hit.kind)&&strings(value.hit.notes)&&(value.hit.status!=='short'||finite(value.hit.remaining));
}
function validSession(value:any):value is EquipmentSession{
 if(!record(value)||!/^((tw|us|eu|kr)-house-\d+)$/.test(value.market)||!['zh-TW','en','ko'].includes(value.locale)||!record(value.choice)||!record(value.hitSettings)||!record(value.locks))return false;
 if(value.resultMarket!==undefined&&(typeof value.resultMarket!=='string'||!/^((tw|us|eu|kr)-house-\d+)$/.test(value.resultMarket)))return false;
 const c=value.choice;
 if(![undefined,null,'raid','normal'].includes(c.encounter))return false;
 if(typeof c.level!=='string'||!(c.level===''||/^(?:[1-9]|[1-5][0-9]|60)$/.test(c.level))||!(c.classId===null||equipmentClass(c.classId))||!(c.spec===null||c.classId&&equipmentSpec(c.classId,c.spec))||![null,'dungeon','battleground'].includes(c.purpose))return false;
 if(!['targetDifference','weaponSkill','externalHit','targetPercent'].every(key=>typeof value.hitSettings[key]==='string'&&value.hitSettings[key].length<=32)||typeof value.buyable!=='boolean'||typeof value.paused!=='boolean'||typeof value.budget!=='string'||value.budget.length>32||!validSlot(value.slot)||!(value.characterSpec===null||typeof value.characterSpec==='string'))return false;
 if(value.hitBonuses!==undefined&&(!record(value.hitBonuses)||!['racial','talent'].every(key=>typeof value.hitBonuses[key]==='string'&&/^(?:[0-9]|10)(?:\.[0-9]{0,2})?$/.test(value.hitBonuses[key]))))return false;
 if(!(value.character===null||record(value.character)&&typeof value.character.id==='string'&&equipmentClass(value.character.classId)))return false;
 return Object.entries(value.locks).every(([slot,id])=>validSlot(slot)&&Number.isSafeInteger(id)&&Number(id)>0)&&validResult(value.result);
}
/** Tab-local public results. Memory also preserves navigation when browser storage is unavailable. */
export function createEquipmentSessionCache(storage:()=>Storage|undefined){
 const memory=new Map<string,EquipmentSession>();let loaded=false;
 const key=(market:string,locale:Locale)=>`${market}:${locale}`;
 const put=(value:EquipmentSession)=>{const id=key(value.market,value.locale);memory.delete(id);memory.set(id,value);while(memory.size>LIMIT)memory.delete(memory.keys().next().value!);};
 const load=()=>{if(loaded)return;loaded=true;try{const raw=storage()?.getItem(STORAGE_KEY);if(!raw||raw.length>8_000_000)return;const data=JSON.parse(raw);if(data?.version!==1||!Array.isArray(data.entries))return;for(const value of data.entries.slice(-LIMIT))if(validSession(value))put(value);}catch{/* Missing/corrupt/blocked storage leaves a usable in-memory session. */}};
 return {
  read(market:string,locale:Locale){load();const value=memory.get(key(market,locale));if(value)put(value);return value;},
  write(value:EquipmentSession){load();put(value);const entries=[...memory.values()];while(entries.length){try{const target=storage();if(!target)return;target.setItem(STORAGE_KEY,JSON.stringify({version:1,entries}));return;}catch{entries.shift();}}},
 };
}
export const equipmentSessions=createEquipmentSessionCache(()=>typeof window==='undefined'?undefined:window.sessionStorage);
