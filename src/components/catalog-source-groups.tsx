'use client';
import {useState} from 'react';
import {Badge,Box,Button,Collapsible,Flex,Stack,Text} from '@chakra-ui/react';
import {useI18n} from './i18n-provider';
import {catalogSourcesForDisplay,type CatalogAcquisitionSource} from '@/lib/acquisition';

/** Keep source types compact without losing individual identities or evidence status. */
export function CatalogSourceGroups({sources}:{sources:CatalogAcquisitionSource[]}){
 const {t:ui,locale}=useI18n();
 const [expanded,setExpanded]=useState<Record<string,boolean>>({});
 const groups=new Map<string,{label:string;entries:CatalogAcquisitionSource[]}>();
 for(const source of catalogSourcesForDisplay(sources)){
  const group=groups.get(source.kind)??{label:source.label,entries:[]};
  group.entries.push(source);groups.set(source.kind,group);
 }
 return <Stack gap="3">{[...groups].map(([kind,group])=>{
  const evidence=new Map<string,CatalogAcquisitionSource[]>();
  for(const entry of group.entries){
   const status=entry.confirmed?'永恆已確認':entry.referenceLabel??'來源參考';
   const entries=evidence.get(status)??[];entries.push(entry);evidence.set(status,entries);
  }
  return <Box key={kind} py="2" borderBottomWidth="1px">
   <Stack gap="2">{[...evidence].map(([status,entries],index)=>{
    const key=`${kind}:${status}`,open=expanded[key]??false;
    return <Box key={status}>
     <Flex gap="2" align="center" mb="2" wrap="wrap">
      {index===0&&<Badge colorPalette="teal">{ui(group.label)}</Badge>}
      <Text as="span" fontSize="xs" color="fg.muted">{ui(status)}</Text>
     </Flex>
     <Text lineHeight="1.7" overflowWrap="anywhere">{entries.slice(0,5).map(entry=>entry.name).filter(Boolean).join(locale==='zh-TW'?'、':', ')}</Text>
     {entries.length>5&&<Collapsible.Root open={open} onOpenChange={event=>setExpanded(value=>({...value,[key]:event.open}))} lazyMount unmountOnExit>
      <Collapsible.Content overflow="hidden" _open={{animationDuration:'650ms',animationTimingFunction:'ease-in-out'}} _closed={{animationDuration:'550ms',animationTimingFunction:'ease-in-out'}} _motionReduce={{animationDuration:'0ms'}}>
       <Text lineHeight="1.7" overflowWrap="anywhere">{entries.slice(5).map(entry=>entry.name).filter(Boolean).join(locale==='zh-TW'?'、':', ')}</Text>
      </Collapsible.Content>
      <Collapsible.Trigger asChild><Button size="xs" variant="plain" mt="1">{ui(open?'收合':'顯示更多來源')}{!open?` (${entries.length})`:''}</Button></Collapsible.Trigger>
     </Collapsible.Root>}

    </Box>;
   })}</Stack>
  </Box>;
 })}</Stack>;
}
