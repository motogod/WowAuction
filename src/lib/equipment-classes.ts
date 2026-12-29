import iconColors from '../data/equipment-icon-colors.json';
import type {GrowthRole} from './growth';
export type EquipmentSpec={id:string;name:string;icon:string;role:GrowthRole};
export type EquipmentClass={id:number;name:string;icon:string;color:string;specs:EquipmentSpec[]};
const spec=(id:string,name:string,icon:string,role:GrowthRole):EquipmentSpec=>({id,name,icon,role});
export const equipmentClasses:EquipmentClass[]=[
 {id:1,name:'戰士',icon:'classicon_warrior',color:'#c79c6e',specs:[spec('arms','武器','ability_warrior_savageblow','melee'),spec('fury','狂怒','ability_warrior_innerrage','melee'),spec('protection','防護','ability_warrior_defensivestance','tank')]},
 {id:2,name:'聖騎士',icon:'classicon_paladin',color:'#f58cba',specs:[spec('paladin-holy','神聖','spell_holy_holybolt','healer'),spec('paladin-protection','防護','spell_holy_devotionaura','tank'),spec('retribution','懲戒','spell_holy_auraoflight','melee')]},
 {id:3,name:'獵人',icon:'classicon_hunter',color:'#abd473',specs:[spec('beast-mastery','野獸控制','ability_hunter_beasttaming','ranged'),spec('marksmanship','射擊','ability_marksmanship','ranged'),spec('hunter-survival','生存','ability_hunter_swiftstrike','ranged')]},
 {id:4,name:'盜賊',icon:'classicon_rogue',color:'#fff569',specs:[spec('assassination','刺殺','ability_rogue_eviscerate','melee'),spec('combat','戰鬥','ability_backstab','melee'),spec('subtlety','敏銳','ability_stealth','melee')]},
 {id:5,name:'牧師',icon:'classicon_priest',color:'#d9e0e6',specs:[spec('discipline','戒律','spell_holy_wordfortitude','healer'),spec('priest-holy','神聖','spell_holy_holybolt','healer'),spec('shadow','暗影','spell_shadow_shadowwordpain','caster')]},
 {id:7,name:'薩滿',icon:'classicon_shaman',color:'#69a4f0',specs:[spec('elemental','元素','spell_nature_lightning','caster'),spec('enhancement','增強','spell_nature_lightningshield','melee'),spec('shaman-restoration','恢復','spell_nature_magicimmunity','healer')]},
 {id:8,name:'法師',icon:'classicon_mage',color:'#69ccf0',specs:[spec('arcane','秘法','spell_holy_magicalsentry','caster'),spec('fire','火焰','spell_fire_firebolt02','caster'),spec('frost','冰霜','spell_frost_frostbolt02','caster')]},
 {id:9,name:'術士',icon:'classicon_warlock',color:'#b09ad9',specs:[spec('affliction','痛苦','spell_shadow_deathcoil','caster'),spec('demonology','惡魔學識','spell_shadow_metamorphosis','caster'),spec('destruction','毀滅','spell_shadow_rainoffire','caster')]},
 {id:11,name:'德魯伊',icon:'classicon_druid',color:'#ff9b42',specs:[spec('balance','平衡','spell_nature_starfall','caster'),spec('feral','野性戰鬥','ability_racial_bearform','melee'),spec('druid-restoration','恢復','spell_nature_healingtouch','healer')]},
];
export const equipmentClass=(id:number)=>equipmentClasses.find(c=>c.id===id);
export const equipmentSpec=(classId:number,id:string)=>equipmentClass(classId)?.specs.find(s=>s.id===id);
export const equipmentIconColor=(icon:string)=>(iconColors as Record<string,string>)[icon]??'#a8b6c5';
export const equipmentIcon=(icon:string)=>`/equipment/icons/${icon}.jpg`;
export function normalizeEquipmentLevel(raw:string):string{
 const digits=raw.replace(/[^0-9]/g,'').slice(0,2);if(!digits)return '';
 const value=Number(digits);return value<1?'':String(Math.min(60,value));
}
export const validEquipmentLevel=(value:string)=>/^(?:[1-9]|[1-5][0-9]|60)$/.test(value);
