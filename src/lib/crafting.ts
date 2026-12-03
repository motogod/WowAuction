import type {Locale,LocalizedItem} from './locales';
import {parseItemQuality,type ItemQuality} from './item-quality';
import type {ItemClassification} from './item-categories';
export type CraftItem={localized?:LocalizedItem;english?:string;id:number;name:string;icon?:string|null;quality?:ItemQuality|null;classification?:ItemClassification|null};
export type CraftRecipe={localized?:Partial<Record<Locale,{name?:string;description?:string}>>;id:number;name:string;profession:string;skill:number|null;craftedItem:CraftItem;quantity:number|null;quantityMax?:number|null;description?:string;bookSource?:'forever'|'classic1x';reagents:{item:CraftItem;quantity:number}[];book?:CraftItem;source:'forever'|'classic1x'};
export type CraftingCatalog={version:1;checkedAt:string;recipes:CraftRecipe[];booksComplete:boolean};
export function parseCraftRecipe(data:Record<string,any>,profession:string,source:CraftRecipe['source']):CraftRecipe|null{
 const item=data.crafted_item??data.alliance_crafted_item??data.horde_crafted_item;
 if(!Number.isSafeInteger(item?.id)||typeof item.name!=='string')return null;
 return {id:data.id,name:data.name??item.name,profession,skill:Number.isFinite(data.min_skill_level)?data.min_skill_level:null,craftedItem:{id:item.id,name:item.name,quality:parseItemQuality(item.quality?.type)},quantity:data.crafted_quantity?.value??data.crafted_quantity?.minimum??null,quantityMax:data.crafted_quantity?.maximum??null,description:typeof data.description==='string'?data.description:undefined,reagents:(data.reagents??[]).filter((r:any)=>r.reagent?.id&&r.quantity>0).map((r:any)=>({item:{id:r.reagent.id,name:r.reagent.name??'材料名稱待補'},quantity:r.quantity})),source};
}
export function parseRecipeBook(data:Record<string,any>,source:CraftRecipe['source']):CraftRecipe|null{
 const p=data.preview_item,recipe=p?.recipe;if(!recipe?.item?.item?.id)return null;
 const target=recipe.item;const skill=p.requirements?.skill;
 return {id:-(data.id),name:p.spells?.[0]?.spell?.name??data.name,profession:skill?.profession?.name??data.item_subclass?.name??'製造專業',skill:skill?.level??null,craftedItem:{id:target.item.id,name:target.name,quality:parseItemQuality(target.quality?.type)},quantity:null,reagents:(recipe.reagents??[]).map((r:any)=>({item:{id:r.reagent.id,name:r.reagent.name},quantity:r.quantity})),book:{id:data.id,name:data.name,quality:parseItemQuality(data.quality?.type)},source};
}
export function mergeRecipeBooks(recipes:CraftRecipe[],books:CraftRecipe[]):CraftRecipe[]{
 const result=[...recipes];
 for(const book of books){const matches=result.filter(r=>book.reagents.length>0&&r.craftedItem.id===book.craftedItem.id&&r.profession===book.profession&&r.reagents.length===book.reagents.length&&r.reagents.every(a=>book.reagents.some(b=>a.item.id===b.item.id&&a.quantity===b.quantity)));
 if(matches.length===1&&!matches[0].book)Object.assign(matches[0],{book:book.book,bookSource:book.source,skill:book.skill??matches[0].skill});else result.push(book);}
 return result;
}
