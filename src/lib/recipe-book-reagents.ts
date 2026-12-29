import supplements from '@/data/recipe-book-reagents.json';
import type {CraftItem} from './crafting';
import type {RecipeList} from './recipe-list';

type Supplement={recipeId:number;reagents:{id:number;name:string;quantity:number}[]};
export const recipeBookReagents=supplements as Record<string,Supplement>;

/** Apply ID-verified material supplements to remote recipe lists used by local development. */
export function supplementRecipeBookReagents(list:RecipeList):RecipeList{
 const known=new Map<number,CraftItem>();
 for(const recipe of list.recipes)for(const reagent of recipe.reagents)known.set(reagent.item.id,reagent.item);
 return {...list,recipes:list.recipes.map(recipe=>{
  const supplement=recipe.book&&recipeBookReagents[recipe.book.id];
  if(!supplement||recipe.reagents.length)return recipe;
  return {...recipe,reagents:supplement.reagents.map(({id,name,quantity})=>({item:known.get(id)??{id,name},quantity}))};
 })};
}
