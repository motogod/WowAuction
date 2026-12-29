import {parseItemQuality,type ItemQuality} from './item-quality';
export type ItemSet={id:number|null;name:string;items:{id:number;name:string}[];effects:{requiredCount:number|null;text:string}[]};
export type ItemDetail={id:number;name:string;quality:ItemQuality|null;icon:string|null;source:'forever'|'classic1x'|'community';partial?:'recipe'|'catalog';reference?:{url:string;build:string;translated:boolean;notes?:string;partial?:boolean};checkedAt:string;level:number|null;requiredLevel:number|null;category:string;slot:string;binding:string;lines:{text:string;kind:'normal'|'bonus'|'description'}[];sellPrice:number|null;itemSet?:ItemSet|null};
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
 const itemSet=parseItemSet(p.set??p.item_set);
 return {itemSet,id:data.id,name:text(data.name),quality:parseItemQuality(data.quality?.type),icon,source,checkedAt:new Date().toISOString(),level:number(data.level),requiredLevel:number(data.required_level),category:text(data.item_subclass?.name)||text(data.item_class?.name),slot:data.is_equippable?text(data.inventory_type?.name):'',binding:text(p.binding?.name),lines,sellPrice:number(p.sell_price?.value)??number(data.sell_price)};
}

export function parseItemSet(raw:Record<string,any>|undefined):ItemSet|null{
 if(!raw||typeof raw!=='object')return null;
 const info=raw.item_set??raw;
 const name=text(info.name);if(!name)return null;
 const items:ItemSet['items']=[];
 for(const entry of Array.isArray(raw.items)?raw.items:[]){const item=entry?.item??entry;const id=number(item?.id),name=text(item?.name);if(id!==null&&id>0&&Number.isInteger(id)&&name&&!items.some(row=>row.id===id))items.push({id,name});}
 const effects:ItemSet['effects']=[];
 for(const effect of Array.isArray(raw.effects)?raw.effects:[]){const value=text(effect?.display_string)||text(effect?.description);if(!value||effects.some(row=>row.text===value))continue;const count=number(effect.required_count);effects.push({requiredCount:count!==null&&count>0?count:null,text:value});}
 effects.sort((a,b)=>(a.requiredCount??Infinity)-(b.requiredCount??Infinity));
 return {id:number(info.id),name,items,effects};
}
