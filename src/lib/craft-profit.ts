import {classifyMarket} from './markets';
import type {RecipeEntry} from './recipe-list';

export function craftProfit(recipe:Pick<RecipeEntry,'craftedItem'|'reagents'|'quantity'|'quantityMax'>,prices:ReadonlyMap<number,number>,market:string){
 const rate=classifyMarket({id:market,label:'',faction:'alliance'}).faction==='neutral'?15:5;
 const unit=recipe.craftedItem&&prices.get(recipe.craftedItem.id);
 let cost=0,known=0;
 for(const {item,quantity} of recipe.reagents){
  const price=prices.get(item.id);
  if(price&&price>0&&quantity>0){known++;cost+=price*quantity;}
 }
 const quantity=recipe.quantity;
 const fixed=quantity&&quantity>0&&(!recipe.quantityMax||recipe.quantityMax===quantity);
 const gross=unit&&unit>0&&fixed?Math.round(unit*quantity):null;
 const fee=gross===null?null:Math.floor(gross*rate/100);
 const net=gross!==null&&fee!==null&&cost>0&&known===recipe.reagents.length?gross-fee-Math.ceil(cost):null;
 return {rate,unit,known,cost,fee,net,percent:net===null?null:net/Math.ceil(cost)*100};
}
