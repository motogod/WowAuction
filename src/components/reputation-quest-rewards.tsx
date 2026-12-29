'use client';
import {Badge,Box,Button,Flex,Stack,Text} from '@chakra-ui/react';
import {useI18n} from './i18n-provider';
import {ItemName} from './item-name';
import {reputationRankNames} from '@/lib/reputation';
import {growthClasses} from '@/lib/growth';
import type {ReputationRewardQuest} from '@/lib/reputation-quest-rewards';
import type {CraftItem} from '@/lib/crafting';
export type ReputationQuestRewardGroup={id:number;name:string;routes:ReputationRewardQuest[]};
export function ReputationQuestRewards({groups,onNavigate}:{groups:ReputationQuestRewardGroup[];onNavigate?:(item:CraftItem)=>void}){
 const {t}=useI18n();
 return <Stack gap="4" aria-label={t('任務／兌換條件')}>{groups.map(group=><Box key={group.id} borderWidth="1px" borderRadius="md" p={{base:3,md:4}}>
  <Flex gap="2" align="center" wrap="wrap" mb="3"><Text fontWeight="600">{group.name} · {t('任務／兌換')}</Text><Badge colorPalette="gray">{t('經典版參考')}</Badge></Flex>
  <Text fontSize="xs" color="fg.muted" mb="3">{t('參考資料不代表永恆目前已開放')}</Text>
  <div className="rep-exchange-table-wrap"><table className="rep-exchange-table"><thead><tr><th>{t('聲望階段')}</th><th>{t('需求道具')}</th><th>{t('任務')}</th></tr></thead><tbody>{[...group.routes].sort((a,b)=>a.minValue-b.minValue||a.id-b.id).map(route=>{
   const classes=growthClasses.filter(cls=>route.classMask&(1<<(cls.id-1)));
   const side=route.raceMask&&route.raceMask&77&&!(route.raceMask&178)?'聯盟':route.raceMask&&route.raceMask&178&&!(route.raceMask&77)?'部落':null;
   return <tr key={route.id}><td><Text fontWeight="500">{t(reputationRankNames[route.minRank])}{route.maxRank>route.minRank?`–${t(reputationRankNames[route.maxRank])}`:''}</Text><Text fontSize="xs" color="fg.muted" mt="1">{t('最低接取等級')} {route.minimumLevel}</Text>{classes.length>0&&<Text fontSize="xs" color="fg.muted" mt="1">{classes.map(cls=>t(cls.name)).join('、')}</Text>}{side&&<Text fontSize="xs" color="fg.muted">{t(side)}</Text>}</td>
    <td><Stack gap="2">{route.costItems.length?route.costItems.map(entry=><Button key={entry.item.id} variant="plain" h="auto" p="0" minH="7" justifyContent="start" gap="2" fontSize="xs" whiteSpace="normal" textAlign="start" onClick={()=>onNavigate?.(entry.item)} disabled={!onNavigate} aria-label={`${t('物品介紹')} · ${entry.item.name}`}><ItemName item={entry.item}/><Text as="span" flexShrink={0} color="fg.muted">× {entry.quantity}</Text></Button>):<Text fontSize="xs" color="fg.muted">{t('無道具需求')}</Text>}</Stack></td>
    <td><a href={route.questUrl} target="_blank" rel="noopener noreferrer" className="rep-exchange-quest-link">{route.title} ↗</a><Flex gap="1" wrap="wrap" mt="2"><Badge size="xs">{t(route.choice?'多件獎勵擇一':'固定獎勵')}</Badge>{route.repeatable&&<Badge size="xs">{t('可重複繳交')}</Badge>}</Flex><Text fontSize="xs" color="fg.muted" mt="2">{t('回報任務')}：{route.enders.map(npc=>npc.name).join('、')||t('未收錄')}</Text>{route.previousQuestId!==0&&<Text fontSize="xs" mt="1"><a href={`https://foreverdb.net/quest/${Math.abs(route.previousQuestId)}`} target="_blank" rel="noopener noreferrer">{t('任務前置關聯')} #{Math.abs(route.previousQuestId)} ↗</a></Text>}{route.skillId>0&&<Text fontSize="xs" color="fg.muted" mt="1">{t('技能需求')} #{route.skillId} · {route.skillValue}</Text>}{(route.conditionId>0||route.raceMask&&!side)&&<Text fontSize="xs" color="fg.muted" mt="1">{t('另有接取條件，請以遊戲內為準')}</Text>}</td></tr>;
  })}</tbody></table></div>
  <Text fontSize="xs" color="fg.muted" mt="3">{t('數量與條件為經典版參考，實際取得請以遊戲內為準。')}</Text>
 </Box>)}</Stack>;
}
