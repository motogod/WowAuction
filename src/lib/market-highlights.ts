import {craftProfit} from './craft-profit';
import {lowestPrices} from './material-price-cache';
import type {RecipeEntry} from './recipe-list';

import type {Listing,TradeAverage} from './model';
import {marketRows} from './market-rows';
export const rankingLimit=12;
export function popularTrades(listings:Listing[],catalog:Listing[],averages:Record<string,TradeAverage>){
 const rows=marketRows(listings,catalog,true).filter(row=>(averages[row.item.itemId]?.quantity??0)>0);
 const metrics=rows.map(row=>{const a=averages[row.item.itemId];return {hours:Math.max(0,a.activeHours??0),value:Math.log1p(Math.max(0,a.value)),quantity:Math.log1p(a.quantity)};});
 const max={hours:0,value:0,quantity:0};
 for(const m of metrics)for(const key of ['hours','value','quantity'] as const)max[key]=Math.max(max[key],m[key]);
 // Log scaling reduces the advantage of bulk materials and exceptionally expensive items.
 return rows.map((row,index)=>{const m=metrics[index];const heatScore=100*(.5*(max.hours?m.hours/max.hours:0)+.3*(max.value?m.value/max.value:0)+.2*(max.quantity?m.quantity/max.quantity:0));return {...row,heatScore};})
 .sort((a,b)=>b.heatScore-a.heatScore||a.item.itemId-b.item.itemId).slice(0,rankingLimit);
}

// Compare each item's lowest available buyout, not inflated individual listings or stack totals.
export function highestPricedItems(listings:Listing[]){
 return marketRows(listings.filter(item=>item.quantity>0&&item.unitPrice!==null&&Number.isFinite(item.unitPrice)&&item.unitPrice>0),[],false)
  .sort((a,b)=>b.min-a.min||a.item.itemId-b.item.itemId).slice(0,5);
}

type Demand=Record<number,{uses:number;advanced:number}>;
type Sales=Record<string,{quantity:number;value:number;activeHours?:number;activeDays?:number}>;
export type StapleData={demand:Demand;weekly?:Sales};

export function recipeDemand(recipes:Pick<import('./recipe-list').RecipeEntry,'skill'|'reagents'|'craftedItem'>[]){
 const demand:Demand={};
 for(const recipe of recipes){
  const advanced=recipe.skill!=null?recipe.skill>=275:['EPIC','LEGENDARY'].includes(recipe.craftedItem?.quality??'');
  for(const id of new Set(recipe.reagents.map(r=>r.item.id))){
   const entry=demand[id]??={uses:0,advanced:0};
   entry.uses++;
   if(advanced)entry.advanced++;
  }
 }
 return demand;
}

// Consumables, gems, reagents and trade goods.
const supplyClasses=new Set([0,3,5,7]);

export function staplePrices(listings:Listing[],sales:Sales,demand:Demand,weekly=false){
 const candidates=marketRows(listings.filter(l=>l.quantity>0&&l.unitPrice!==null&&Number.isFinite(l.unitPrice)&&l.unitPrice>0),[],false).flatMap(row=>{
  const {itemId:id,classification:c}=row.item;
  const trade=sales[id],recipes=demand[id];
  if(!trade||trade.quantity<=0||trade.value<=0)return [];
  if(c?!supplyClasses.has(c.classId):!recipes)return [];
  const group=c?c.classId+':'+c.subclassId:'unknown';
  const hours=trade.activeHours??0;
  // Hourly activity substitutes for active days in the 24h preview.
  const consistency=weekly?(trade.activeDays??0)/7:hours/24;
  const turnover=trade.quantity/(trade.quantity+row.quantity*(weekly?7:1));
  const metrics=[trade.value,recipes?.uses??0,trade.quantity,recipes?.advanced??0].map(v=>Math.log1p(v));
  // Discount sparse evidence so one advanced use does not outweigh established demand.
  const advancedShare=recipes?recipes.advanced/(recipes.uses+3):0;
  return [{row,group,metrics,atLeastOneGold:trade.value>=10000*trade.quantity,base:15*consistency+10*turnover+20*advancedShare}];
 });
 // Trade value, recipe breadth, units sold, advanced recipe count.
 const weights=[30,5,5,15];
 const maxima=weights.map((_,i)=>candidates.reduce((max,c)=>Math.max(max,c.metrics[i]),0)||1);
 const ranked=candidates.map(c=>({...c,score:c.metrics.reduce((s,v,i)=>s+weights[i]*v/maxima[i],c.base)}))
  .sort((a,b)=>b.score-a.score||a.row.item.itemId-b.row.item.itemId);
 const counts=new Map<string,number>();
 // Reserve nine slots by volume-weighted sale price, then allow three at any price.
 const selected=new Set<number>();
 for(const reserved of [true,false]){
  let remaining=reserved?9:3;
  for(const {row,group,atLeastOneGold} of ranked){
   const id=row.item.itemId;
   const count=counts.get(group)??0;
   if((reserved&&!atLeastOneGold)||selected.has(id)||count>=3)continue;
   selected.add(id);
   counts.set(group,count+1);
   if(--remaining===0)break;
  }
 }
 return ranked.filter(({row})=>selected.has(row.item.itemId)).map(({row})=>row);
}

// Include sold-out items from the market catalog. Current supply is not sales volume.
export function topSales(listings:Listing[],catalog:Listing[],averages:Record<string,TradeAverage>){
 return marketRows(listings,catalog,true).filter(({item})=>{
  if(!item.classification||!supplyClasses.has(item.classification.classId))return false;
  const sale=averages[item.itemId];
  return sale?.quantity>0&&Number.isFinite(sale.value)&&sale.value>0;
 }).sort((a,b)=>averages[b.item.itemId].value-averages[a.item.itemId].value||a.item.itemId-b.item.itemId).slice(0,rankingLimit);
}

export function topCraftProfits(listings:Listing[],recipes:RecipeEntry[],market:string,equipment=false){
 const prices=lowestPrices(listings);
 const products=new Map(listings.map(item=>[item.itemId,item]));
 const ranked=recipes.flatMap(recipe=>{
  const item=recipe.craftedItem&&products.get(recipe.craftedItem.id);
  if(!item||!recipe.quantity)return [];
  const classification=item.classification??recipe.craftedItem?.classification;
  if(!classification||equipment!==(classification.classId===2||classification.classId===4))return [];
  const {unit,cost,fee,net,percent}=craftProfit(recipe,prices,market);
  if(!unit||fee===null||net===null||net<=0||percent===null)return [];
  return [{item:{...item,unitPrice:unit},min:unit,quantity:recipe.quantity,recipe,cost,fee,net,percent}];
 }).sort((a,b)=>b.net-a.net||a.item.itemId-b.item.itemId);
 // Multiple recipe books may teach the same product. Keep its best margin.
 const seen=new Set<number>();
 return ranked.filter(({item})=>{
  if(seen.has(item.itemId))return false;
  seen.add(item.itemId);
  return true;
 }).slice(0,rankingLimit);
}
