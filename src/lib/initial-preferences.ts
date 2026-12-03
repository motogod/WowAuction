import type {Locale} from './locales';
import type {Region} from './markets';
export const LANGUAGE_KEY='wow-auction-language-v1';
const MARKET_KEY='wow-auction-market-v1';
export type InitialPreferences={region:Region;locale:Locale};
const europe=new Set('AL AD AT AX BY BE BA BG HR CY CZ DK EE FO FI FR DE GI GR GG VA HU IS IE IM IT JE XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SJ SE CH TR UA GB'.split(' '));
export function countryPreferences(country:unknown):InitialPreferences{
 const code=typeof country==='string'?country.toUpperCase():'';
 if(['TW','HK','MO'].includes(code))return {region:'tw',locale:'zh-TW'};
 if(code==='KR')return {region:'kr',locale:'ko'};
 if(europe.has(code))return {region:'eu',locale:'en'};
 return {region:'us',locale:'en'};
}
function savedPreferences():InitialPreferences|undefined{
 try{
  const market=localStorage.getItem(MARKET_KEY),language=localStorage.getItem(LANGUAGE_KEY);
  const region=/^(tw|us|eu|kr)-house-\d+$/.exec(market??'')?.[1] as Region|undefined;
  const locale=['zh-TW','en','ko'].includes(language??'')?language as Locale:undefined;
  if(!region&&!locale)return;
  return {region:region??'us',locale:locale??(region==='tw'?'zh-TW':region==='kr'?'ko':'en')};
 }catch{return;}
}
let lookup:Promise<InitialPreferences>|undefined;
/** Browser-side lookup uses the visitor's public IP, never the server's IP. */
export async function initialPreferences():Promise<InitialPreferences>{
 const saved=savedPreferences();if(saved)return saved;
 lookup??=fetch('https://api.country.is/',{signal:AbortSignal.timeout(4000),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
  .then(async response=>{if(!response.ok)throw Error('Country lookup unavailable');return countryPreferences((await response.json()).country);})
  .catch(()=>countryPreferences(undefined));
 const detected=await lookup;
 // A user may have changed settings while the network request was in flight.
 return savedPreferences()??detected;
}
