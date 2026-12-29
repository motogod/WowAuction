'use client';
import {useI18n} from '@/components/i18n-provider';
import {useEffect,useMemo,useState} from 'react';
import {priceDeviation} from '@/lib/price-deviation';
import {Box,Button,Skeleton,Text} from '@chakra-ui/react';
type Point={time:number;price:number|null};
type Series=Record<string,Point[]>;
type TrendData={series:Series;weeklyAverages:Record<string,number>};
const cache=new Map<string,{at:number}&TrendData>();
export function useDayTrends(market:string,ids:number[],source:'live'|'demo',refresh:number):{series?:Series;weeklyAverages?:Record<string,number>;error?:boolean}{
 const key=`${market}:${source}:${ids.join(',')}:${refresh}`;
 const [result,setResult]=useState<{key:string;series?:Series;weeklyAverages?:Record<string,number>;error?:boolean}>({key:''});
 useEffect(()=>{if(!market||!ids.length)return;const saved=cache.get(key);if(saved&&Date.now()-saved.at<300000){setResult({key,series:saved.series,weeklyAverages:saved.weeklyAverages});return;}let active=true;fetch(`/api/day-trends?${new URLSearchParams({market,items:ids.join(','),source,v:'weekly-v1'})}`).then(async r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{cache.set(key,{at:Date.now(),series:data.series,weeklyAverages:data.weeklyAverages});while(cache.size>24)cache.delete(cache.keys().next().value!);if(active)setResult({key,series:data.series,weeklyAverages:data.weeklyAverages});}).catch(()=>{if(active)setResult({key,error:true});});return()=>{active=false;};},[key,market]);
 return result.key===key?result:{};
}
export function DayTrend({points,loading,error,name,demo,onClick}:{points?:Point[];loading:boolean;error?:boolean;name:string;demo:boolean;onClick:()=>void}){
 const {t:ui,locale:language}=useI18n();

 if(loading)return <Skeleton w="56px" h="18px" ml="auto"/>;
 const valid=(points??[]).filter((p):p is Point&{price:number}=>p.price!==null);
 const min=Math.min(...valid.map(p=>p.price)),max=Math.max(...valid.map(p=>p.price)),start=valid[0]?.time??0;
 const x=(t:number)=>6+(t-start)/Math.max(3600000,(valid.at(-1)?.time??start)-start)*100;
 const y=(p:number)=>max===min?17:29-(p-min)/(max-min)*24;
 const path=valid.map((p,i)=>`${i?'L':'M'}${x(p.time)},${y(p.price)}`).join(' ');
 const delta=valid.length>1?valid.at(-1)!.price-valid[0].price:0;
 const color=delta>0?'red.500':delta<0?'green.500':'fg.muted';
 return <Button className="market-inspect-button market-trend-button" data-has-value={valid.length>0} variant="ghost" h="40px" px="2" py="1" mr="-2" minW="76px" justifyContent="flex-end" onClick={onClick} aria-label={ui(`查看${name}完整趨勢圖`)} title={ui(`查看完整趨勢 · ${demo?'示範：11/29':'今日（台北時間）'} · 紅漲綠跌，灰色持平或僅一筆 · 連線僅表示有效價格點的變化，中間時段不代表有成交紀錄 · 點擊查看完整圖表`)}><span className="market-inspect-content">{ui(valid.length?<Box as="span" color={color} w="56px" h="18px" flexShrink={0}><svg style={{width:56,height:18,minWidth:56,flexShrink:0,display:'block'}} viewBox="0 0 112 34" aria-hidden="true"><path d={path} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>{ui(valid.map((p,i)=><circle key={i} cx={x(p.time)} cy={y(p.price)} r="1.8" fill="currentColor"/>))}</svg></Box>:<Text as="span" fontSize="xs" color="fg.muted">{ui(error?'讀取失敗':'尚無日線')}</Text>)}</span></Button>;
}
export function WeeklyDeviation({currentPrice,weeklyAverage,loading}:{currentPrice:number;weeklyAverage?:number;loading:boolean}){
 const {t:ui,locale:language}=useI18n();

 if(loading)return <Skeleton w="40px" h="4" ml="auto"/>;
 const deviation=priceDeviation(currentPrice,weeklyAverage),rounded=deviation===null?null:Math.round(deviation);
 return <Text className="mobile-numeric-value" data-has-value={rounded!==null} fontSize="sm" fontVariantNumeric="tabular-nums" whiteSpace="nowrap" color={rounded===null||rounded===0?'fg.muted':rounded>0?'red.fg':'green.fg'} title={ui("（現價 ÷ 最近七天真實推估成交均價 − 1）× 100%；均價按推估數量加權，非七日價格漲跌幅。")}>{ui(rounded===null?'—':`${rounded>0?'+':''}${rounded}%`)}</Text>;
}

/** Batch visible watched products by their saved markets, including duplicate item IDs. */
export function useWatchedDayTrends(groups:Record<string,number[]>,source:'live'|'demo',refresh:number){
 const key=JSON.stringify([groups,source,refresh]);
 const [state,setState]=useState<{key:string;markets:Record<string,{series?:Series;weeklyAverages?:Record<string,number>;error?:boolean}>}>({key:'',markets:{}});
 useEffect(()=>{
  let active=true;
  Promise.all(Object.entries(groups).map(async([market,ids])=>{
   const cacheKey=`${market}:${source}:${ids.join(',')}:${refresh}`,saved=cache.get(cacheKey);
   if(saved&&Date.now()-saved.at<300000)return [market,saved] as const;
   try{const response=await fetch(`/api/day-trends?${new URLSearchParams({market,items:ids.join(','),source,v:'weekly-v1'})}`);if(!response.ok)throw Error();const data=await response.json() as TrendData;cache.set(cacheKey,{at:Date.now(),...data});while(cache.size>24)cache.delete(cache.keys().next().value!);return [market,data] as const;}catch{return [market,{error:true}] as const;}
  })).then(entries=>{if(active)setState({key,markets:Object.fromEntries(entries)});});
  return()=>{active=false;};
 },[key]);
 return useMemo(()=>state.key===key?state.markets:{},[state,key]);
}
