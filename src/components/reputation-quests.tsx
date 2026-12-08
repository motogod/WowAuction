'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Badge,Box,Button,CloseButton,Collapsible,Dialog,HStack,IconButton,Portal,Text} from '@chakra-ui/react';
import {ArrowLeft,ChevronDown} from 'lucide-react';
import {useI18n} from './i18n-provider';
import {ItemInfo} from './item-info-dialog';
import type {Listing} from '@/lib/model';
import type {CraftItem} from '@/lib/crafting';
import {QuestSourceCard} from './quest-source-card';
import {questDetails} from '@/lib/item-info-cache';
import type {QuestDetail} from '@/lib/quest-detail';
import type {ReputationQuest} from '@/lib/reputation';
function QuestRow({quest,onSelect}:{quest:ReputationQuest;onSelect:()=>void}){
 const {t,locale}=useI18n();
 const [detail,setDetail]=useState<QuestDetail|undefined>(()=>questDetails.peek(quest.id,locale));
 const card=useRef<HTMLButtonElement>(null),[visible,setVisible]=useState(false);
 useEffect(()=>{
  const element=card.current;if(!element)return;
  if(typeof IntersectionObserver==='undefined'){setVisible(true);return;}
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:'200px'});
  observer.observe(element);return()=>observer.disconnect();
 },[]);

 useEffect(()=>{if(!visible)return;let active=true;setDetail(questDetails.peek(quest.id,locale));questDetails.get(quest.id,locale).then(value=>{if(active)setDetail(value);}).catch(()=>{});return()=>{active=false;};},[quest.id,locale,visible]);
 return <button ref={card} type="button" className="rep-quest-row" onClick={onSelect}>
  <span className="rep-quest-name">{detail?.title??quest.name??t('任務')}{quest.repeatableTurnIn&&<Badge size="xs" colorPalette="teal" ml="2" verticalAlign="middle" title={t('可重複繳交（經典版參考，實際條件以遊戲內為準）')}>{t('可重複繳交')}</Badge>}</span>
  <span className="rep-quest-level">{quest.level??'—'}</span>
  <span className="rep-quest-points">{quest.points!==null?`+${quest.points}`:'—'}</span>
  <span className="rep-quest-evidence" data-confirmed={quest.confirmed}>{t(quest.confirmed?'永恆已確認':'經典版參考')}</span>
 </button>;
}
export function ReputationQuests({quests,total}:{quests:ReputationQuest[];total:number}){
 const {t}=useI18n();
 const [open,setOpen]=useState(false),[selected,setSelected]=useState<ReputationQuest|null>(null);
 if(!quests.length)return null;
 return <Box mt="3">
  <Collapsible.Root open={open} onOpenChange={event=>setOpen(event.open)} lazyMount unmountOnExit>
   <Collapsible.Trigger asChild><Button size="xs" variant="ghost" px="0" color="teal.fg">{t(open?'收合任務':'查看聲望任務')} ({quests.length})<ChevronDown size={14} style={{transform:open?'rotate(180deg)':'none',transition:'transform 550ms ease'}}/></Button></Collapsible.Trigger>
   <Collapsible.Content overflow="hidden" _open={{animationDuration:'650ms'}} _closed={{animationDuration:'550ms'}} _motionReduce={{animationDuration:'0ms'}}>
    <Box pt="2"><div className="rep-quest-heading" aria-hidden="true"><span>{t('任務名稱')}</span><span><Box as="span" display={{base:'inline',md:'none'}}>{t('等級')}</Box><Box as="span" display={{base:'none',md:'inline'}}>{t('任務等級')}</Box></span><span>{t('聲望')}</span><span>{t('參考依據')}</span></div><ul className="rep-quest-list" aria-label={t('聲望任務')}>{quests.map(quest=><li key={quest.id}><QuestRow quest={quest} onSelect={()=>setSelected(quest)}/></li>)}</ul></Box>
    {quests.length<total&&<Text fontSize="xs" color="fg.muted" mt="2">{t('目前清單僅包含已收錄明細的任務，並非全部聲望任務。')}</Text>}
   </Collapsible.Content>
  </Collapsible.Root>
  <Dialog.Root open={!!selected} onOpenChange={event=>{if(!event.open)setSelected(null);}} placement="center" size="md" scrollBehavior="inside"><Portal><Dialog.Backdrop/><Dialog.Positioner>{selected&&<QuestSession key={selected.id} quest={selected}/>}</Dialog.Positioner></Portal></Dialog.Root>
 </Box>;
}

function QuestSession({quest}:{quest:ReputationQuest}){
 const {t,locale}=useI18n();
 const [history,setHistory]=useState<Listing[]>([]);
 const body=useRef<HTMLDivElement>(null),positions=useRef<number[]>([]),restore=useRef(0);
 const item=history.at(-1);
 useLayoutEffect(()=>{if(body.current)body.current.scrollTop=restore.current;},[item?.itemId]);
 const inspect=(next:Listing)=>{if(next.itemId===item?.itemId)return;positions.current.push(body.current?.scrollTop??0);restore.current=0;setHistory(previous=>[...previous,next]);};
 const navigate=(next:CraftItem)=>inspect({id:String(next.id),itemId:next.id,name:next.name,english:next.english??next.name,localized:next.localized,icon:next.icon??undefined,quality:next.quality,category:'',quantity:0,unitPrice:null,bid:null});
 const back=()=>{restore.current=positions.current.pop()??0;setHistory(previous=>previous.slice(0,-1));};
 return <Dialog.Content mx="4"><Dialog.Header justifyContent="space-between" alignItems="center"><HStack gap="2">{!!history.length&&<IconButton className="item-info-back-enter" size="xs" variant="ghost" aria-label={t('返回')} onClick={back}><ArrowLeft size={18}/></IconButton>}<Dialog.Title>{t(item?'物品介紹':'任務內容')}</Dialog.Title></HStack><Dialog.CloseTrigger asChild position="static"><CloseButton size="sm" aria-label={t('關閉')}/></Dialog.CloseTrigger></Dialog.Header><Dialog.Body ref={body}>{item?<ItemInfo key={`${item.itemId}:${locale}`} item={item} onNavigate={navigate}/>:<QuestSourceCard quest={quest} onNavigate={inspect}/>}</Dialog.Body><Dialog.Footer><Dialog.ActionTrigger asChild><Button size="sm" variant="outline">{t('關閉')}</Button></Dialog.ActionTrigger></Dialog.Footer></Dialog.Content>;
}
