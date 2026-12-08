import type {CraftItem,CraftRecipe} from './crafting';
import type {AcquisitionResult} from './acquisition';
export type BookAcquisition={
 reputations:NonNullable<AcquisitionResult['reputations']>;
 quests:NonNullable<AcquisitionResult['quests']>;
 catalogSources:NonNullable<AcquisitionResult['catalogSources']>;
 summaries:{label:string;name?:string;reference:boolean}[];
};
export type CraftingAcquisition={recipeId:number;profession:string;skill:number|null;source:CraftRecipe['source'];book?:CraftItem;bookSources?:BookAcquisition};
/** A product's crafting route is distinct from the teaching book's own acquisition clues. */
export function craftingAcquisition(id:number,recipes:CraftRecipe[],bookSources:ReadonlyMap<number,BookAcquisition>):CraftingAcquisition[]{
 const result=new Map<string,CraftingAcquisition>();
 for(const recipe of recipes){
  if(recipe.craftedItem.id!==id)continue;
  const book=recipe.book?.id!==id?recipe.book:undefined;
  const key=`${recipe.id}:${book?.id??''}`;
  result.set(key,{recipeId:recipe.id,profession:recipe.profession,skill:recipe.skill,source:recipe.source,book,bookSources:book?bookSources.get(book.id):undefined});
 }
 return [...result.values()];
}
