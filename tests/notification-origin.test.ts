import {test} from 'node:test';
import assert from 'node:assert/strict';
import {POST} from '../src/app/api/notifications/route';
import {emptyAlertRuntime,evaluateAlerts} from '../src/lib/in-app-alerts';
import type {Listing} from '../src/lib/model';

test('notification route accepts the public HTTPS origin behind a proxy and rejects foreign sites',async()=>{
 const original=process.env.APP_URL;
 const site='https://wowauction.moviestogo.app';
 const probe=async(origin:string,fetchSite='same-origin')=>{
  // Invalid action reaches validation without writing reminders or sending notices.
  const response=await POST(new Request('http://web:3000/api/notifications',{
   method:'POST',headers:{origin,'sec-fetch-site':fetchSite,'content-type':'application/json','x-forwarded-host':'foreign.example'},
   body:'{"action":"invalid"}',
  }));
  return response.status;
 };
 try{
  process.env.APP_URL=site+'/';
  assert.equal(await probe(site),400);
  assert.equal(await probe('https://foreign.example'),403);
  assert.equal(await probe('http://web:3000'),403);
  assert.equal(await probe(site,'cross-site'),403);
  delete process.env.APP_URL;
  assert.equal(await probe('http://web:3000'),400);
 }finally{
  if(original===undefined)delete process.env.APP_URL;
  else process.env.APP_URL=original;
 }
});

test('TW PvP Alliance Nexus Crystal at 58g99s96c creates one unread notice below 60g99s',()=>{
 const now=Date.now(),stamp=new Date(now).toISOString();
 const item:Listing={id:'20725',itemId:20725,name:'聯結水晶',english:'Nexus Crystal',category:'附魔',quantity:1,unitPrice:589996,bid:null,
  watchMarket:{id:'tw-house-110',label:'台服',serverType:'pvp',faction:'alliance'},
  priceAlert:{condition:'below',price:609900,updatedAt:stamp}};
 const quote={itemId:item.itemId,marketId:'tw-house-110',price:589996,quantity:1,sourceUpdatedAt:stamp,capturedAt:stamp};
 const result=evaluateAlerts([item],[quote],emptyAlertRuntime(),now);
 assert.equal(result.added.length,1);
 assert.equal(result.runtime.notices[0].read,false);
 assert.equal(evaluateAlerts([item],[quote],result.runtime,now+60000).added.length,0);
});
