'use client';
import type {ReactElement} from 'react';
import {Box,HStack,Portal,Text,Tooltip} from '@chakra-ui/react';
import type {GrowthItem} from '@/lib/growth';
import {equipmentRelicAssessment,type SpecializationContext} from '@/lib/equipment-specialization';
import {equipmentStatText} from '@/lib/equipment-stats';
import {itemQualityColors,type ItemQuality} from '@/lib/item-quality';
const qualities:ItemQuality[]=['POOR','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY'];
export function EquipmentSlotTooltip({item,children,context}:{item:GrowthItem|undefined;children:ReactElement;context?:SpecializationContext}){
 if(!item)return children;
 const colors=itemQualityColors[qualities[item.quality]??'COMMON'];
 const stats=[...equipmentStatText(item),...(context?equipmentRelicAssessment(item,context).effects:[]),...(item.dps>0?[`每秒傷害 ${item.dps.toFixed(1)}`]:[]),...(item.armor>0?[`護甲 ${item.armor}`]:[])];
 return <Tooltip.Root openDelay={240} closeDelay={100} closeOnClick closeOnScroll positioning={{placement:'right',strategy:'fixed',gutter:10}}>
  <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
  <Portal><Tooltip.Positioner><Tooltip.Content className="eq-slot-tooltip" bg="bg" color="fg" borderWidth="1px" borderColor="border.emphasized" borderRadius="lg" boxShadow="lg" maxW="min(300px, calc(100vw - 24px))" p="3" zIndex="1400">
   <HStack gap="2" align="center">{item.icon&&<Box as="span" display="block" flexShrink={0} borderWidth="1px" borderRadius="sm" overflow="hidden" style={{borderColor:colors.dark}}><img src={item.icon} width={32} height={32} alt=""/></Box>}<Box><Text fontSize="sm" fontWeight="600" color={{base:colors.light,_dark:colors.dark}}>{item.name}</Text><Text fontSize="xs" color="fg.muted" mt="0.5">需求等級 {item.requiredLevel}</Text></Box></HStack>
   <Text mt="2" fontSize="sm" lineHeight="1.8">{stats.join(' · ')||'此裝備沒有額外數值加成'}</Text>
  </Tooltip.Content></Tooltip.Positioner></Portal>
 </Tooltip.Root>;
}
