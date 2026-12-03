import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auctionLink} from '../src/lib/auction-link';
import {classifyMarket} from '../src/lib/markets';
test('home auction navigation carries exact market and Chinese search text',()=>{
 const url=new URL(auctionLink('tw-house-114','薩弗隆戰錘'),'http://localhost');
 assert.equal(url.pathname,'/auctions');assert.equal(url.searchParams.get('q'),'薩弗隆戰錘');
 const market=classifyMarket({id:url.searchParams.get('market')!,label:'',faction:'alliance'});
 assert.equal(market.serverType,'pve');assert.equal(market.faction,'horde');
});
test('auction navigation handles empty search and URL-sensitive item names',()=>{
 assert.equal(auctionLink(),'/auctions');
 const url=new URL(auctionLink('tw-house-110','配方：A&B + C'),'http://localhost');assert.equal(url.searchParams.get('q'),'配方：A&B + C');
});
