'use client';
import {useI18n} from '@/components/i18n-provider';
import {Box,Button,HStack} from '@chakra-ui/react';
import {Check} from 'lucide-react';
import {toggleQuality,type FilterQuality} from '@/lib/quality-filter';
const options=[{value:'EPIC',label:'紫',name:'史詩',palette:'purple'},{value:'RARE',label:'藍',name:'精良',palette:'blue'},{value:'UNCOMMON',label:'綠',name:'優良',palette:'green'}] as const;
export function QualityMark({active,color}:{active:boolean;color:string}){
 const {t:ui,locale:language}=useI18n();

 return <Box as="span" className="quality-mark" data-active={active?'true':'false'} aria-hidden="true" boxSize="3" position="relative" display="inline-block" flexShrink={0}>
  <Box as="span" className="quality-mark-dot" position="absolute" inset="0" display="grid" placeItems="center"><Box as="span" boxSize="2" borderRadius="full" bg={color}/></Box>
  <Box as="span" className="quality-mark-check" position="absolute" inset="0" display="grid" placeItems="center"><Check size={12}/></Box>
 </Box>;
}
export function QualityFilter({selected,onChange}:{selected:FilterQuality[];onChange:(value:FilterQuality[])=>void}){
 const {t:ui,locale:language}=useI18n();

 const all=selected.length===0;
 return <HStack role="group" aria-label={ui("物品品質篩選（可複選）")} gap="1" flexWrap="wrap">
  <Button size="xs" h="8" px="2.5" variant="ghost" borderWidth="1px" borderColor={all?'black':'transparent'} _dark={{borderColor:all?'white':'transparent'}} bg={all?'bg.muted':'transparent'} color={all?'fg':'fg.muted'} _hover={{bg:'bg.emphasized',color:'fg',boxShadow:'inset 0 0 0 1px var(--chakra-colors-border-emphasized)'}} aria-pressed={all} onClick={()=>onChange([])} className="quality-filter-button" transition="background-color 150ms ease, color 150ms ease, box-shadow 150ms ease"><QualityMark active={all} color="fg.muted"/>{ui("全部")}</Button>
  {ui(options.map(option=>{const active=selected.includes(option.value);return <Button key={option.value} size="xs" h="8" px="2.5" variant="ghost" borderWidth="0" colorPalette={option.palette} bg={active?`${option.palette}.subtle`:'transparent'} color={active?`${option.palette}.fg`:'fg.muted'} _hover={{bg:active?`${option.palette}.muted`:`${option.palette}.subtle`,color:`${option.palette}.fg`,boxShadow:`inset 0 0 0 1px var(--chakra-colors-${option.palette}-500)`,'& .quality-mark-dot > span':{bg:`${option.palette}.500`}}} aria-label={ui(`${option.name}（${option.label}色）`)} title={ui(`${option.name}（${option.label}色，可複選）`)} aria-pressed={active} onClick={()=>onChange(toggleQuality(selected,option.value))} className="quality-filter-button" transition="background-color 150ms ease, color 150ms ease, box-shadow 150ms ease">
   <QualityMark active={active} color={active?`${option.palette}.500`:'fg.muted'}/>{ui(option.name)}
  </Button>;}))}
 </HStack>;
}
