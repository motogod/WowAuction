'use client';
import {useEffect,useState} from 'react';
import {Badge,Box,Button,Flex,Skeleton,Stack,Text} from '@chakra-ui/react';
import {ItemName} from './item-name';
import {Price} from './price';
import type {Listing} from '@/lib/model';
import type {QuestItemEntry} from '@/lib/quest-item-reference';
import {useI18n} from './i18n-provider';
import {itemDetails,questDetails} from '@/lib/item-info-cache';
import {questReference} from '@/lib/quest-reference';
import type {QuestSource} from '@/lib/acquisition';
import type {ItemDetail} from '@/lib/item-detail';
import type {QuestDetail} from '@/lib/quest-detail';

function QuestItemButton({entry,onInspect}:{entry:QuestItemEntry;onInspect:(item:Listing)=>void}){
 const {locale}=useI18n(),{item,quantity}=entry;
 const [detail,setDetail]=useState<ItemDetail|undefined>(()=>itemDetails.peek(item.id,locale));
 useEffect(()=>{let active=true;setDetail(itemDetails.peek(item.id,locale));itemDetails.get(item.id,locale).then(value=>{if(active)setDetail(value);}).catch(()=>{});return()=>{active=false;};},[item.id,locale]);
 const name=detail?.name??item.name,icon=detail?.icon??item.icon,quality=detail?.quality??item.quality;
 return <Button size="sm" h="auto" py="2" px="2.5" variant="outline" gap="2" whiteSpace="normal" textAlign="left" onClick={()=>onInspect({id:String(item.id),itemId:item.id,name,english:name,icon:icon??'',quality:quality??'COMMON',category:'',quantity:0,unitPrice:null,bid:null})}>{icon&&<img src={icon} alt="" width={26} height={26} style={{borderRadius:3,flexShrink:0}}/>}<ItemName item={{name,english:name,quality}}/><Text as="span" fontSize="xs" color="fg.muted" flexShrink={0}>× {quantity}</Text></Button>;
}

export function QuestSourceCard({quest,onNavigate}:{quest:QuestSource;onNavigate?:(item:Listing)=>void}){
 const {t,locale}=useI18n();
 const [data,setData]=useState<QuestDetail|undefined>(()=>questDetails.peek(quest.id,locale)),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;setError(false);setData(questDetails.peek(quest.id,locale));questDetails.get(quest.id,locale).then(value=>{if(active)setData(value);}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[quest.id,locale,retry]);
 const reference=questReference(quest.id,locale),side=data?.side??quest.side;
 const renderItems=(label:string,entries:QuestItemEntry[])=>!!entries.length&&<Box><Text fontSize="xs" fontWeight="600" mb="2">{t(label)}</Text><Flex gap="2" wrap="wrap">{entries.map(entry=><QuestItemButton key={entry.item.id} entry={entry} onInspect={item=>onNavigate?.(item)}/>)}</Flex></Box>;
 return <><Box py="3" borderBottomWidth="1px"><Stack gap="3">
  <Box><Text fontWeight="600">{data?.title??quest.name??`${t('任務')} #${quest.id}`}</Text><Flex gap="2" wrap="wrap" mt="2">{quest.level!==null&&<Badge>{t('任務等級')} {quest.level}</Badge>}{side&&<Badge colorPalette={side==='horde'?'red':'blue'}>{t(side==='horde'?'部落':'聯盟')}</Badge>}{data?.minimumLevel!==null&&data?.minimumLevel!==undefined&&<Badge>{t('最低接取等級')} {data.minimumLevel}</Badge>}<Badge colorPalette={quest.confirmed?'teal':'gray'}>{t(quest.confirmed?'永恆已確認':'來源參考')}</Badge></Flex></Box>
  {data?<><Text fontSize="xs" color="fg.muted">{t('官方任務資料')} · #{quest.id}{data.area?` · ${data.area}`:''}</Text>{data.description&&<Box><Text fontSize="xs" fontWeight="600" mb="2">{t('任務內容')}</Text><Text fontSize="sm" whiteSpace="pre-wrap" lineHeight="1.9">{data.description}</Text></Box>}</>:error?<Box role="status"><Text fontSize="xs" color="fg.muted">{t('任務詳情暫時無法載入。')}</Text><Button size="xs" variant="outline" mt="2" onClick={()=>setRetry(value=>value+1)}>{t('重試')}</Button></Box>:<Stack gap="2" aria-label={t('載入任務詳情')}><Skeleton h="4" w="60%"/><Skeleton h="14"/></Stack>}
  {data?.rewards&&(data.rewards.experience!==null||data.rewards.money!==null||data.rewards.reputations.length>0)&&<Box borderWidth="1px" borderRadius="md" p="3"><Text fontSize="xs" fontWeight="600" mb="2">{t('任務獎勵')} · {t('官方任務資料')}</Text><Stack gap="1.5" fontSize="sm">{data.rewards.experience!==null&&<Text>{t('經驗值')} +{data.rewards.experience.toLocaleString()}</Text>}{data.rewards.money!==null&&<Flex gap="2" align="center"><Text>{t('金錢')}</Text><Price value={data.rewards.money}/></Flex>}{data.rewards.reputations.map(entry=><Text key={entry.id}>{entry.name} +{entry.value} {t('聲望')}</Text>)}</Stack></Box>}
  {data?.itemReference&&(data.itemReference.required.length+data.itemReference.provided.length+data.itemReference.rewards.length+data.itemReference.choices.length>0||locale==='en'&&data.itemReference.objective)&&<Box bg="bg.subtle" borderWidth="1px" borderRadius="md" p="3"><Text fontSize="xs" color="fg.muted" mb="3">{t('任務道具與目標')} · {t('經典版參考')}</Text><Stack gap="3">{locale==='en'&&data.itemReference.objective&&<Text fontSize="sm">{data.itemReference.objective}</Text>}{renderItems('需求道具',data.itemReference.required)}{renderItems('任務提供道具',data.itemReference.provided)}{renderItems('固定獎勵',data.itemReference.rewards)}{renderItems('可選獎勵（擇一）',data.itemReference.choices)}<Text fontSize="xs" color="fg.muted">{t('經典版任務參考，永恆的道具需求與數量可能不同，請以遊戲內為準。')}</Text><a href={data.itemReference.url} target="_blank" rel="noopener noreferrer" style={{fontSize:12,textDecoration:'underline'}}>{data.itemReference.source}</a></Stack></Box>}
  {reference&&<Box bg="bg.subtle" borderWidth="1px" borderRadius="md" p="3"><Text fontSize="xs" color="fg.muted" mb="2">{t('補充參考')} · {reference.source.name}</Text><Stack gap="1.5" fontSize="sm">{data?.minimumLevel==null&&<Text>{t('最低接取等級')}：{reference.minimumLevel}</Text>}<Text>{t('接取任務')}：{reference.starter}</Text><Text>{t('回報任務')}：{reference.ender}</Text><Text>{t('地點')}：{reference.location} · {reference.coordinates}</Text><Text>{t('前置任務')}：{reference.prerequisite.name}（#{reference.prerequisite.id}）</Text></Stack><Box mt="2"><a href={reference.source.url} target="_blank" rel="noopener noreferrer" style={{fontSize:'12px',textDecoration:'underline'}}>{t('查看參考原文')}</a></Box></Box>}
  <Box><a href={quest.url} target="_blank" rel="noopener noreferrer" style={{fontSize:'12px',color:'var(--chakra-colors-fg-muted)',textDecoration:'underline'}}>{t('來源連結')} · ForeverDB #{quest.id}</a></Box>
 </Stack></Box></>;
}
