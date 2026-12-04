'use client';
import {useI18n} from '@/components/i18n-provider';
import {Box} from '@chakra-ui/react';
import {money} from '@/lib/model';
export function Price({value,showTooltip=true}:{value:number;showTooltip?:boolean}){
 const {t:ui,locale:language}=useI18n();

 const copper=Math.ceil(value);
 const units=[{amount:Math.floor(copper/10000),color:'#FACC15',border:'#CA8A04'},{amount:Math.floor(copper%10000/100),color:'#a8b2c1',border:'#788596'},{amount:copper%100,color:'#bd7b4b',border:'#96572e'}];
 const visibleUnits=units.filter(unit=>unit.amount!==0);
 if(!visibleUnits.length)visibleUnits.push(units[2]);
 return <Box as="span" className="price-value" role="img" aria-label={ui(money(value))} title={ui(showTooltip?money(value):undefined)} display="inline-flex" alignItems="center" gap="2" whiteSpace="nowrap" fontVariantNumeric="tabular-nums">
  {ui(visibleUnits.map((unit,i)=><Box as="span" className="price-unit" key={i} aria-hidden="true" display="inline-flex" alignItems="center" gap="1"><span className="price-amount">{ui(unit.amount.toLocaleString('zh-TW'))}</span><Box as="span" display="inline-block" flexShrink={0} boxSize="2" borderRadius="full" bg={unit.color} borderWidth="1px" borderColor={unit.border}/></Box>))}
 </Box>;
}
