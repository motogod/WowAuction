import rules from '../data/equipment-relic-rules.json';
import type {GrowthItem} from './growth';
export type SpecializationContext={classId?:number;spec:string};
const parsed=rules.rules.map(rule=>({...rule,match:new RegExp(rule.pattern,'i')}));
const memo=new WeakMap<GrowthItem,Map<string,ReturnType<typeof assess>>>();
function assess(item:GrowthItem,context:SpecializationContext){
 if(item.classId!==4||item.inventory!==28||({7:2,8:11,9:7} as Record<number,number>)[item.subclass]!==context.classId)return {score:0,effects:[] as string[]};
 let score=0;const effects:string[]=[];
 for(const effect of new Set(item.effects))for(const rule of parsed){
  const affinity=(rule.affinity as Record<string,number|undefined>)[context.spec];
  if(rule.classId!==context.classId||!affinity)continue;
  const clean=effect.replace(/\|c[0-9a-f]{8}|\|r/gi,'').replace(/^(?:Equip|裝備)[:：]\s*/i,'').trim(),match=rule.match.exec(clean);if(!match)continue;
  const numbers=match.slice(1).map(Number).filter(Number.isFinite),magnitude=numbers.at(-1)??0;
  score=Math.max(score,affinity+Math.min(20,magnitude*rule.scale));effects.push(clean.replace(rule.match,rule.label));break;
 }
 return {score,effects};
}
export function equipmentRelicAssessment(item:GrowthItem,context:SpecializationContext){
 const key=`${context.classId}:${context.spec}`;let cache=memo.get(item);if(!cache){cache=new Map();memo.set(item,cache);}let value=cache.get(key);if(!value){value=assess(item,context);cache.set(key,value);}return value;
}
/** Mixed-school profiles share one unit of weight rather than counting every school as universal spell power. */
export function specializationSchoolWeights(context:SpecializationContext):Record<number,number>{
 const profiles:Record<number,Record<string,number[]>>={2:{retribution:[84],'paladin-protection':[84]},5:{shadow:[88]},7:{elemental:[86],enhancement:[85,86]},8:{arcane:[89],fire:[85],frost:[87]},9:{affliction:[88],demonology:[85,88],destruction:[85,88]},11:{balance:[86,89]}};
 const ids=profiles[context.classId??0]?.[context.spec]??[],scale=context.spec==='enhancement'?.3:1;
 return Object.fromEntries(ids.map(id=>[id,scale/ids.length]));
}
