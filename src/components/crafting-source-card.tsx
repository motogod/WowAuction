'use client';
import {Badge,Box,Button,Flex,Stack,Text} from '@chakra-ui/react';
import {useI18n} from './i18n-provider';
import {ItemName} from './item-name';
import {reputationRankNames} from '@/lib/reputation';
import type {CraftingAcquisition} from '@/lib/crafting-acquisition';
import type {CraftItem} from '@/lib/crafting';

export function CraftingSourceCard({source,onNavigate}:{source:CraftingAcquisition;onNavigate?:(item:CraftItem)=>void}){
 const {t}=useI18n(),clues=source.bookSources;
 const summaries=(clues?.summaries??[]).filter(summary=>!clues?.catalogSources.some(entry=>entry.label===summary.label&&(!summary.name||entry.name===summary.name)));
 const hasMethod=!!clues?.quests.length||!!clues?.catalogSources.length||!!summaries.length;
 return <Box borderWidth="1px" borderRadius="md" p="3"><Stack gap="2">
  <Flex gap="2" wrap="wrap"><Badge colorPalette="teal">{t('製作取得')}</Badge><Badge>{source.profession}{source.skill!==null?` ${source.skill}`:''}</Badge>{source.source==='classic1x'&&<Badge>{t('經典版參考')}</Badge>}</Flex>
  {source.book?<><Text fontSize="xs" color="fg.muted">{t('學習配方書')}</Text>{onNavigate?<Button variant="plain" size="sm" h="auto" py="1" px="0" alignSelf="start" textAlign="start" whiteSpace="normal" onClick={()=>onNavigate(source.book!)}><ItemName item={source.book}/></Button>:<ItemName item={source.book}/>}
   <Box mt="1" pl="3" borderLeftWidth="2px"><Text fontSize="xs" color="fg.muted" mb="2">{t('配方書取得方式與條件')}</Text><Stack gap="2" fontSize="sm">
    {clues?.reputations.map(faction=><Box key={faction.id}><Text>{t('聲望門檻')} · {faction.name} · {t(reputationRankNames[faction.rank])}</Text>{faction.reference&&<Badge size="xs">{t('聲望門檻：經典版參考')}</Badge>}{faction.needsReview&&<Badge size="xs">{t('可取得狀態待確認')}</Badge>}</Box>)}
    {clues?.quests.map(quest=><Text key={quest.id}>{t('任務獎勵')} · {quest.name??`${t('任務')} #${quest.id}`}{!quest.confirmed?` · ${t('來源參考')}`:''}</Text>)}
    {clues?.catalogSources.map((entry,index)=><Box key={`${entry.kind}:${entry.id}:${index}`}><Text>{t(entry.label)}{entry.name?` · ${entry.name}`:entry.id?` · #${entry.id}`:''}</Text><Badge size="xs" colorPalette={entry.confirmed?'teal':'gray'}>{t(entry.confirmed?'永恆已確認':entry.referenceLabel??'來源參考')}</Badge></Box>)}
    {summaries.map((entry,index)=><Text key={index}>{t(entry.label)}{entry.name?` · ${entry.name}`:''}{entry.reference?` · ${t('經典版參考')}`:''}</Text>)}
    {!hasMethod&&<Text fontSize="xs" color="fg.muted">{t('配方書的具體取得方式尚待確認。')}</Text>}
   </Stack></Box>
  </>:<Text fontSize="xs" color="fg.muted">{t('已確認製作關聯；學習方式尚未收錄。')}</Text>}
 </Stack></Box>;
}
