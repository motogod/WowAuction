export type NavigationSection='intro'|'home'|'auctions'|'growth'|'recipes'|'dungeons'|'equipment';
export function navigationSection(pathname:string):NavigationSection{
 if(pathname.startsWith('/equipment'))return 'equipment';
 if(pathname.startsWith('/market'))return 'home';
 if(pathname.startsWith('/auctions'))return 'auctions';
 if(pathname.startsWith('/growth'))return 'growth';
 if(pathname.startsWith('/dungeons'))return 'dungeons';
 if(pathname.startsWith('/recipes'))return 'recipes';
 return 'intro';
}
export function introductionLink(marketId?:string){return marketId?`/?${new URLSearchParams({market:marketId})}`:'/';}
export function marketOverviewLink(marketId?:string){return marketId?`/market?${new URLSearchParams({market:marketId})}`:'/market';}
