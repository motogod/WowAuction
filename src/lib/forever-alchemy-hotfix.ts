import type {CraftingCatalog,CraftRecipe} from './crafting';

// Blizzard's 2026-12-11 WoW: Forever consumable hotfix. Keep this correction
// separate from the older API snapshot so a later sync cannot restore old costs.
// https://us.forums.blizzard.com/en/wow/t/adjustments-to-consumables-are-now-live-december-11/2447585/1
// Each entry is [reagent item ID, previous quantity, current quantity].
const changes:Record<number,readonly (readonly [number,number,number])[]>={
 9978:[[8846,30,20],[13423,10,6]],
 9979:[[13463,30,20],[13467,10,6]],
 9980:[[13463,30,20],[13465,10,6]],
 9981:[[13467,30,20],[13465,10,6]],
 6017:[[8845,3,2]],
 9937:[[8846,3,2]],
 9938:[[8838,2,1],[8839,2,1]],
 9954:[[13463,3,2]],
 9961:[[13463,3,2],[13467,2,1]],
 54536:[[8838,4,2]],
 54535:[[8846,2,1]],
 54540:[[8836,3,2]],
 54542:[[8838,4,3]],
 54543:[[13463,2,1]],
 54544:[[13463,4,3]],
 54545:[[13463,4,3]],
 54548:[[8839,3,2],[8836,2,1]],
 54550:[[13464,4,3],[8838,2,1]],
 54554:[[8836,3,2]],
 54555:[[13463,3,2]],
 54557:[[8846,3,2]],
 54558:[[8846,3,2]],
};

export function applyForeverAlchemyRecipeHotfix(source:CraftRecipe[]):CraftRecipe[]{
 let updated=false;
 const recipes=source.map(recipe=>{
  if(recipe.source!=='forever'||!changes[recipe.id])return recipe;
  let reagents=recipe.reagents;
  for(const [itemId,previous,current] of changes[recipe.id]){
   const index=reagents.findIndex(entry=>entry.item.id===itemId&&entry.quantity===previous);
   if(index<0)continue;
   if(reagents===recipe.reagents)reagents=[...reagents];
   reagents[index]={...reagents[index],quantity:current};
  }
  if(recipe.id===54544||recipe.id===54545){
   const index=reagents.findIndex(entry=>entry.item.id===18256&&entry.quantity===1);
   if(index>=0){if(reagents===recipe.reagents)reagents=[...reagents];reagents[index]={...reagents[index],item:{...reagents[index].item,id:8925,name:'水晶瓶'}};}
  }
  if(reagents===recipe.reagents)return recipe;
  updated=true;
  return {...recipe,reagents};
 });
 return updated?recipes:source;
}

export function applyForeverAlchemyHotfix(catalog:CraftingCatalog):CraftingCatalog{
 const recipes=applyForeverAlchemyRecipeHotfix(catalog.recipes);
 return recipes===catalog.recipes?catalog:{...catalog,recipes};
}
