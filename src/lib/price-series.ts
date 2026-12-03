export type PricePoint={time:number;price:number|null;quantity:number;value:number;low:number|null;high:number|null};
export const DEMO_DATASET='synthetic-2026-10-29--11-29-v1';
export const DEMO_START=Date.parse('2026-10-29T00:00:00+08:00');
export const DEMO_END=Date.parse('2026-11-30T00:00:00+08:00');
const HOUR=3600000;
export const FEATURED_ITEMS=[2770,12640,2915,13463,12363,2589,10940,13468];
function seed(text:string){let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
export function generateDemoSeries(marketId:string,itemId:number,basePrice:number,baseQuantity:number):PricePoint[]{
 if(!Number.isFinite(basePrice)||basePrice<=0)throw Error('A positive reference price is required');
 let state=seed(`${DEMO_DATASET}:${marketId}:${itemId}`)||1;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const phase=random()*Math.PI*2,trend=(random()-.5)*.5,points:PricePoint[]=[];let noise=0;
 const length=(DEMO_END-DEMO_START)/HOUR;
 for(let i=0;i<length;i++){
 const time=DEMO_START+i*HOUR,localHour=i%24;
 noise=noise*.88+(random()-.5)*.035;
 const weekly=.1*Math.sin(i/(24*7)*Math.PI*2+phase),daily=.035*Math.sin((localHour-16)/24*Math.PI*2);
 const event=.12*Math.exp(-(((i-length*.58)/(24*2))**2));
 const price=Math.max(1,Math.round(basePrice*Math.exp(trend*(i/(length-1)-1)+weekly+daily+noise+event)));
 const activity=.65+.75*(1+Math.cos((localHour-21)/24*Math.PI*2))/2;
 const quantity=Math.max(1,Math.round(Math.max(1,baseQuantity)*activity*(.4+random()*1.2)));
 points.push({time,price,quantity,value:price*quantity,low:Math.max(1,Math.floor(price*(.96+random()*.025))),high:Math.ceil(price*(1.015+random()*.045))});
 }
 return points;
}
export function aggregateDaily(points:PricePoint[]):PricePoint[]{
 const buckets=new Map<number,PricePoint[]>();for(const p of points){const day=Math.floor((p.time+8*HOUR)/(24*HOUR))*24*HOUR-8*HOUR;const bucket=buckets.get(day);if(bucket)bucket.push(p);else buckets.set(day,[p]);}
 return [...buckets].sort((a,b)=>a[0]-b[0]).map(([time,bucket])=>{const valid=bucket.filter(p=>p.price!==null);const quantity=valid.reduce((s,p)=>s+p.quantity,0),value=valid.reduce((s,p)=>s+p.value,0);return {time,price:quantity?value/quantity:null,quantity,value,low:valid.length?Math.min(...valid.map(p=>p.low??p.price!)):null,high:valid.length?Math.max(...valid.map(p=>p.high??p.price!)):null};});
}
export function movingAverages(points:PricePoint[],short:number,long:number,interval:number,month?:number){
 const avg=(i:number,n:number)=>{if(i<n-1)return null;const window=points.slice(i-n+1,i+1);if(window.some(p=>p.price===null)||window.at(-1)!.time-window[0].time!==(n-1)*interval)return null;return window.reduce((s,p)=>s+p.price!,0)/n;};
 return points.map((p,i)=>({...p,maShort:avg(i,short),maLong:avg(i,long),maMonth:month?avg(i,month):null}));
}
