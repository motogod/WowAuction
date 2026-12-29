import type {Listing} from './model';
type SearchItem=Pick<Listing,'name'|'english'|'itemId'> & Pick<Listing,'localized'>;
export const normalizeItemSearch=(value:string)=>value.normalize('NFKC').trim().toLocaleLowerCase();
// Tooltip punctuation and spacing are separators, not part of the item identity.
const compactItemSearch=(value:string)=>normalizeItemSearch(value).replace(/[\p{P}\p{Z}\s]+/gu,'');
export function matchesItemSearch(item:SearchItem,query:string){
 const term=normalizeItemSearch(query);if(!term)return true;
 const compact=compactItemSearch(term);if(!compact)return false;
 return [item.name,item.english,...Object.values(item.localized??{}).map(v=>v?.name??''),String(item.itemId)].some(value=>compactItemSearch(value).includes(compact));
}
export function exactItemSearch(item:SearchItem,query:string){
 const term=normalizeItemSearch(query);return !!term&&[item.name,item.english,...Object.values(item.localized??{}).map(v=>v?.name??''),String(item.itemId)].some(value=>normalizeItemSearch(value)===term);
}
export function compareSearchMatches(a:SearchItem,b:SearchItem,query:string){
 const term=normalizeItemSearch(query);if(!term)return 0;
 return Number(exactItemSearch(b,term))-Number(exactItemSearch(a,term));
}
