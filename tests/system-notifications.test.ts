import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {parseNotificationSeen,unseenSystemNotices,systemNotificationPayload} from '../src/lib/system-notifications';
import type {AlertNotice} from '../src/lib/in-app-alerts';
const notice:AlertNotice={id:'unique',item:{id:'item',itemId:12360,name:'奧金錠',english:'Arcanite Bar',category:'材料',quantity:0,unitPrice:null,bid:null},market:{id:'tw-house-110',label:'台服・PvP・聯盟',faction:'alliance',serverType:'pvp'},price:450000,rule:{condition:'below',price:500000,updatedAt:new Date().toISOString()},createdAt:new Date().toISOString(),sourceUpdatedAt:new Date().toISOString(),read:false};
test('system notification selection excludes read and previously delivered notices across reloads',()=>{
 assert.deepEqual(unseenSystemNotices([notice,{...notice,id:'read',read:true},{...notice,id:'new'}],['unique']).map(n=>n.id),['new']);
 assert.deepEqual(parseNotificationSeen('invalid'),[]);assert.deepEqual(parseNotificationSeen('{}'),[]);
 assert.deepEqual(parseNotificationSeen('[1,"unique",null]'),['unique']);
 assert.equal(parseNotificationSeen(JSON.stringify(Array.from({length:600},(_,i)=>String(i)))).length,500);
});
test('system notification keeps the exact market and item search with localized price text',()=>{
 const zh=systemNotificationPayload(notice,'zh-TW');assert.match(zh.body,/45 金/);assert.match(zh.body,/50 金/);assert.match(zh.title,/奧金錠/);
 const params=new URL(zh.url,'https://example.test').searchParams;assert.equal(params.get('market'),'tw-house-110');assert.equal(params.get('q'),'奧金錠');assert.equal(params.get('alert'),'1');
 const en=systemNotificationPayload(notice,'en');assert.match(en.title,/Arcanite Bar/);assert.match(en.body,/45 g/);assert.doesNotMatch(en.body,/金/);
});
test('notification worker focuses the matching app and rejects external navigation',async()=>{
 const handlers:Record<string,Function>={},actions:string[]=[];let work:Promise<void>|undefined;
 const self={location:{origin:'https://example.test'},addEventListener:(type:string,fn:Function)=>handlers[type]=fn,clients:{matchAll:async()=>[{url:'https://example.test/',navigate:async(url:string)=>actions.push(url),focus:async()=>actions.push('focus')}],openWindow:async()=>actions.push('new window')}};
 vm.runInNewContext(await readFile('public/notification-sw.js','utf8'),{self,URL,fetch:async()=>{actions.push('read');}});
 const event=(url:string)=>({notification:{close:()=>actions.push('close'),data:{url,id:'unique'}},waitUntil:(value:Promise<void>)=>work=value});
 handlers.notificationclick(event('https://evil.test/auctions'));assert.deepEqual(actions,['close']);
 actions.length=0;handlers.notificationclick(event('/auctions?market=tw-house-110&q=test'));await work;
 assert.deepEqual(actions,['close','https://example.test/auctions?market=tw-house-110&q=test','focus','read']);
});
