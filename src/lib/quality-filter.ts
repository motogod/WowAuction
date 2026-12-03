import type {ItemQuality} from './item-quality';
export type FilterQuality=Extract<ItemQuality,'EPIC'|'RARE'|'UNCOMMON'>;
// Empty selection means all qualities, including common, poor and unknown items.
export function toggleQuality(selected:FilterQuality[],quality:FilterQuality):FilterQuality[]{return selected.includes(quality)?selected.filter(q=>q!==quality):[...selected,quality];}
export function matchesQuality(quality:ItemQuality|null|undefined,selected:FilterQuality[]):boolean{return selected.length===0||selected.some(q=>q===quality);}
