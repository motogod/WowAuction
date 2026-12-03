import {recipeItems} from './crafting-icons';
import {parseItemQuality,type ItemQuality} from './item-quality';
import type {CraftRecipe} from './crafting';
export async function fillCraftingQualities(recipes:CraftRecipe[],resolve:(id:number)=>Promise<ItemQuality|null>,progress?:(done:number,total:number)=>void){
 const items=recipeItems(recipes),qualities=new Map<number,ItemQuality>();for(const item of items){const quality=parseItemQuality(item.quality);if(quality)qualities.set(item.id,quality);}
 const ids=[...new Set(items.filter(i=>!qualities.has(i.id)).map(i=>i.id))];let next=0,done=0;
 await Promise.all(Array.from({length:6},async()=>{while(next<ids.length){const id=ids[next++],quality=await resolve(id);if(quality)qualities.set(id,quality);progress?.(++done,ids.length);}}));
 for(const item of items)item.quality=qualities.get(item.id)??null;
 return {lookups:ids.length,missing:[...new Set(items.filter(i=>!i.quality).map(i=>i.id))].length};
}
