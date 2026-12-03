'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import {Box,HStack,Stack,Text} from '@chakra-ui/react';
import {PackageSearch} from 'lucide-react';
import {useI18n} from './i18n-provider';
import {ItemName} from './item-name';
import {itemQualityColors,itemQualityNames,parseItemQuality} from '@/lib/item-quality';
import {itemDetails} from '@/lib/item-info-cache';
import type {Listing} from '@/lib/model';

export function AlertItemSummary({item,compact=false}:{item:Listing;compact?:boolean}){
 const {t:ui,locale:language}=useI18n();

 const [detail,setDetail]=useState(()=>itemDetails.peek(item.itemId,language));
 const [imageError,setImageError]=useState(false);
 useEffect(()=>{
  setDetail(itemDetails.peek(item.itemId,language));
  if(language==='zh-TW'&&item.icon&&item.quality)return;
  let active=true;itemDetails.get(item.itemId,language).then(value=>{if(active)setDetail(value);}).catch(()=>{});
  return()=>{active=false;};
 },[item.itemId,item.icon,item.quality,language]);
 const icon=detail?.icon??item.icon,quality=parseItemQuality(detail?.quality??item.quality);
 const colors=quality?itemQualityColors[quality]:null,category=detail?.category??item.category;
 const glow=!!icon&&!imageError&&!!quality&&!['POOR','COMMON'].includes(quality);
 return <HStack gap={compact?"2":"3"} align="center"><Box className="item-quality-frame item-quality-frame-compact" data-quality={glow?quality:undefined} style={colors?{'--item-frame-light':colors.light,'--item-frame-dark':colors.dark} as CSSProperties:undefined} boxSize={compact?"8":"10"} flexShrink={0} borderWidth="1px" borderRadius="md" bg="bg.muted"><Box boxSize="full" borderRadius="inherit" overflow="hidden" display="grid" placeItems="center">{ui(icon&&!imageError?<img src={icon} alt="" width={compact?32:40} height={compact?32:40} onError={()=>setImageError(true)}/>:<PackageSearch size={compact?16:20}/>)}</Box></Box><Stack gap="0.5" minW="0"><Text fontSize={compact?"xs":"sm"} fontWeight="600" overflowWrap="anywhere"><ItemName item={detail??item}/></Text>{ui((quality||category)&&<Text fontSize={compact?"11px":"xs"} color="fg.muted">{ui([quality?itemQualityNames[quality]:null,category].filter(Boolean).join(' · '))}</Text>)}</Stack></HStack>;
}
