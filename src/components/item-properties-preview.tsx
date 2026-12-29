'use client';
import {useEffect,useRef,useState} from 'react';
import {Box,Button,Skeleton,Stack,Text} from '@chakra-ui/react';
import {useI18n} from './i18n-provider';
import {ItemProperties} from './item-properties';
import {itemDetails} from '@/lib/item-info-cache';
import type {ItemDetail} from '@/lib/item-detail';
import {loadItemProperties} from '@/lib/item-properties-loader';
export function ItemPropertiesPreview({itemId}:{itemId:number}){
 const {t,locale}=useI18n(),container=useRef<HTMLDivElement>(null);
 const [data,setData]=useState<ItemDetail|undefined>(()=>itemDetails.peek(itemId,locale)),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 const [showLoading,setShowLoading]=useState(false);
 useEffect(()=>{setShowLoading(false);if(data||error)return;const timer=setTimeout(()=>setShowLoading(true),150);return()=>clearTimeout(timer);},[data,error,itemId,locale,retry]);
 useEffect(()=>{
  let alive=true;setError(false);const cached=itemDetails.peek(itemId,locale);setData(cached);if(cached)return;
  const load=()=>{void loadItemProperties(itemId,locale).then(result=>{if(alive)setData(result);}).catch(()=>{if(alive)setError(true);});};
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load();}},{rootMargin:'200px'});
  if(container.current)observer.observe(container.current);
  return()=>{alive=false;observer.disconnect();};
 },[itemId,locale,retry]);
 return <Box ref={container}>{data?<ItemProperties data={data}/>:error?<Stack gap="2" align="start"><Text fontSize="sm" color="fg.muted">{t('物品資料暫時無法載入。')}</Text><Button size="xs" variant="outline" onClick={()=>setRetry(n=>n+1)}>{t('重試')}</Button></Stack>:<Box minH="10" aria-busy="true">{showLoading&&<Stack gap="2" py="1"><Skeleton h="3" w="55%"/><Skeleton h="3" w="35%"/></Stack>}</Box>}</Box>;
}
