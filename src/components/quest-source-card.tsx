'use client';
import {useEffect,useState} from 'react';
import {Badge,Box,Button,Flex,Skeleton,Stack,Text} from '@chakra-ui/react';
import {useI18n} from './i18n-provider';
import {questDetails} from '@/lib/item-info-cache';
import {questReference} from '@/lib/quest-reference';
import type {QuestSource} from '@/lib/acquisition';
import type {QuestDetail} from '@/lib/quest-detail';

export function QuestSourceCard({quest}:{quest:QuestSource}){
 const {t,locale}=useI18n();
 const [data,setData]=useState<QuestDetail|undefined>(()=>questDetails.peek(quest.id,locale)),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;setError(false);setData(questDetails.peek(quest.id,locale));questDetails.get(quest.id,locale).then(value=>{if(active)setData(value);}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[quest.id,locale,retry]);
 const reference=questReference(quest.id,locale),side=data?.side??quest.side;
 return <Box py="3" borderBottomWidth="1px"><Stack gap="3">
  <Box><Text fontWeight="600">{data?.title??quest.name??`${t('任務')} #${quest.id}`}</Text><Flex gap="2" wrap="wrap" mt="2">{quest.level!==null&&<Badge>{t('任務等級')} {quest.level}</Badge>}{side&&<Badge colorPalette={side==='horde'?'red':'blue'}>{t(side==='horde'?'部落':'聯盟')}</Badge>}{data?.minimumLevel!==null&&data?.minimumLevel!==undefined&&<Badge>{t('最低接取等級')} {data.minimumLevel}</Badge>}<Badge colorPalette={quest.confirmed?'teal':'gray'}>{t(quest.confirmed?'永恆已確認':'來源參考')}</Badge></Flex></Box>
  {data?<><Text fontSize="xs" color="fg.muted">{t('官方任務資料')} · #{quest.id}{data.area?` · ${data.area}`:''}</Text>{data.description&&<Box><Text fontSize="xs" fontWeight="600" mb="2">{t('任務內容')}</Text><Text fontSize="sm" whiteSpace="pre-wrap" lineHeight="1.9">{data.description}</Text></Box>}</>:error?<Box role="status"><Text fontSize="xs" color="fg.muted">{t('任務詳情暫時無法載入。')}</Text><Button size="xs" variant="outline" mt="2" onClick={()=>setRetry(value=>value+1)}>{t('重試')}</Button></Box>:<Stack gap="2" aria-label={t('載入任務詳情')}><Skeleton h="4" w="60%"/><Skeleton h="14"/></Stack>}
  {reference&&<Box bg="bg.subtle" borderWidth="1px" borderRadius="md" p="3"><Text fontSize="xs" color="fg.muted" mb="2">{t('補充參考')} · {reference.source.name}</Text><Stack gap="1.5" fontSize="sm">{data?.minimumLevel==null&&<Text>{t('最低接取等級')}：{reference.minimumLevel}</Text>}<Text>{t('接取任務')}：{reference.starter}</Text><Text>{t('回報任務')}：{reference.ender}</Text><Text>{t('地點')}：{reference.location} · {reference.coordinates}</Text><Text>{t('前置任務')}：{reference.prerequisite.name}（#{reference.prerequisite.id}）</Text></Stack><Box mt="2"><a href={reference.source.url} target="_blank" rel="noopener noreferrer" style={{fontSize:'12px',textDecoration:'underline'}}>{t('查看參考原文')}</a></Box></Box>}
  <Box><a href={quest.url} target="_blank" rel="noopener noreferrer" style={{fontSize:'12px',color:'var(--chakra-colors-fg-muted)',textDecoration:'underline'}}>{t('來源連結')} · ForeverDB #{quest.id}</a></Box>
 </Stack></Box>;
}
