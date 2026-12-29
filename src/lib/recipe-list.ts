import {catalogAcquisitionSources,questSources} from './acquisition';
import type {CraftingCatalog,CraftItem} from './crafting';
import type {GrowthCatalog} from './growth-catalog';
import type {ItemMetadata} from './storage';
import type {Locale} from './locales';
import {matchesQuality,type FilterQuality} from './quality-filter';
import {parseItemQuality} from './item-quality';
import {buildReputations,type ReputationReference} from './reputation';
import {recipeBookReagents} from './recipe-book-reagents';

export type RecipeEntry={
 key:string;name:string;english:string;profession:string;skill:number|null;itemLevel:number|null;
 book?:CraftItem;craftedItem?:CraftItem;reagents:{item:CraftItem;quantity:number}[];quantity:number|null;quantityMax?:number|null;
 source:'forever'|'classic1x';sources:{label:string;name?:string;reference:boolean;referenceLabel?:string}[];
};
export type RecipeList={recipes:RecipeEntry[];checkedAt:string|null;booksComplete:boolean};
const skillProfessions:Record<number,string>={164:'鍛造',165:'製皮',171:'鍊金術',182:'草藥學',185:'烹飪',186:'採礦',197:'裁縫',202:'工程學',333:'附魔',356:'釣魚',393:'剝皮',129:'急救'};
const subclassProfessions:Record<number,string>={1:'製皮',2:'裁縫',3:'工程學',4:'鍛造',5:'烹飪',6:'鍊金術',7:'急救',8:'附魔',9:'釣魚'};
const validSkill=(value:unknown):number|null=>typeof value==='number'&&Number.isInteger(value)&&value>=0?value:null;
const eligible=(item:any)=>!item?.spec?.length&&!item?.ev&&!/DEPRECATED|^OLD\b/i.test(item?.n??'');

