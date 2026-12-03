'use client';
import {Badge,HStack,Text} from '@chakra-ui/react';
import {ArrowDown,ArrowUp} from 'lucide-react';
import type {PriceAlertRule} from '@/lib/model';
import {useI18n} from './i18n-provider';
import {Price} from './price';
/** Compare two prices; arrows describe the configured condition, not a price movement. */
export function AlertPriceComparison({price,rule,compact=false}:{price:number;rule:PriceAlertRule;compact?:boolean}){
 const {t}=useI18n(),below=rule.condition==='below',Direction=below?ArrowDown:ArrowUp;
 if(compact)return <HStack gap="1.5" flexWrap="wrap" fontSize="xs" aria-label={t(below?'現價低於提醒價':'現價高於提醒價')}><Price value={price}/><Text as="span" fontWeight="700" color="teal.fg" aria-hidden="true">{t(below?'低於':'高於')}</Text><Price value={rule.price}/></HStack>;
 return <Badge alignSelf="start" variant="subtle" colorPalette="teal" gap="1"><Direction size={12} aria-hidden="true"/>{t(below?'已低於提醒價':'已高於提醒價')}</Badge>;
}
