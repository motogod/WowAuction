import {test} from 'node:test';
import assert from 'node:assert/strict';
import {introductionLink,marketOverviewLink,navigationSection} from '../src/lib/site-links';
import {auctionLink} from '../src/lib/auction-link';

test('brand introduction and market overview remain distinct and retain the selected market',()=>{
 const market='tw-house-113';
 assert.equal(introductionLink(),'/');
 assert.equal(marketOverviewLink(),'/market');
 assert.equal(introductionLink(market),'/?market=tw-house-113');
 assert.equal(marketOverviewLink(market),'/market?market=tw-house-113');
 assert.equal(navigationSection('/'),'intro');
 assert.equal(navigationSection('/market'),'home');
 assert.equal(navigationSection('/auctions'),'auctions');
 assert.equal(navigationSection('/growth'),'growth');
 assert.equal(navigationSection('/dungeons'),'dungeons');
 assert.equal(navigationSection('/equipment'),'equipment');
});
test('introduction search links preserve the exact query and market',()=>{
 const url=new URL(auctionLink('tw-house-113','轉化：奧金'),'https://example.test');
 assert.equal(url.pathname,'/auctions');
 assert.equal(url.searchParams.get('market'),'tw-house-113');
 assert.equal(url.searchParams.get('q'),'轉化：奧金');
});
