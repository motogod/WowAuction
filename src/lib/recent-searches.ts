export const RECENT_SEARCHES_KEY='wow-auction-recent-searches-v1';
export const RECENT_SEARCHES_EVENT='wow-auction-recent-searches-change';
export const RECENT_SEARCHES_LIMIT=6;
export function cleanRecentSearch(value:unknown):string{
 if(typeof value!=='string')return '';
 const term=value.normalize('NFKC').replace(/\s+/g,' ').trim();
 return term.length>0&&term.length<=80?term:'';
}
/** Browser storage is untrusted; preserve display case and deduplicate normalized identities. */
export function parseRecentSearches(raw:string|null):string[]{
 try{const saved=JSON.parse(raw??'null');if(saved?.version!==1||!Array.isArray(saved.terms))return [];
 const seen=new Set<string>(),terms:string[]=[];
 for(const value of saved.terms){const term=cleanRecentSearch(value),key=term.toLowerCase();if(!term||seen.has(key))continue;seen.add(key);terms.push(term);if(terms.length===RECENT_SEARCHES_LIMIT)break;}
 return terms;
 }catch{return [];}
}
export function rememberRecentSearch(terms:string[],value:string):string[]{
 const term=cleanRecentSearch(value);if(!term)return terms;
 return [term,...terms.filter(previous=>previous.toLowerCase()!==term.toLowerCase())].slice(0,RECENT_SEARCHES_LIMIT);
}
