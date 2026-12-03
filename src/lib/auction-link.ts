export function auctionLink(marketId?:string,query?:string){
 const params=new URLSearchParams();if(marketId)params.set('market',marketId);if(query?.trim())params.set('q',query.trim());
 return `/auctions${params.size?`?${params}`:''}`;
}
