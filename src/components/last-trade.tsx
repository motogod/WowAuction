'use client';
import {useI18n} from '@/components/i18n-provider';
import {Button,HStack,Popover,Portal,Stack,Text} from '@chakra-ui/react';
import {Price} from './price';
import type {TradeAverage} from '@/lib/model';
export function elapsedTime(time:string,now:number){
 const timestamp=Date.parse(time);if(!Number.isFinite(timestamp))return '時間未知';
 const minutes=Math.floor(Math.max(0,now-timestamp)/60000);
 if(minutes<1)return '不到 1 分鐘前';
 if(minutes<60)return `${minutes} 分鐘前`;
 const hours=Math.floor(minutes/60);if(hours<24)return `${hours} 小時前`;
 return `${Math.floor(hours/24)} 天前`;
}
export function LastTrade({period,now,kind='last'}:{period?:TradeAverage;now:number;kind?:'average'|'last'}){
 const {t:ui,locale:language}=useI18n();

 if(!period)return <Text fontSize="xs" color="fg.muted">{ui("尚無資料")}</Text>;
 const label=kind==='average'?'成交均價 · 最近 24 小時':'最後成交 · 最近一期';
 const date=(time:string)=>new Date(time).toLocaleString(language==='en'?'en-US':language==='ko'?'ko-KR':'zh-TW',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
 return <Popover.Root lazyMount unmountOnExit positioning={{placement:'bottom-end',gutter:8}}><Popover.Trigger asChild><Button className="market-inspect-button" variant="plain" h="auto" minH="10" px="2" py="1" mr="-2" title={ui(`查看成交資訊 · ${label}`)}  fontWeight="normal" fontSize="sm" aria-label={ui(`查看${label}的時間與件數`)}><span className="market-inspect-content"><Price value={period.avgUnitPrice} showTooltip={false}/></span></Button></Popover.Trigger><Portal><Popover.Positioner><Popover.Content w="max-content" maxW="calc(100vw - 32px)" borderRadius="md" shadow="md"><Popover.Arrow/><Popover.Body p="3"><Stack gap="1.5" fontSize="xs"><Popover.Title fontSize="sm" fontWeight="600">{ui(label)}</Popover.Title>{ui(kind==='last'&&now>0&&<Text>{ui(elapsedTime(period.windowEnd,now))}</Text>)}{ui(kind==='last'&&<HStack gap="4" justify="space-between"><Text color="fg.muted">{ui("紀錄時間")}</Text><Text>{ui(date(period.windowEnd))}</Text></HStack>)}<HStack gap="4" justify="space-between"><Text color="fg.muted">{ui(kind==='average'?'總件數':'該期件數')}</Text><Text>{ui(period.quantity.toLocaleString())}{ui("件")}</Text></HStack><Text color="fg.muted">{ui(kind==='average'?'統計區間':'該期區間')} {ui(date(period.windowStart))} ～ {ui(date(period.windowEnd))}{ui("（台北時間）")}</Text></Stack></Popover.Body></Popover.Content></Popover.Positioner></Portal></Popover.Root>;
}
