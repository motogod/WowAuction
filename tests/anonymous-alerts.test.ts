import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newAnonymousToken,validAnonymousToken,anonymousTokenHash,parseServerAlertItems,updateAnonymousAlerts,createPreviewNotice} from '../src/lib/anonymous-alerts';
import {db} from '../src/lib/db';
import {evaluateAlerts,emptyAlertRuntime,parseAlertRuntime} from '../src/lib/in-app-alerts';
import type {Listing} from '../src/lib/model';
const item:Listing={id:'test',itemId:12360,name:'奧金錠',english:'Arcanite Bar',category:'材料',quantity:0,unitPrice:null,bid:null,watchMarket:{id:'tw-house-110',label:'台服',faction:'horde',serverType:'pve'},priceAlert:{condition:'below',price:500000,updatedAt:'2026-12-03T00:00:00Z'}};
test('anonymous credentials are unique random secrets and only their hashes identify database rows',()=>{
 const a=newAnonymousToken(),b=newAnonymousToken();assert.ok(validAnonymousToken(a));assert.notEqual(a,b);assert.equal(anonymousTokenHash(a).length,64);assert.notEqual(a,anonymousTokenHash(a));
 for(const invalid of ['',null,'a'.repeat(63),'G'.repeat(64),a+'extra'])assert.equal(validAnonymousToken(invalid),false);
});
test('server reminders validate identity and rules, enforce limits, and canonicalize market metadata',()=>{
 const parsed=parseServerAlertItems([item]);assert.equal(parsed?.[0].watchMarket?.faction,'alliance');assert.equal(parsed?.[0].watchMarket?.serverType,'pvp');
 assert.equal(parseServerAlertItems([{...item,priceAlert:undefined}]),null);
 assert.equal(parseServerAlertItems([{...item,watchMarket:undefined}]),null);
 assert.equal(parseServerAlertItems([item,item]),null);
 assert.equal(parseServerAlertItems(Array(201).fill(item)),null);
 assert.equal(parseServerAlertItems([{...item,watchMarket:{...item.watchMarket!,id:'xx-house-110'}}]),null);
 assert.deepEqual(parseServerAlertItems([]),[]);
});
test('preview notices are uniquely identified, explicitly marked as demos and survive serialization',()=>{
 const first=createPreviewNotice(),second=createPreviewNotice();assert.equal(first.demo,true);assert.equal(first.read,false);assert.notEqual(first.id,second.id);
 const restored=parseAlertRuntime(JSON.stringify({...emptyAlertRuntime(),notices:[first,second]}));
 assert.equal(restored.notices.length,2);assert.equal(restored.notices[0].demo,true);assert.equal(restored.notices[0].price,450000);assert.equal(restored.notices[0].rule.createdAt,first.rule.createdAt);
});
test('database isolates anonymous inboxes, serializes concurrent reads, and preserves latches when clearing',{skip:process.env.TEST_POSTGRES_ALERTS!=='1'},async()=>{
 const sql=db(),a=anonymousTokenHash(newAnonymousToken()),b=anonymousTokenHash(newAnonymousToken());
 try{
  const canonical=parseServerAlertItems([item])![0],now=Date.now(),time=new Date(now).toISOString();
  const runtime=evaluateAlerts([canonical],[{marketId:'tw-house-110',itemId:12360,price:400000,quantity:1,sourceUpdatedAt:time,capturedAt:time}],emptyAlertRuntime(),now).runtime;
  for(const hash of [a,b])await sql`INSERT INTO anonymous_alert_users(token_hash,items,runtime) VALUES(${hash},${sql.json([canonical])},${sql.json(runtime)})`;
  const [readA,readB]=await Promise.all([updateAnonymousAlerts(a,{action:'read'}),updateAnonymousAlerts(b,{action:'read',id:'not-this-notice'})]);
  assert.equal(readA.runtime.notices[0].read,true);assert.equal(readB.runtime.notices[0].read,false);
  const preview=await updateAnonymousAlerts(a,{action:'preview'});assert.equal(preview.runtime.notices[0].demo,true);assert.equal(preview.runtime.notices.length,2);
  const reloaded=await updateAnonymousAlerts(a,{action:'read',id:'not-this-notice'});assert.equal(reloaded.runtime.notices[0].demo,true);assert.equal(reloaded.runtime.notices[0].id,preview.runtime.notices[0].id);assert.equal(Object.keys(reloaded.runtime.states).length,1);
  const deleted=await updateAnonymousAlerts(a,{action:'delete',id:preview.runtime.notices[0].id});assert.equal(deleted.runtime.notices.length,1);assert.equal(deleted.runtime.notices[0].demo,undefined);assert.equal(Object.keys(deleted.runtime.states).length,1);
  const afterDelete=await updateAnonymousAlerts(a,{action:'read',id:'not-this-notice'});assert.equal(afterDelete.runtime.notices.length,1);
  const cleared=await updateAnonymousAlerts(a,{action:'clear'});assert.equal(cleared.runtime.notices.length,0);assert.equal(Object.keys(cleared.runtime.states).length,1);
  const cancelled=await updateAnonymousAlerts(a,{action:'sync',items:[]});assert.deepEqual(cancelled.runtime.states,{});
  const previewIds:string[]=[];
  for(let i=0;i<4;i++){const next=await updateAnonymousAlerts(a,{action:'preview'});previewIds.push(next.runtime.notices[0].id);}
  const retained=await updateAnonymousAlerts(a,{action:'read',id:'not-this-notice'});assert.deepEqual(retained.runtime.notices.map(n=>n.id),previewIds.slice(1).reverse());
  const [untouched]=await sql`SELECT items,runtime FROM anonymous_alert_users WHERE token_hash=${b}`;assert.equal(untouched.items.length,1);assert.equal(untouched.runtime.notices.length,1);
 }finally{await sql`DELETE FROM anonymous_alert_users WHERE token_hash IN (${a},${b})`;await sql.end({timeout:2});}
});
