import {parseItemQuality,type ItemQuality} from './item-quality';
export type ItemDetail={id:number;name:string;quality:ItemQuality|null;icon:string|null;source:'forever'|'classic1x';checkedAt:string;level:number|null;requiredLevel:number|null;category:string;slot:string;binding:string;lines:{text:string;kind:'normal'|'bonus'|'description'}[];sellPrice:number|null};
const text=(v:unknown):string=>typeof v==='string'?v:'';
const number=(v:unknown):number|null=>typeof v==='number'&&Number.isFinite(v)?v:null;
// sell_price is the amount received when selling to an NPC, not evidence of vendor availability.
// Only map known tooltip fields. Never render upstream HTML or fabricate missing stats.
export function parseItemDetail(data:Record<string,any>,icon:string|null,source:ItemDetail['source']):ItemDetail{
 const p=data.preview_item??{},lines:ItemDetail['lines']=[];
 const add=(value:unknown,kind:ItemDetail['lines'][number]['kind']='normal')=>{const s=text(value);if(s&&!lines.some(l=>l.text===s))lines.push({text:s,kind});};
 add(p.armor?.display?.display_string);
 const weapon=p.weapon;
 add(weapon?.damage?.display_string);add(weapon?.attack_speed?.display_string);add(weapon?.dps?.display_string);
 for(const stat of p.stats??[])add(stat.display?.display_string??(text(stat.type?.name)&&number(stat.value)!==null?`${stat.value>=0?'+':''}${stat.value} ${stat.type.name}`:''),stat.is_equip_bonus?'bonus':'normal');
 add(p.durability?.display_string);add(p.crafting_reagent);
 for(const req of Object.values(p.requirements??{}) as any[])add(req?.display_string);
 for(const spell of p.spells??[])add(spell.description,'bonus');
 add(p.description,'description');add(data.description,'description');
 if(p.item_set){add(p.item_set.name,'bonus');for(const effect of p.item_set.effects??[])add(effect.display_string??effect.description,'bonus');}
 return {id:data.id,name:text(data.name),quality:parseItemQuality(data.quality?.type),icon,source,checkedAt:new Date().toISOString(),level:number(data.level),requiredLevel:number(data.required_level),category:text(data.item_subclass?.name)||text(data.item_class?.name),slot:data.is_equippable?text(data.inventory_type?.name):'',binding:text(p.binding?.name),lines,sellPrice:number(p.sell_price?.value)??number(data.sell_price)};
}
