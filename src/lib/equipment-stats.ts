import rules from '../data/forever-stat-rules.json';
import type {GrowthItem,GrowthSlot} from './growth';
export type PercentStats={hit:number;crit:number;spellCrit:number;haste:number;expertise:number;dodge:number;parry:number;block:number};
export type NormalizedEquipment={flat:Record<number,number>;percent:PercentStats;hitOrigin:'效果文字百分比'|'等級數值換算';notes:string[]};
const ratingIds=new Set([13,14,15,16,17,18,19,20,21,28,29,30,31,32,36,37]);
const memo=new WeakMap<GrowthItem,NormalizedEquipment>();
const plain=(s:string)=>s.replace(/\|c[0-9a-f]{8}|\|r/gi,'').replace(/^(?:Equip|裝備|装备)[:：]\s*/i,'').trim();
/** Parse only unconditional, complete equip descriptions. Proc/use sentences are deliberately excluded. */
export function normalizeEquipment(item:GrowthItem):NormalizedEquipment{
 const cached=memo.get(item);if(cached)return cached;
 const raw:Record<number,number>={};for(const [id,n]of item.stats)if(Number.isFinite(n))raw[id]=Math.max(raw[id]??-Infinity,n);
 const flat=Object.fromEntries(Object.entries(raw).filter(([id])=>!ratingIds.has(Number(id)))) as Record<number,number>;
 const stated:Partial<PercentStats>={},effects:Record<number,number>={};
 for(const line of new Set(item.effects.map(plain))){
  if(/chance on hit|on use|use:|when |每當|有機率|有几率|使用[:：]/i.test(line))continue;
  const hit=line.match(/^Improves your chance to hit(?: with spells)? by (\d+(?:\.\d+)?)%\.?$/i)||line.match(/^(?:使你的|提高你的)(?:法術|法术)?命中(?:機率|几率)(?:提高)?\s*(\d+(?:\.\d+)?)%[。.]?$/);
  if(hit)stated.hit=Math.max(stated.hit??0,Number(hit[1]));
  const pct:[keyof PercentStats,RegExp][]=[['crit',/^Improves your chance to get a critical strike by (\d+(?:\.\d+)?)%\.?$/i],['spellCrit',/^Improves your chance to get a critical strike with spells by (\d+(?:\.\d+)?)%\.?$/i],['haste',/^Increases your attack speed by (\d+(?:\.\d+)?)%\.?$/i],['dodge',/^Increases your chance to dodge an attack by (\d+(?:\.\d+)?)%\.?$/i],['parry',/^Increases your chance to parry an attack by (\d+(?:\.\d+)?)%\.?$/i],['block',/^Increases your chance to block attacks with a shield by (\d+(?:\.\d+)?)%\.?$/i]];
  for(const [key,pattern]of pct){const match=line.match(pattern);if(match)stated[key]=Math.max(stated[key]??0,Number(match[1]));}
  const patterns:[number,RegExp][]=[[38,/^(?:Increases attack power by |\+)(\d+)(?: Attack Power)?\.?$/i],[39,/^Increases ranged attack power by (\d+)\.?$/i],[45,/^Increases damage and healing done by magical spells and effects by up to (\d+)\.?$/i],[41,/^Increases healing done by spells and effects by up to (\d+)\.?$/i],[43,/^Restores (\d+) mana per 5 sec\.?$/i],[46,/^Restores (\d+) health (?:per|every) 5 sec\.?$/i],[12,/^Increased Defense \+(\d+)\.?$/i],[48,/^Increases the block value of your shield by (\d+)\.?$/i]];
  for(const [id,pattern]of patterns){const match=line.match(pattern);if(match)effects[id]=(effects[id]??0)+Number(match[1]);}
  const school=line.match(/^Increases damage done by (Holy|Fire|Nature|Frost|Shadow|Arcane) spells and effects by up to (\d+(?:\.\d+)?)\.?$/i);if(school){const id=({holy:84,fire:85,nature:86,frost:87,shadow:88,arcane:89} as Record<string,number>)[school[1].toLowerCase()];effects[id]=Math.max(effects[id]??0,Number(school[2]));}
  const combined=line.match(/^Increases healing done by up to (\d+) and damage done by up to (\d+) for all magical spells and effects\.?$/i);if(combined){effects[41]=(effects[41]??0)+Number(combined[1]);effects[42]=(effects[42]??0)+Number(combined[2]);}
 }
 // A tooltip and structured stat for the same bonus are alternatives, not additional bonuses.
 for(const [id,n]of Object.entries(effects))flat[Number(id)]=n;
 const rate=rules.ratingPerPercent;
 const percent:PercentStats={hit:stated.hit??(raw[31]??Math.max(raw[16]??0,raw[17]??0,raw[18]??0))/rate.hit,crit:stated.crit??(raw[32]??Math.max(raw[19]??0,raw[20]??0))/rate.crit,spellCrit:stated.spellCrit??(raw[32]?0:(raw[21]??0)/rate.crit),haste:stated.haste??(raw[36]??Math.max(raw[28]??0,raw[29]??0,raw[30]??0))/rate.haste,expertise:(raw[37]??0)/rate.expertise,dodge:stated.dodge??(raw[13]??0)/rate.dodge,parry:stated.parry??(raw[14]??0)/rate.parry,block:stated.block??(raw[15]??0)/rate.block};
 const notes=Object.keys(raw).some(id=>Number(id)>=125&&Number(id)<=140)?['對特定怪物的條件屬性未納入一般收益']:[];
 const value={flat,percent,hitOrigin:stated.hit!==undefined?'效果文字百分比' as const:'等級數值換算' as const,notes};memo.set(item,value);return value;
}
export type EquipmentContribution={itemId:number;name:string;slot:GrowthSlot;value:number;origin:string};
export type EquipmentMetric={id:string;label:string;unit:string;value:number;estimated:boolean;from:EquipmentContribution[]};
export function equipmentBenefits(selected:Partial<Record<GrowthSlot,GrowthItem>>,classId:number,level:number){
 const metrics=new Map<string,EquipmentMetric>();
 const add=(id:string,label:string,unit:string,value:number,item:GrowthItem,slot:GrowthSlot,origin:string,estimated=false)=>{if(!value)return;const row=metrics.get(id)??{id,label,unit,value:0,estimated,from:[]};row.value+=value;row.from.push({itemId:item.id,name:item.name,slot,value,origin});metrics.set(id,row);};
 const mana=[2,3,5,7,8,9,11].includes(classId),apPerStrength=[1,2,7,11].includes(classId)?2:1;
 const critAgi=(rules.critPerAgilityAt60 as Record<string,number>)[classId]??0,critInt=(rules.critPerIntellectAt60 as Record<string,number>)[classId]??0;
 for(const [slot,item]of Object.entries(selected) as [GrowthSlot,GrowthItem][]){
  const {flat:f,percent:p,hitOrigin}=normalizeEquipment(item),str=f[4]??0,agi=f[3]??0;
  add('hit','裝備命中加成','%',p.hit,item,slot,hitOrigin);
  add('attackPower','近戰攻擊強度','',f[38]??0,item,slot,'裝備直接提供');add('attackPower','近戰攻擊強度','',str*apPerStrength,item,slot,'力量換算');
  if([3,4].includes(classId))add('attackPower','近戰攻擊強度','',agi,item,slot,'敏捷換算');
  add('rangedAttackPower','遠程攻擊強度','',f[39]??0,item,slot,'裝備直接提供');if([1,3,4].includes(classId))add('rangedAttackPower','遠程攻擊強度','',agi*2,item,slot,'敏捷換算');
  add('armor','護甲','',item.armor,item,slot,'裝備護甲');add('armor','護甲','',agi*2,item,slot,'敏捷換算');
  if(selected.offhand?.classId===4&&selected.offhand?.subclass===6&&[1,2,7].includes(classId))add('blockValue','盾牌格擋值','',str/20,item,slot,'力量換算（估算）',true);
  add('blockValue','盾牌格擋值','',f[48]??0,item,slot,'裝備直接提供');
  add('crit','物理致命加成','%',p.crit,item,slot,'裝備直接提供');add('spellCrit','法術致命加成','%',p.crit+p.spellCrit,item,slot,'裝備直接提供');
  add('spellDamage','法術傷害加成','',(f[42]??0)+(f[45]??0),item,slot,'裝備直接提供');add('healing','治療加成','',(f[41]??0)+(f[45]??0),item,slot,'裝備直接提供');
  add('mp5','每五秒回魔','',f[43]??0,item,slot,'裝備直接提供');
  if(level===60){
   add('health','生命增量','',(f[7]??0)*15,item,slot,'耐力換算（60 級）',true);
   if(mana)add('mana','法力增量','',(f[5]??0)*15,item,slot,'智力換算（60 級）',true);
   add('crit','物理致命加成','%',agi*critAgi,item,slot,'敏捷換算（60 級）',true);
   if(mana)add('spellCrit','法術致命加成','%',(f[5]??0)*critInt,item,slot,'智力換算（60 級）',true);
  }
 }
 return {metrics:[...metrics.values()],notes:[level<60?'低於 60 級不推估耐力生命、智力法力與屬性致命換算':'生命與法力為裝備增量，不是角色總值','未含種族、完整天賦、附魔、增益、套裝與觸發效果；德魯伊未含形態加成'],rulesVersion:rules.version,sources:rules.sources};
}
export function equipmentStatText(item:GrowthItem){
 const n=normalizeEquipment(item),out:string[]=[];
 for(const [id,label]of [[4,'力量'],[3,'敏捷'],[7,'耐力'],[5,'智力'],[6,'精神']] as const)if(n.flat[id])out.push(`${label} +${n.flat[id]}`);
 if(n.percent.hit)out.push(`命中 +${n.percent.hit.toFixed(2)}%`);if(n.percent.crit)out.push(`致命 +${n.percent.crit.toFixed(2)}%`);if(n.flat[38])out.push(`攻擊強度 +${n.flat[38]}`);if(n.flat[45]||n.flat[42])out.push(`法術傷害 +${(n.flat[45]??0)+(n.flat[42]??0)}`);if(n.flat[41])out.push(`治療 +${n.flat[41]}`);
 for(const [id,label]of [[84,'神聖'],[85,'火焰'],[86,'自然'],[87,'冰霜'],[88,'暗影'],[89,'秘法']] as const)if(n.flat[id])out.push(`${label}傷害 +${n.flat[id]}`);
 return out;
}
