import type {CraftRecipe} from './crafting';
export function iconCandidates(icon?:string|null):string[]{
 if(!icon)return [];
 try{const url=new URL(icon);if(url.protocol==='https:'&&url.hostname==='render.worldofwarcraft.com'&&/^\/[^/]+\/icons\/\d+\/[^/]+\.(jpg|png)$/.test(url.pathname)){
 const fallback=`${url.origin}${url.pathname.replace(/^\/[^/]+\/icons\//,'/us/icons/')}`;
 return [...new Set([icon,fallback])];
 }}catch{}
 return [icon];
}
export function recipeItems(recipes:CraftRecipe[]){return recipes.flatMap(r=>[r.craftedItem,...r.reagents.map(i=>i.item),...(r.book?[r.book]:[])]);}
export function parseIconMedia(data:unknown):string|null{
 if(!data||typeof data!=='object')return null;
 const assets=(data as {assets?:unknown}).assets;if(!Array.isArray(assets))return null;
 for(const a of assets){if(a?.key==='icon'&&typeof a.value==='string'){try{if(new URL(a.value).protocol==='https:')return a.value;}catch{}}}
 return null;
}
export async function fillCraftingIcons(recipes:CraftRecipe[],resolve:(id:number)=>Promise<string|null>,progress?:(done:number,total:number)=>void){
 const items=recipeItems(recipes),icons=new Map<number,string>();for(const item of items)if(item.icon)icons.set(item.id,item.icon);
 const ids=[...new Set(items.filter(i=>!icons.has(i.id)).map(i=>i.id))];let next=0,done=0;
 await Promise.all(Array.from({length:6},async()=>{while(next<ids.length){const id=ids[next++],icon=await resolve(id);if(icon)icons.set(id,icon);progress?.(++done,ids.length);}}));
 for(const item of items)item.icon=icons.get(item.id)??null;
 return {lookups:ids.length,missing:[...new Set(items.filter(i=>!i.icon).map(i=>i.id))].length};
}
