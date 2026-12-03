export class BlizzardError extends Error {
 constructor(public status:number,public path:string){super(`Blizzard HTTP ${status}: ${path}`);}
}
const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
export async function createBlizzardClient(requestedRegion?:string){
 const region=requestedRegion??process.env.BLIZZARD_REGION??'tw';
 if(!['tw','us','eu','kr'].includes(region))throw Error('Unsupported region');
 const id=process.env.BLIZZARD_CLIENT_ID,secret=process.env.BLIZZARD_CLIENT_SECRET;
 if(!id||!secret)throw Error('Missing Blizzard credentials');
 const auth=await fetch('https://oauth.battle.net/token',{method:'POST',headers:{Authorization:`Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials',signal:AbortSignal.timeout(30000)});
 if(!auth.ok)throw new BlizzardError(auth.status,'OAuth');
 const {access_token}=await auth.json();
 let nextRequestAt=0;
 return {region,async get(path:string,kind:'static'|'dynamic'='dynamic',locale:string|null='zh_TW',version:'forever'|'classic1x'='forever'){
 for(let attempt=0;attempt<4;attempt++){
 const slot=Math.max(Date.now(),nextRequestAt);nextRequestAt=slot+40;await wait(Math.max(0,slot-Date.now()));
 let response:Response;
 try{response=await fetch(`https://${region}.api.blizzard.com${path}?namespace=${kind}-${version}-${region}${locale?`&locale=${locale}`:''}`,{headers:{Authorization:`Bearer ${access_token}`},signal:AbortSignal.timeout(60000)});}catch{if(attempt===3)throw Error(`Blizzard network failure: ${path}`);await wait(1000*2**attempt);continue;}
 if(response.ok)return {data:await response.json(),modified:response.headers.get('last-modified')};
 if((response.status===429||response.status>=500)&&attempt<3){const retry=Number(response.headers.get('retry-after'));await response.body?.cancel();await wait(Math.min(30000,Math.max(1000*2**attempt,Number.isFinite(retry)?retry*1000:0)));continue;}
 throw new BlizzardError(response.status,path);
 }
 throw Error('Blizzard retry exhausted');
 }};
}
