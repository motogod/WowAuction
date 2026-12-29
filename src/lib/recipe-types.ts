import {craftingType} from './crafting-types';
import type {RecipeEntry} from './recipe-list';
export type RecipeTypeOption={id:string;label:string;count:number};
const accessorySlots=new Set(['CLOAK','NECK','FINGER','TRINKET','HOLDABLE','BODY','TABARD']);
/** Classify the verified crafted item, never the teaching book or its name. */
export function recipeType(recipe:RecipeEntry):{id:string;label:string}{
 const item=recipe.craftedItem,c=item?.classification;
 if(!item||!c)return {id:'unknown',label:'未分類'};
 const slot=c.classId===4&&accessorySlots.has(c.inventoryType??'')?`:${c.inventoryType}`:'';
 const label=craftingType(item);
 return {id:label==='其他'?'other':`${c.classId}:${c.subclassId}${slot}`,label};
}
export function matchesRecipeType(recipe:RecipeEntry,selected:string):boolean{return selected==='all'||recipeType(recipe).id===selected;}
export function recipeTypeOptions(recipes:RecipeEntry[]):RecipeTypeOption[]{
 const result=new Map<string,RecipeTypeOption>();
 for(const recipe of recipes){const type=recipeType(recipe);const entry=result.get(type.id)??{...type,count:0};entry.count++;result.set(type.id,entry);}
 const armor=['4:4','4:3','4:2','4:1','4:6'];
 const rank=(entry:RecipeTypeOption)=>entry.id==='unknown'?10000:armor.includes(entry.id)?armor.indexOf(entry.id):entry.id.startsWith('2:')?100+Number(entry.id.split(':')[1]):500;
 return [...result.values()].sort((a,b)=>rank(a)-rank(b)||a.label.localeCompare(b.label,'zh-TW'));
}
