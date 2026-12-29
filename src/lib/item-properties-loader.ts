import {itemDetails} from './item-info-cache';
import {createPriorityInfoLoader} from './priority-info-loader';
import type {Locale} from './locales';
const loader=createPriorityInfoLoader((id,locale)=>itemDetails.get(id,locale as Locale));
export function loadItemProperties(id:number,locale:Locale,priority:'foreground'|'background'='foreground'){
 const cached=itemDetails.peek(id,locale);return cached?Promise.resolve(cached):loader.get(id,locale,priority);
}
export function prefetchItemProperties(id:number,locale:Locale,priority:'foreground'|'background'='background'){
 void loadItemProperties(id,locale,priority).catch(()=>{});
}
