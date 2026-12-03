import type {ItemClassification} from './item-categories';
import type {ItemQuality} from './item-quality';
import type {CraftRecipe} from './crafting';
export const itemTopics=[
 {id:'all',label:'全部',description:'顯示所有商品'},
 {id:'herbs',label:'草藥',description:'官方草藥材料分類'},
 {id:'ores',label:'礦石與金屬錠',description:'官方金屬與石頭分類，包含礦石、金屬錠及石材'},
 {id:'cloth',label:'布料',description:'布料與布卷，不包含布甲裝備'},
 {id:'leather',label:'皮革',description:'皮革、毛皮及相關製皮材料'},
 {id:'enchanting',label:'附魔材料',description:'塵、精華、碎片等官方附魔材料'},
 {id:'elements',label:'元素材料',description:'官方元素材料分類'},
 {id:'potions',label:'藥水與藥劑',description:'藥水、藥劑與精煉藥劑'},
 {id:'gems',label:'寶石與珍珠',description:'已整理的經典寶石、珍珠與官方寶石分類'},
 {id:'cooking',label:'烹飪與釣魚材料',description:'官方烹飪材料及已收錄烹飪、釣魚配方所需材料'},
 {id:'engineering',label:'工程材料與零件',description:'官方零件分類及已收錄工程配方所需材料'},
 {id:'processed',label:'加工材料',description:'已收錄配方中可製作且會繼續作為材料的商品，例如布卷及金屬錠'},
 {id:'rare-materials',label:'稀有製作材料',description:'已收錄配方使用的精良、史詩材料及特定高階材料，不代表掉落率'},
 {id:'recipes',label:'配方與圖樣',description:'官方配方類別，包含設計圖、圖樣、公式等'},
 {id:'raid',label:'團本補給',description:'已整理的常用團本藥劑、藥水、食物、武器油及磨刀石；非完整清單'},
 {id:'pvp',label:'PvP 消耗品',description:'炸藥、繃帶及已整理的保命、行動類藥水；非完整清單'},
 {id:'profession',label:'練專業材料',description:'已收錄製作配方需要的材料，未限定技能階段或最佳練法'},
 {id:'quests',label:'任務繳交材料',description:'官方任務物品及已整理的布料繳交材料；非完整任務清單'},
 {id:'ammo',label:'彈藥與投擲物',description:'箭、子彈、投擲武器及炸藥'},
] as const;
export type ItemTopic=typeof itemTopics[number]['id'];
export type TopicItems=Partial<Record<ItemTopic,number[]>>;
type Item={id:number;classification?:ItemClassification|null;quality?:ItemQuality|null};
// Explicit reference baskets; identity is by ID, never guessed from display names.
const gems=new Set([774,818,1206,1210,1529,1705,3864,7909,7910,12361,12363,12364,5498,5500,7971,13926]);
const highMaterials=new Set([11382,17010,17011,17203,19726,20520,14256]);
const raid=new Set([13446,13444,13443,13442,13452,13453,13454,13455,13457,13458,13459,13460,13461,13510,13511,13512,13513,12820,20520,18262,20744,20745,20746,20747,20748,20749,12404,12643,18254,13931,13928,13932,18232]);
const pvp=new Set([5634,5633,2459,6372,3823,9172,3387,20008,9030,13462,13446,13444,10646,15993,16040]);
const turnins=new Set([2589,2592,4306,4338,14047]);
export function buildTopicItems(items:Item[],recipes:CraftRecipe[]):TopicItems{
 const reagents=new Set<number>(),crafted=new Set<number>(),cooking=new Set<number>(),engineering=new Set<number>();
 for(const recipe of recipes){crafted.add(recipe.craftedItem.id);for(const r of recipe.reagents){reagents.add(r.item.id);if(['烹飪','釣魚'].includes(recipe.profession))cooking.add(r.item.id);if(recipe.profession==='工程學')engineering.add(r.item.id);}}
 const sets=new Map<ItemTopic,Set<number>>(itemTopics.filter(t=>t.id!=='all').map(t=>[t.id,new Set()]));
 for(const item of items){
 const c=item.classification,trade=(sub:number)=>c?.classId===7&&c.subclassId===sub,consumable=(subs:number[])=>c?.classId===0&&subs.includes(c.subclassId);
 const match:Partial<Record<ItemTopic,boolean>>={herbs:trade(9),ores:trade(7),cloth:trade(5),leather:trade(6),enchanting:trade(12),elements:trade(10),potions:consumable([1,2,3]),gems:c?.classId===3||gems.has(item.id),cooking:trade(8)||cooking.has(item.id),engineering:trade(1)||engineering.has(item.id),processed:c?.classId===7&&crafted.has(item.id)&&reagents.has(item.id),'rare-materials':([3,5,7].includes(c?.classId??-1)&&reagents.has(item.id)&&['RARE','EPIC','LEGENDARY'].includes(item.quality??''))||highMaterials.has(item.id),recipes:c?.classId===9,raid:raid.has(item.id)||consumable([3]),pvp:pvp.has(item.id)||consumable([0,7]),profession:reagents.has(item.id),quests:c?.classId===12||turnins.has(item.id),ammo:c?.classId===6||(c?.classId===2&&c.subclassId===16)||consumable([0])};
 for(const [topic,yes] of Object.entries(match))if(yes)sets.get(topic as ItemTopic)!.add(item.id);
 }
 return Object.fromEntries([...sets].map(([topic,ids])=>[topic,[...ids].sort((a,b)=>a-b)]));
}
export function topicItemSet(topics:TopicItems|undefined,topic:ItemTopic):Set<number>|null{return topic==='all'?null:new Set(topics?.[topic]??[]);}
