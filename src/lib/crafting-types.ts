import type {CraftItem,CraftRecipe} from './crafting';
import type {ItemClassification} from './item-categories';
export function craftingType(item:CraftItem):string{
 const c=item.classification;if(!c)return '未分類';
 if(c.classId===2)return ({0:'單手斧',1:'雙手斧',2:'弓',3:'槍械',4:'單手錘',5:'雙手錘',6:'長柄武器',7:'單手劍',8:'雙手劍',10:'法杖',13:'拳套',15:'匕首',16:'投擲武器',18:'弩',19:'魔杖'} as Record<number,string>)[c.subclassId]??c.subclassName;
 if(c.classId===4){
 const slot=({CLOAK:'披風',NECK:'項鍊',FINGER:'戒指',TRINKET:'飾品',HOLDABLE:'副手物品',BODY:'襯衣',TABARD:'外袍'} as Record<string,string>)[c.inventoryType??''];
 return slot??({1:'布甲',2:'皮甲',3:'鎖甲',4:'鎧甲',6:'盾牌'} as Record<number,string>)[c.subclassId]??c.subclassName;
 }
 return c.subclassName||c.className;
}
export async function fillCraftingTypes(recipes:CraftRecipe[],resolve:(id:number)=>Promise<ItemClassification|null>){
 const items=recipes.map(r=>r.craftedItem),types=new Map<number,ItemClassification>();
 for(const item of items)if(item.classification)types.set(item.id,item.classification);
 const ids=[...new Set(items.filter(i=>!types.has(i.id)).map(i=>i.id))];let next=0;
 await Promise.all(Array.from({length:6},async()=>{while(next<ids.length){const id=ids[next++],type=await resolve(id);if(type)types.set(id,type);}}));
 for(const item of items)item.classification=types.get(item.id)??null;
 return {lookups:ids.length,missing:items.filter(i=>!i.classification).length};
}
