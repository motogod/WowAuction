import {craftingType} from './crafting-types';
import type {ItemClassification} from './item-categories';
const accessories=new Set(['CLOAK','NECK','FINGER','TRINKET','HOLDABLE','BODY','TABARD']);
/** Material / weapon categories use explicit classification, never name matching. */
export function equipmentType(classification?:ItemClassification|null):{id:string;label:string}{
 if(!classification)return {id:'unknown',label:'未分類'};
 const slot=classification.classId===4&&accessories.has(classification.inventoryType??'')?`:${classification.inventoryType}`:'';
 return {id:`${classification.classId}:${classification.subclassId}${slot}`,label:craftingType({id:0,name:'',classification})};
}
export function equipmentTypeOptions(items:{category:string;equipmentType?:{id:string;label:string}}[]){
 const result=new Map<string,{value:string;label:string;count:number}>();
 for(const item of items){if(item.category!=='equipment')continue;const type=item.equipmentType??{id:'unknown',label:'未分類'},entry=result.get(type.id)??{value:type.id,label:type.label,count:0};entry.count++;result.set(type.id,entry);}
 const armor=['4:4','4:3','4:2','4:1','4:6'];
 const order=(id:string)=>armor.includes(id)?armor.indexOf(id):id.startsWith('2:')?100+Number(id.split(':')[1]):id==='unknown'?10000:500;
 return [...result.values()].sort((a,b)=>order(a.value)-order(b.value)||a.label.localeCompare(b.label,'zh-TW'));
}
