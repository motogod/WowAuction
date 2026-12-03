'use client';
import {useI18n} from '@/components/i18n-provider';
import {Badge,Box,HStack} from '@chakra-ui/react';
import type {Market} from '@/lib/model';
import {realmAppearance} from '@/lib/realm-appearance';
import {serverTypeNames,factionNames} from '@/lib/markets';
export function MarketBadges({market}:{market:Market}){
 const {t:ui,locale:language}=useI18n();

 const region=market.id.split('-')[0];
 const regionName=({tw:'台服',us:'美服',eu:'歐服',kr:'韓服'} as Record<string,string>)[region]??region.toUpperCase();
 const type=serverTypeNames[market.serverType??'unknown'];
 const faction=market.faction==='neutral'?'中立':factionNames[market.faction];
 const palette=market.faction==='alliance'?'blue':market.faction==='horde'?'red':'yellow';
 const background=realmAppearance(market.serverType).background;
 return <>
  <Badge display={{base:'inline-flex',lg:'none'}} bg={background} color="white" variant="solid" whiteSpace="nowrap" flexShrink={0} gap="1" aria-label={ui(`${regionName}・${type}・${faction}`)}>
   {ui(regionName)}<Box as="span" opacity="0.6" aria-hidden="true">·</Box>{ui(type)}<Box as="span" opacity="0.6" aria-hidden="true">·</Box><Box as="span" boxSize="1.5" flexShrink={0} borderRadius="full" bg={`${palette}.300`} aria-hidden="true"/>{ui(faction)}
  </Badge>
  <HStack display={{base:'none',lg:'flex'}} gap="2" flexWrap="nowrap" aria-label={ui(`${regionName}・${type}・${faction}`)}>
   <Badge colorPalette="teal" variant="subtle" whiteSpace="nowrap">{ui(regionName)}</Badge>
   <Badge bg={background} color="white" variant="solid" whiteSpace="nowrap">{ui(type)}</Badge>
   <Badge colorPalette={palette} variant="subtle" whiteSpace="nowrap">{ui(faction)}</Badge>
  </HStack>
 </>;
}