/** Keep distinct recipe IDs and item IDs; never join a book to a recipe by name alone. */
export function buildRecipeList(crafting:CraftingCatalog|null,catalog:GrowthCatalog|null,metadata:ItemMetadata[],locale:Locale,reference?:ReputationReference):RecipeList{
 const saved=new Map(metadata.map(item=>[item.id,item]));
 const raw=new Map((catalog?.items??[]).map(item=>[item.id,item]));
 const qualities=['POOR','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','ARTIFACT','HEIRLOOM'];
 const item=(value:CraftItem):CraftItem=>{
  const info=saved.get(value.id),upstream=raw.get(value.id);
  const english=info?.english||value.english||upstream?.n||value.name||`#${value.id}`;
  const name=info?.localized?.[locale]?.name||value.localized?.[locale]?.name||(locale==='zh-TW'&&info?.name&&info.name!=='中文名稱待補齊'?info.name:undefined)||(locale==='zh-TW'?value.name:undefined)||english;
  const display=name&&name!=='中文名稱待補齊'?name:english;
  return {...value,name:display,english,localized:{...value.localized,...info?.localized,[locale]:{name:display}},icon:info?.icon||value.icon||(upstream?.ic?`https://foreverdb.net/icons/${upstream.ic}.webp`:undefined),quality:info?.quality??value.quality??parseItemQuality(qualities[upstream?.q])};
 };
 const reputations=new Map<number,RecipeEntry['sources']>();
 if(catalog)for(const faction of buildReputations(catalog,[],locale,reference).factions)for(const reward of faction.rewards){
  const list=reputations.get(reward.id)??[];
  list.push({label:'聲望獎勵',name:faction.name,reference:reward.rankReference});reputations.set(reward.id,list);
 }
 const sources=(id?:number):RecipeEntry['sources']=>{
  if(!id)return [];
  const result=[...(reputations.get(id)??[])];
  for(const source of catalogAcquisitionSources(catalog?.sources[id]??[],locale)){
   if(!result.some(entry=>entry.label===source.label))result.push({label:source.label,reference:source.reference,...(source.referenceLabel?{referenceLabel:source.referenceLabel}:{})});
  }
  const quests=questSources(catalog?.sources[id]??[]);
  if(quests.length)result.push({label:'任務',reference:!quests.some(quest=>quest.confirmed)});
  if(reference?.rewards.some(reward=>reward.itemId===id&&reward.vendorIds.length)&&!result.some(entry=>entry.label==='商人販售'))result.push({label:'商人販售',reference:true});
  return result;
 };
 const entries=new Map<string,RecipeEntry>(),bookIds=new Set<number>();
 for(const recipe of crafting?.recipes??[]){
  if(!eligible(raw.get(recipe.book?.id??recipe.craftedItem.id)))continue;
  const book=recipe.book?item(recipe.book):undefined,craftedItem=item(recipe.craftedItem);
  const bookRaw=book?raw.get(book.id):undefined;
  const key=`recipe:${recipe.id}`;
  const name=book?.name||recipe.localized?.[locale]?.name||craftedItem.name;
  entries.set(key,{key,name,english:book?.english||craftedItem.english||name,profession:recipe.profession,skill:validSkill(recipe.skill)??validSkill(bookRaw?.rs?.[1]),itemLevel:bookRaw?.il??raw.get(craftedItem.id)?.il??null,book,craftedItem,reagents:recipe.reagents.map(reagent=>({...reagent,item:item(reagent.item)})),quantity:recipe.quantity,quantityMax:recipe.quantityMax,source:recipe.source,sources:sources(book?.id)});
  if(book)bookIds.add(book.id);
 }
 // Subclass 0 includes class spell books; retain these under an explicit separate category.
 const books=new Map<number,CraftItem>();
 for(const upstream of catalog?.items??[])if(upstream.c===9&&eligible(upstream))books.set(upstream.id,{id:upstream.id,name:upstream.n});
 for(const info of metadata)if(info.classification?.classId===9&&!books.has(info.id)&&eligible(raw.get(info.id)))books.set(info.id,{id:info.id,name:info.name,classification:info.classification});
 for(const [id,value]of books){
  if(bookIds.has(id))continue;
  const upstream=raw.get(id),book=item(value);
  const subclass=upstream?.sc??value.classification?.subclassId;
  const profession=skillProfessions[upstream?.rs?.[0]]??subclassProfessions[subclass]??'其他技能書';
  const key=`book:${id}`;
  const supplement=recipeBookReagents[id];
  const reagents=supplement?.reagents.map(({id:reagentId,name:reagentName,quantity})=>({item:item({id:reagentId,name:saved.get(reagentId)?.name||raw.get(reagentId)?.n||reagentName}),quantity}))??[];
  entries.set(key,{key,name:book.name,english:book.english||book.name,profession,skill:validSkill(upstream?.rs?.[1]),itemLevel:upstream?.il??null,book,reagents,quantity:null,source:upstream?.src==='c'?'classic1x':'forever',sources:sources(id)});
 }
 return {recipes:[...entries.values()],checkedAt:crafting?.checkedAt??catalog?.checkedAt??null,booksComplete:crafting?.booksComplete??false};
}

export function filterRecipeList(recipes:RecipeEntry[],profession:string,query:string,locale:Locale,qualities:FilterQuality[]=[]):RecipeEntry[]{
 const q=query.trim().normalize('NFKC').toLocaleLowerCase(locale),collator=new Intl.Collator(locale);
 return recipes.filter(recipe=>matchesQuality((recipe.book??recipe.craftedItem)?.quality,qualities)&&(profession==='all'||recipe.profession===profession)&&(!q||[recipe.name,recipe.english,recipe.book?.name,recipe.book?.english,recipe.book?.id,recipe.craftedItem?.name,recipe.craftedItem?.english,recipe.craftedItem?.id].join(' ').normalize('NFKC').toLocaleLowerCase(locale).includes(q)))
  .sort((a,b)=>(b.skill??-1)-(a.skill??-1)||collator.compare(a.name,b.name)||a.key.localeCompare(b.key));
}

/** Preserve catalog evidence and add only sources tied to the exact recipe book ID. */
export function withRecipeSources(list:RecipeList,summaries:ReadonlyMap<number,RecipeEntry['sources']>):RecipeList{
 return {...list,recipes:list.recipes.map(recipe=>{
  const sources=[...recipe.sources];
  for(const source of summaries.get(recipe.book?.id??0)??[])if(!sources.some(entry=>entry.label===source.label))sources.push(source);
  return {...recipe,sources};
 })};
}
