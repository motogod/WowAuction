import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {Listing,Market,Snapshot} from '../src/lib/model';
import {parseWatchlist,toggleWatched,watchMetadata,scopedWatchRows,watchKey,bindLegacyWatches} from '../src/lib/watchlist';
const item=(id:number,price=100):Listing=>({id:String(id),itemId:id,name:`商品${id}`,english:'Item',category:'材料',unitPrice:price,bid:50,quantity:20,icon:'https://example.com/icon.jpg',quality:'EPIC',classification:{classId:7,subclassId:7,className:'商品',subclassName:'金屬',source:'forever'}});
test('watch toggles by item identity, persists metadata, and never stores market prices or stock',()=>{
 const first=toggleWatched([],item(1));assert.equal(first.length,1);assert.equal(first[0].unitPrice,null);assert.equal(first[0].quantity,0);assert.equal(first[0].bid,null);
 const reopened=parseWatchlist(JSON.stringify({version:1,items:first}));assert.equal(reopened[0].name,'商品1');assert.equal(reopened[0].quality,'EPIC');assert.equal(reopened[0].classification?.subclassId,7);
 assert.equal(toggleWatched(reopened,{...item(1),id:'another-listing'}).length,0);
 assert.equal(toggleWatched(first,item(2)).length,2);
});
test('watch parser rejects corrupt records, deduplicates IDs and sanitizes historical prices',()=>{
 for(const raw of [null,'broken','{}','{"version":99,"items":[]}'])assert.deepEqual(parseWatchlist(raw),[]);
 const records=parseWatchlist(JSON.stringify({version:1,items:[item(1),{itemId:-1,name:'bad'},null,{...item(1),icon:'javascript:bad'}]}));
 assert.equal(records.length,1);assert.equal(records[0].icon,undefined);assert.equal(records[0].unitPrice,null);assert.equal(records[0].quantity,0);
});

const alliance:Market={id:'tw-house-110',label:'台灣 PvP 聯盟',faction:'alliance',serverType:'pvp'};
const horde:Market={id:'tw-house-113',label:'台灣 PvP 部落',faction:'horde',serverType:'pvp'};
const snapshot=(market:Market,price:number):Snapshot=>({mode:'live',marketId:market.id,updatedAt:null,markets:[alliance,horde],listings:[item(1,price)]});
test('same item can be followed independently in alliance and horde, surviving browser storage',()=>{
 const saved=toggleWatched(toggleWatched([],item(1),alliance),item(1),horde);
 assert.equal(saved.length,2);assert.notEqual(watchKey(saved[0]),watchKey(saved[1]));
 const restored=parseWatchlist(JSON.stringify({version:2,items:saved}));
 assert.deepEqual(restored.map(i=>i.watchMarket),[alliance,horde]);
 const removed=toggleWatched(restored,item(1),horde);
 assert.equal(removed.length,1);assert.equal(removed[0].watchMarket?.id,alliance.id);
});
test('watch rows, prices and badges stay bound to saved markets rather than the selector',()=>{
 const saved=[...toggleWatched([],item(1),alliance),...toggleWatched([],item(1),horde)];
 const snapshots={[alliance.id]:snapshot(alliance,200),[horde.id]:snapshot(horde,900)};
 const rows=scopedWatchRows(saved,snapshots);
 assert.deepEqual(rows.map(r=>r.min),[200,900]);
 assert.deepEqual(rows.map(r=>r.item.watchMarket?.faction),['alliance','horde']);
 assert.equal(rows[0].source?.marketId,alliance.id);
 // A missing Alliance request must never use the available Horde snapshot.
 const missing=scopedWatchRows(saved,{[horde.id]:snapshots[horde.id]});
 assert.equal(missing[0].min,Infinity);assert.equal(missing[0].source,undefined);assert.equal(missing[0].item.watchMarket?.faction,'alliance');
 assert.equal(missing[1].min,900);
 const wrong=scopedWatchRows(saved,{[alliance.id]:snapshots[horde.id]});assert.equal(wrong[0].min,Infinity);assert.equal(wrong[0].source,undefined);
});
test('legacy records are retained without guessing their market; explicit binding deduplicates',()=>{
 const legacy=parseWatchlist(JSON.stringify({version:1,items:[item(1)]}));
 assert.equal(legacy[0].watchMarket,undefined);
 const rows=scopedWatchRows(legacy,{[horde.id]:snapshot(horde,999)});
 assert.equal(rows[0].min,Infinity);assert.equal(rows[0].source,undefined);
 const bound=bindLegacyWatches([...legacy,...toggleWatched([],item(1),alliance)],alliance);
 assert.equal(bound.length,1);assert.equal(bound[0].watchMarket?.id,alliance.id);
});

test('unlisted watched items retain metadata and never show persisted price or stock',()=>{
 const saved=[{...watchMetadata(item(2,90000)),watchMarket:alliance}];
 const rows=scopedWatchRows(saved,{[alliance.id]:snapshot(alliance,200)});
 assert.equal(rows[0].min,Infinity);assert.equal(rows[0].quantity,0);assert.equal(rows[0].item.unitPrice,null);assert.deepEqual(rows[0].list,[]);assert.equal(rows[0].item.name,'商品2');assert.equal(rows[0].item.watchMarket?.faction,'alliance');
});
