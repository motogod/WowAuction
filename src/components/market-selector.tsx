'use client';
import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {useI18n} from '@/components/i18n-provider';
import {Box,Button,Flex,Text} from '@chakra-ui/react';
import type {Market,ServerType,Faction} from '@/lib/model';
import {realmAppearance} from '@/lib/realm-appearance';
import {serverTypeNames,factionNames,selectableMarkets} from '@/lib/markets';
export function MarketSelector({markets,current,onChange,compact=false}:{markets:Market[];current?:Market;onChange:(change:{serverType?:ServerType;faction?:Faction})=>void;compact?:boolean}){
 const {t:ui,locale:language}=useI18n();

 const choices=selectableMarkets(markets,current),serverTypes=[...new Set(choices.map(m=>m.serverType??'unknown'))];
 const serverTypeIndex=Math.max(0,serverTypes.indexOf(current?.serverType??'unknown'));
 const factionChoices=choices.filter(m=>m.serverType===current?.serverType);
 const factionIndex=Math.max(0,factionChoices.findIndex(m=>m.faction===current?.faction));
 const changeSelection=onChange;
 const serverTabsRef=useRef<HTMLDivElement>(null);
 const [serverTabsWidth,setServerTabsWidth]=useState<number>();
 const serverTypesKey=serverTypes.join(',');
 useLayoutEffect(()=>{
  const element=serverTabsRef.current;
  if(!element)return;
  // offsetWidth ignores the dialog opening scale; transformed measurements can create a false overflow.
  const measure=()=>setServerTabsWidth(element.offsetWidth);
  measure();
  const observer=new ResizeObserver(measure);
  observer.observe(element);
  return()=>observer.disconnect();
 },[serverTypesKey,language]);
 return <Flex className="market-selector" style={{'--market-server-count':serverTypes.length||2,'--market-faction-count':factionChoices.length||3,'--market-server-index':serverTypeIndex,'--market-faction-index':factionIndex} as CSSProperties} gap={{base:"2",sm:"4"}} wrap={{base:"nowrap",sm:"wrap"}} direction="row" align="end" w={{base:"full",sm:"auto"}} flexShrink={0}>
     <Box flex={{base:`${serverTypes.length||2} 1 0%`,sm:"0 0 auto"}} minW="0" maxW="full">
      {ui(!compact&&<Text fontSize={{base:"xs",sm:"sm"}} fontWeight="500" mb="2">{ui("伺服器類型")}</Text>)}
      <Box w={{base:"full",sm:serverTabsWidth?`${serverTabsWidth}px`:"max-content"}} maxW="full" overflowX="auto" overflowY="hidden" css={{scrollbarWidth:"none","&::-webkit-scrollbar":{display:"none"}}} bg="bg.muted" borderRadius="md" transition="width 320ms cubic-bezier(.2,.8,.2,1)" _motionReduce={{transition:'none'}}>
      <Box ref={serverTabsRef} role="group" aria-label={ui("伺服器類型")} position="relative" display="grid" gridTemplateColumns={{base:`repeat(${serverTypes.length||2}, minmax(0, 1fr))`,sm:`repeat(${serverTypes.length||2}, minmax(64px, 1fr))`}} gap="1" p="1" bg="bg.muted" borderRadius="md" isolation="isolate" w={{base:"full",sm:"max-content"}}>
       {ui(current&&<Box data-market-highlight="server" position="absolute" pointerEvents="none" top="1" bottom="1" left="1" w={`calc((100% - 8px - ${(serverTypes.length-1)*4}px) / ${serverTypes.length||2})`} transform={`translateX(calc(${serverTypeIndex} * (100% + 4px)))`} bg={realmAppearance(current.serverType).background} borderRadius="sm" transition="transform 160ms cubic-bezier(.2,.8,.2,1), background-color 160ms ease" willChange="transform" _motionReduce={{transition:"none"}}/>)}
       {ui(serverTypes.map(type=><Button key={type} type="button" variant="plain" h="8" minW="0" position="relative" overflow="hidden" borderRadius="sm" fontSize={{base:"11px",sm:"sm"}} px={{base:"1",sm:"3"}} justifyContent="center" color={current?.serverType===type?'white':'fg'} fontWeight={current?.serverType===type?'600':'400'} aria-pressed={current?.serverType===type} disabled={!current} onClick={()=>changeSelection({serverType:type})} _hover={{bg:current?.serverType===type?'whiteAlpha.100':`color-mix(in srgb, ${realmAppearance(type).background} 25%, transparent)`,'& [data-market-icon]':{opacity:current?.serverType===type?1:0.65}}} transition="color 120ms ease, background-color 150ms ease" _motionReduce={{transition:'none'}}>{ui(realmAppearance(type).icon&&<Box data-market-icon="" position="absolute" zIndex="0" right="-10px" top="50%" transform="translateY(-50%)" w="30px" h="38px" pointerEvents="none" opacity={current?.serverType===type?1:0.3} transition="opacity 150ms" aria-hidden="true"><img src={realmAppearance(type).icon} alt="" width={30} height={38} style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}}/></Box>)}<Box as="span" position="relative" zIndex="1" textAlign="center" minW="0" truncate textShadow={current?.serverType===type?'0 1px 3px rgba(0,0,0,0.6)':undefined}>{ui(serverTypeNames[type])}</Box></Button>))}
      </Box>
      </Box>
     </Box>
     <Box flex={{base:`${factionChoices.length||3} 1 0%`,sm:"0 0 auto"}} minW="0" maxW="full">
      {ui(!compact&&<Text fontSize={{base:"xs",sm:"sm"}} fontWeight="500" mb="2">{ui("陣營")}</Text>)}
      <Box role="group" aria-label={ui("陣營")} position="relative" display="grid" gridTemplateColumns={{base:`repeat(${factionChoices.length||3}, minmax(0, 1fr))`,sm:`repeat(${factionChoices.length||3}, minmax(64px, 1fr))`}} gap="1" p="1" bg="bg.muted" borderRadius="md" isolation="isolate" w={{base:'full',xl:'auto'}}>
       {ui(current&&<Box data-market-highlight="faction" position="absolute" pointerEvents="none" top="1" bottom="1" left="1" w={`calc((100% - 8px - ${(factionChoices.length-1)*4}px) / ${factionChoices.length||3})`} transform={`translateX(calc(${factionIndex} * (100% + 4px)))`} bg={current.faction==='alliance'?'#1d4e89':current.faction==='horde'?'#9c2626':'#946200'} borderRadius="sm" transition="transform 160ms cubic-bezier(.2,.8,.2,1), background-color 160ms ease" willChange="transform" _motionReduce={{transition:"none"}}/>)}
       {ui(factionChoices.map(m=><Button key={m.faction} type="button" variant="plain" h="8" minW="0" position="relative" overflow="hidden" borderRadius="sm" fontSize={{base:"11px",sm:"sm"}} px={{base:"1",sm:"3"}} justifyContent="center" color={current?.faction===m.faction?'white':'fg'} fontWeight={current?.faction===m.faction?'600':'400'} aria-pressed={current?.faction===m.faction} onClick={()=>changeSelection({faction:m.faction})} _hover={{bg:current?.faction===m.faction?'whiteAlpha.100':`color-mix(in srgb, ${m.faction==='alliance'?'#1d4e89':m.faction==='horde'?'#9c2626':'#946200'} 25%, transparent)`,'& [data-market-icon]':{opacity:current?.faction===m.faction?1:0.65}}} transition="color 120ms ease, background-color 150ms ease" _motionReduce={{transition:'none'}}>{ui(m.faction!=='neutral'&&<Box data-market-icon="" position="absolute" zIndex="0" right="-10px" top="50%" transform="translateY(-50%)" w="30px" h="38px" pointerEvents="none" opacity={current?.faction===m.faction?1:0.3} filter={current?.faction===m.faction?'contrast(1.25) saturate(1.15)':undefined} transition="opacity 150ms" aria-hidden="true"><img src={`/factions/${m.faction}.png`} alt="" width={29} height={36} style={{width:'100%',height:'100%',objectFit:'contain'}}/></Box>)}<Box as="span" position="relative" zIndex="1" textAlign="center" minW="0" truncate textShadow={current?.faction===m.faction?'0 1px 3px rgba(0,0,0,0.6)':undefined}>{ui(m.faction==='neutral'?'中立':factionNames[m.faction])}</Box></Button>))}
      </Box>
     </Box>
 </Flex>;
}
