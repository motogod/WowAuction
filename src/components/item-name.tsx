'use client';
import {useI18n} from '@/components/i18n-provider';
import {Box} from '@chakra-ui/react';
import {itemDisplayName} from '@/lib/locales';
import {itemQualityColors,itemQualityNames,parseItemQuality} from '@/lib/item-quality';
import type {Listing} from '@/lib/model';
export function ItemName({item}:{item:Pick<Listing,'name'|'quality'|'localized'> & {english?:string}}){
 const {t:ui,locale:language}=useI18n();

 const displayName=itemDisplayName(item,language);
 const quality=parseItemQuality(item.quality),colors=quality?itemQualityColors[quality]:null;
 return <Box as="span" color={colors?{base:colors.light,_dark:colors.dark}:'fg'} bg={quality==='COMMON'?{base:'gray.800',_dark:'transparent'}:undefined} px={quality==='COMMON'?'1.5':undefined} py={quality==='COMMON'?'0.5':undefined} borderRadius="sm" title={ui(quality?`${displayName} · ${itemQualityNames[quality]}`:undefined)}>{displayName}</Box>;
}
