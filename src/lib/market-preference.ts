const KEY='wow-auction-market-v1';
export function rememberedMarket():string{
 try{const market=localStorage.getItem(KEY)??'';return /^(tw|us|eu|kr)-house-\d+$/.test(market)?market:'';}catch{return '';}
}
export function rememberMarket(market:string){try{if(/^(tw|us|eu|kr)-house-\d+$/.test(market))localStorage.setItem(KEY,market);}catch{}}
