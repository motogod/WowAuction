import {test} from 'node:test';
import assert from 'node:assert/strict';
import {POST} from '../src/app/api/notifications/route';
import {GET} from '../src/app/api/day-trends/route';
import * as chart from '../src/app/api/price-chart/route';
test('public notification API rejects preview creation before accessing storage',async()=>{
 const response=await POST(new Request('https://auction.example/api/notifications',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'preview'})}));
 assert.equal(response.status,400);
});
test('public charts reject demo requests and expose no demo seeding handler',async()=>{
 const response=await GET(new Request('https://auction.example/api/day-trends?market=tw-house-110&items=12360&source=demo'));
 assert.equal(response.status,400);
 assert.equal('POST' in chart,false);
});
