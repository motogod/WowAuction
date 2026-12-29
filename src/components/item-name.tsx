'use client';
import {useI18n} from '@/components/i18n-provider';
import {Box} from '@chakra-ui/react';
import type {CSSProperties} from 'react';
import {itemDisplayName} from '@/lib/locales';
import {itemQualityColors,itemQualityNames,parseItemQuality} from '@/lib/item-quality';
import type {Listing} from '@/lib/model';
export function ItemName({item}:{item:Pick<Listing,'name'|'quality'|'localized'> & {english?:string}}){
 const {t:ui,locale:language}=useI18n();

 const displayName=itemDisplayName(item,language);
 const quality=parseItemQuality(item.quality),colors=quality?itemQualityColors[quality]:null;
 return <Box as="span" data-item-quality={quality??undefined} style={colors?{'--item-quality-light':colors.light,'--item-quality-dark':colors.dark} as CSSProperties:undefined} color={colors?{base:colors.light,_dark:colors.dark}:'fg'} title={ui(quality?`${displayName} · ${itemQualityNames[quality]}`:undefined)}>{displayName}</Box>;
}
