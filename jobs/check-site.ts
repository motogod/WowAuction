import {db} from '../src/lib/db';
import assert from 'node:assert/strict';
import {loadItems} from '../src/lib/storage';
const origin=process.env.SITE_URL??'http://localhost:3000';
assert.equal(new URL(origin).hostname,'localhost','Local verification only');
const home=await fetch(origin);assert.equal(home.status,200);
const auctionPage=await fetch(`${origin}/auctions?market=tw-house-114&q=${encodeURIComponent("奧金錠")}`);assert.equal(auctionPage.status,200);
async function query(market:string,q=''){const res=await fetch(`${origin}/api/auctions?${new URLSearchParams({market,q})}`);assert.equal(res.status,200);return res.json();}
const alliance=await query('tw-house-110');assert.equal(alliance.mode,'live');assert.equal(alliance.marketId,'tw-house-110');assert(alliance.listings.length>0);assert(alliance.listings.every((l:{name:string})=>/\p{Script=Han}/u.test(l.name)&&!/^物品\s*#/.test(l.name)));
for(const [id,serverType,faction] of [[110,'pvp','alliance'],[113,'pvp','horde'],[116,'pvp','neutral'],[111,'pve','alliance'],[114,'pve','horde'],[117,'pve','neutral']] as const){const result=await query(`tw-house-${id}`,'2770');assert.equal(result.marketId,`tw-house-${id}`);const selected=result.markets.find((m:{id:string})=>m.id===result.marketId);assert.equal(selected.serverType,serverType);assert.equal(selected.faction,faction);}
const horde=await query('tw-house-113','2770');assert.equal(horde.marketId,'tw-house-113');assert(horde.listings.length>0);assert(horde.listings.every((l:{itemId:number})=>l.itemId===2770));
const ice=await query('tw-house-110','碎冰');assert(ice.listings.some((l:{itemId:number;name:string})=>l.itemId===2915&&l.name==='碎冰者'));
const empty=await query('tw-house-112');assert.equal(empty.listings.length,0);
const metadata=await loadItems();const item=metadata.find(i=>i.nameSource!=='missing'&&i.english&&alliance.listings.some((l:{itemId:number})=>l.itemId===i.id));
assert(item,'No named item available for search verification');
for(const q of [item.name,item.english]){const data=await query('tw-house-110',q);assert(data.listings.some((l:{itemId:number})=>l.itemId===item.id));}
assert.equal(typeof alliance.estimates,'object');
const historyResponse=await fetch(`${origin}/api/trade-history?market=tw-house-110&item=2770`);assert.equal(historyResponse.status,200);const historyData=await historyResponse.json();assert.equal(historyData.kind,'inferred');assert(Array.isArray(historyData.points));
for(const query of ['market=tw-house-110&item=bad','market=invalid&item=2770','market=tw-house-110&item=2770&from=2020-01-01&to=2026-01-01'])assert.equal((await fetch(`${origin}/api/trade-history?${query}`)).status,400);
console.log('Verified homepage, live alliance/horde markets, empty market, item ID and Chinese/English searches.');

if(process.env.STORAGE_DRIVER!=='file')await db().end({timeout:2});
