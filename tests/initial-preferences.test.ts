import {test} from 'node:test';
import assert from 'node:assert/strict';
import {countryPreferences,initialPreferences,LANGUAGE_KEY} from '../src/lib/initial-preferences';
test('IP country defaults cover Taiwan Hong Kong Macau Korea Europe and fallback',()=>{
 for(const code of ['TW','HK','MO'])assert.deepEqual(countryPreferences(code),{region:'tw',locale:'zh-TW'});
 assert.deepEqual(countryPreferences('KR'),{region:'kr',locale:'ko'});
 for(const code of ['GB','DE','FR','NO','CH','PL'])assert.deepEqual(countryPreferences(code),{region:'eu',locale:'en'});
 for(const code of ['US','JP','CN',undefined,'XX'])assert.deepEqual(countryPreferences(code),{region:'us',locale:'en'});
});
test('stored combinations bypass IP and an in-flight lookup cannot overwrite manual choices',async()=>{
 const originalFetch=globalThis.fetch,storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const values=new Map<string,string>();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>values.get(key)??null}});
 try{
  values.set('wow-auction-market-v1','eu-house-114');values.set(LANGUAGE_KEY,'ko');
  globalThis.fetch=async()=>{throw Error('Stored preferences must skip network');};
  assert.deepEqual(await initialPreferences(),{region:'eu',locale:'ko'});
  values.clear();let resolve!:(r:Response)=>void;let calls=0;
  globalThis.fetch=()=>{calls++;return new Promise<Response>(r=>resolve=r);};
  const first=initialPreferences(),second=initialPreferences();
  values.set('wow-auction-market-v1','tw-house-110');values.set(LANGUAGE_KEY,'en');
  resolve(Response.json({country:'KR'}));
  assert.deepEqual(await first,{region:'tw',locale:'en'});assert.deepEqual(await second,{region:'tw',locale:'en'});assert.equal(calls,1);
 }finally{globalThis.fetch=originalFetch;if(storage)Object.defineProperty(globalThis,'localStorage',storage);else Reflect.deleteProperty(globalThis,'localStorage');}
});
