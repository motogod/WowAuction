import {itemDisplayName,type Locale} from './locales';
import {loadItems} from './storage';
import {translate} from './translations';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import type {CraftingCatalog,CraftRecipe} from './crafting';
import {applyForeverAlchemyHotfix} from './forever-alchemy-hotfix';
let cached:{mtime:number;data:CraftingCatalog}|undefined;
export async function loadCraftingCatalog():Promise<CraftingCatalog|null>{
 try{const file=path.join(process.cwd(),'.data',`crafting-${process.env.BLIZZARD_REGION??'tw'}.json`),info=await stat(file);if(!cached||cached.mtime!==info.mtimeMs)cached={mtime:info.mtimeMs,data:applyForeverAlchemyHotfix(JSON.parse(await readFile(file,'utf8')))};return cached.data;
 }catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e;}
}
export async function craftingForItem(id:number,locale:Locale='zh-TW',mode:'all'|'outputs'='all'):Promise<{status:'ready'|'unavailable';recipes:CraftRecipe[];usedIn:CraftRecipe[];checkedAt?:string}>{
 const data=await loadCraftingCatalog();if(!data)return {status:'unavailable',recipes:[],usedIn:[]};
 const recipes=data.recipes.filter(r=>r.craftedItem.id===id||(mode==='all'&&r.book?.id===id));
 const usedIn=mode==='all'?data.recipes.filter(r=>r.reagents.some(i=>i.item.id===id)):[];
 if(!recipes.length&&!usedIn.length)return {status:'ready',recipes:[],usedIn:[],checkedAt:data.checkedAt};
 const metadata=new Map((await loadItems()).map(item=>[item.id,item]));
 const item=(value:import('./crafting').CraftItem)=>{const info=metadata.get(value.id);return {...value,name:itemDisplayName({...value,...(info?{name:info.name,english:info.english}:{}),localized:{...value.localized,...info?.localized}},locale),localized:{...value.localized,...info?.localized},english:info?.english??value.english,icon:info?.icon??value.icon,quality:info?.quality??value.quality};};
 const localize=(recipe:CraftRecipe):CraftRecipe=>({...recipe,name:recipe.localized?.[locale]?.name??(locale==='zh-TW'?recipe.name:metadata.get(recipe.craftedItem.id)?.localized?.[locale]?.name??recipe.name),description:recipe.localized?.[locale]?.description??(locale==='zh-TW'?recipe.description:undefined),profession:translate(recipe.profession,locale),craftedItem:item(recipe.craftedItem),book:recipe.book?item(recipe.book):undefined,reagents:recipe.reagents.map(r=>({...r,item:item(r.item)}))});
 return {status:'ready',recipes:recipes.map(localize),usedIn:usedIn.map(localize),checkedAt:data.checkedAt};
}
