import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBlizzardClient,BlizzardError} from '../src/lib/blizzard';
test('OAuth credentials stay in headers and missing items remain typed 404 errors',async()=>{
 const original=globalThis.fetch;
 const prior={id:process.env.BLIZZARD_CLIENT_ID,secret:process.env.BLIZZARD_CLIENT_SECRET,region:process.env.BLIZZARD_REGION};
 process.env.BLIZZARD_CLIENT_ID='test-client';process.env.BLIZZARD_CLIENT_SECRET='test-secret';process.env.BLIZZARD_REGION='tw';
 const calls:{url:string;headers:Headers}[]=[];
 globalThis.fetch=async(input,init)=>{const url=String(input);calls.push({url,headers:new Headers(init?.headers)});return url.includes('oauth.battle.net')?Response.json({access_token:'test-token'}):Response.json({code:404},{status:404});};
 try{const client=await createBlizzardClient();await assert.rejects(client.get('/data/wow/item/720','static'),(e:unknown)=>e instanceof BlizzardError&&e.status===404);assert.match(calls[1].url,/namespace=static-forever-tw/);assert.equal(calls[1].headers.get('Authorization'),'Bearer test-token');assert(!calls.some(c=>/test-secret|test-token/.test(c.url)));}
 finally{globalThis.fetch=original;for(const [key,value] of Object.entries({BLIZZARD_CLIENT_ID:prior.id,BLIZZARD_CLIENT_SECRET:prior.secret,BLIZZARD_REGION:prior.region})){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});
