'use client';
import {useEffect,useState,type ReactElement} from 'react';
import {Box,HStack,Portal,Text,Tooltip} from '@chakra-ui/react';
import {useI18n} from './i18n-provider';
import {itemDetails} from '@/lib/item-info-cache';
import {loadItemProperties} from '@/lib/item-properties-loader';
import {itemPreviewLines} from '@/lib/item-preview';
import {itemQualityColors,type ItemQuality} from '@/lib/item-quality';
import type {ItemDetail} from '@/lib/item-detail';
type PreviewItem={id:number;name:string;icon?:string|null;quality?:ItemQuality|null;requiredLevel?:number|null};
export function ItemPreviewTooltip({item,children,note}:{item:PreviewItem;children:ReactElement;note?:string}){
 const {t,locale}=useI18n(),[open,setOpen]=useState(false),[entry,setEntry]=useState<{key:string;data:ItemDetail}|null>(null),[failed,setFailed]=useState('');
 const key=`${locale}:${item.id}`,data=entry?.key===key?entry.data:itemDetails.peek(item.id,locale),colors=itemQualityColors[data?.quality??item.quality??'COMMON'];
 useEffect(()=>{
  if(!open)return;let active=true;setFailed('');
  const save=(data:ItemDetail)=>{if(active)setEntry({key,data});};
  const unsubscribe=itemDetails.subscribe(item.id,locale,save),cached=itemDetails.peek(item.id,locale);
  if(cached)save(cached);else void loadItemProperties(item.id,locale).then(save).catch(()=>{if(active)setFailed(key);});
  return()=>{active=false;unsubscribe();};
 },[open,item.id,locale,key]);
 const icon=data?.icon??item.icon,level=data?.requiredLevel??item.requiredLevel;
 return <Tooltip.Root lazyMount unmountOnExit openDelay={300} closeDelay={100} closeOnClick closeOnScroll onOpenChange={details=>setOpen(details.open)} positioning={{placement:'right',strategy:'fixed',gutter:10}}>
  <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
  <Portal><Tooltip.Positioner><Tooltip.Content bg="bg" color="fg" borderWidth="1px" borderColor="border.emphasized" borderRadius="lg" boxShadow="lg" maxW="min(320px, calc(100vw - 24px))" p="3" zIndex="1400">
   <HStack gap="2" align="center">{icon&&<Box as="span" display="block" flexShrink={0} borderWidth="1px" borderRadius="sm" overflow="hidden" style={{borderColor:colors.dark}}><img src={icon} width={32} height={32} alt=""/></Box>}<Box><Text fontSize="sm" fontWeight="600" color={{base:colors.light,_dark:colors.dark}}>{data?.name||item.name}</Text>{level!==undefined&&level!==null&&level>0&&<Text fontSize="xs" color="fg.muted" mt="0.5">{t('需要等級')} {level}</Text>}</Box></HStack>
   {note&&<Text mt="2" fontSize="xs" color="fg.muted">{note}</Text>}
   <Box mt="2" fontSize="sm" lineHeight="1.8">{data?<>{data.binding&&<Text fontSize="xs" color="fg.muted">{t(data.binding)}</Text>}{itemPreviewLines(data).map((line,index)=><Text key={index} color={line.kind==='bonus'?'green.fg':line.kind==='description'?'fg.muted':'fg'} lineClamp={3}>{t(line.text)}</Text>)}{!itemPreviewLines(data).length&&<Text color="fg.muted">{t(data.slot||data.category||'官方未提供額外的物品說明或屬性。')}</Text>}{(data.source==='classic1x'||data.reference)&&<Text fontSize="xs" color="fg.muted" mt="1">{t('來源參考')}</Text>}</>:<Text color="fg.muted">{t(failed===key?'物品資料暫時無法載入。':'讀取物品資訊中…')}</Text>}</Box>
  </Tooltip.Content></Tooltip.Positioner></Portal>
 </Tooltip.Root>;
}
