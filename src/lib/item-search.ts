import type {Listing} from './model';
type SearchItem=Pick<Listing,'name'|'english'|'itemId'> & Pick<Listing,'localized'>;
export const normalizeItemSearch=(value:string)=>value.normalize('NFKC').trim().toLocaleLowerCase();
export function matchesItemSearch(item:SearchItem,query:string){
 const term=normalizeItemSearch(query);return !term||normalizeItemSearch(`${item.name} ${item.english} ${Object.values(item.localized??{}).map(v=>v?.name??'').join(' ')} ${item.itemId}`).includes(term);
}
export function exactItemSearch(item:SearchItem,query:string){
 const term=normalizeItemSearch(query);return !!term&&[item.name,item.english,...Object.values(item.localized??{}).map(v=>v?.name??''),String(item.itemId)].some(value=>normalizeItemSearch(value)===term);
}
export function compareSearchMatches(a:SearchItem,b:SearchItem,query:string){
 const term=normalizeItemSearch(query);if(!term)return 0;
 return Number(exactItemSearch(b,term))-Number(exactItemSearch(a,term));
}
