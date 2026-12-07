import {loadRecipeSourceSummaries} from '@/lib/acquisition-repository';
import {loadCraftingCatalog} from '@/lib/crafting-repository';
import {loadGrowthCatalog} from '@/lib/growth-catalog';
import {loadReputationReference} from '@/lib/reputation-reference';
import {loadItems} from '@/lib/storage';
import {buildRecipeList,withRecipeSources} from '@/lib/recipe-list';
import {parseLocale} from '@/lib/locales';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 try{
  const [crafting,catalog,metadata,reference]=await Promise.all([loadCraftingCatalog(),loadGrowthCatalog(),loadItems(),loadReputationReference()]);
  if(!crafting&&!catalog)return Response.json({error:'配方資料尚未準備。'},{status:503});
  const locale=parseLocale(new URL(request.url).searchParams.get('locale'));
  const list=buildRecipeList(crafting,catalog,metadata,locale,reference);
  const ids=[...new Set(list.recipes.flatMap(recipe=>recipe.book?[recipe.book.id]:[]))];
  const summaries=await loadRecipeSourceSummaries(ids,locale);
  return Response.json(withRecipeSources(list,summaries),{headers:{'Cache-Control':'private, max-age=300'}});
 }catch{return Response.json({error:'配方資料暫時無法載入。'},{status:503});}
}
