'use client';
import {useI18n} from '@/components/i18n-provider';
import {startTransition,useEffect,useRef,useState} from 'react';
import {Box,Button,Flex,IconButton,Text} from '@chakra-ui/react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {FilterIndicator} from './filter-indicator';
import {itemTopics,type ItemTopic} from '@/lib/item-topics';
export function TopicFilter({selected,onChange,counts}:{selected:ItemTopic;onChange:(topic:ItemTopic)=>void;counts:Partial<Record<ItemTopic,number>>}){
 const {t:ui,locale:language}=useI18n();

 const [active,setActive]=useState(selected);
 useEffect(()=>setActive(selected),[selected]);
 const group=useRef<HTMLDivElement>(null);
 const scroll=useRef<HTMLDivElement>(null);const [edges,setEdges]=useState({left:false,right:false});
 const update=()=>{const el=scroll.current;if(el)setEdges({left:el.scrollLeft>2,right:el.scrollLeft+el.clientWidth<el.scrollWidth-2});};
 useEffect(()=>{const el=scroll.current;if(!el)return;const observer=new ResizeObserver(update);observer.observe(el);if(el.firstElementChild)observer.observe(el.firstElementChild);update();return()=>observer.disconnect();},[]);
 useEffect(()=>{const el=scroll.current,button=el?.querySelector<HTMLElement>(`[data-topic="${active}"]`);if(el&&button)el.scrollTo({left:Math.max(0,button.offsetLeft-(el.clientWidth-button.offsetWidth)/2),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});},[active]);
 const move=(direction:number)=>scroll.current?.scrollBy({left:direction*Math.max(200,(scroll.current?.clientWidth??300)*.7),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 return <Flex align="center" gap="1" mb="4" minW="0" className="sky-topic-filter" aria-label={ui("商品主題篩選")}><IconButton hideBelow="md" size="sm" variant="ghost" flexShrink={0} aria-label={ui("向左捲動主題")} disabled={!edges.left} onClick={()=>move(-1)}><ChevronLeft size={16}/></IconButton><Box ref={scroll} position="relative" overflowX="auto" minW="0" flex="1" onScroll={update} css={{scrollbarWidth:'none','&::-webkit-scrollbar':{display:'none'}}}><Flex ref={group} position="relative" gap={{base:"1",md:"2"}} w="max-content" align="center" role="group" aria-label={ui("主題分類")}><FilterIndicator group={group} active={active} kind="topic" layoutKey={`${language}:${Object.values(counts).join()}`}/>{ui(itemTopics.map(topic=><Button key={topic.id} data-topic={topic.id} size="sm" fontSize={{base:"xs",md:"sm"}} px={{base:"2.5",md:"3.5"}} gap={{base:"1.5",md:"2"}} flexShrink={0} variant="ghost" colorPalette="teal" borderRadius="full" borderWidth="0" bg={active===topic.id?'teal.subtle':'transparent'} color={active===topic.id?'teal.fg':'fg.muted'} _dark={{color:active===topic.id?'#5EEAD4':'#D4D4D8'}} _hover={{bg:active===topic.id?'teal.muted':'teal.subtle',color:'teal.fg',boxShadow:'inset 0 0 0 1px rgba(13,148,136,0.5)','& [data-topic-count]':{color:'inherit'},_dark:{color:'#99F6E4'}}} fontWeight={active===topic.id?'600':'400'} transition="background-color 150ms ease, color 150ms ease, box-shadow 150ms ease" aria-pressed={active===topic.id} title={ui(topic.description)} onClick={()=>{setActive(topic.id);startTransition(()=>onChange(topic.id));}}>{ui(topic.label)}<Text as="span" data-topic-count="" transition="color 150ms ease" fontSize={{base:"10px",md:"xs"}} fontWeight="400" color={active===topic.id?'teal.fg':'fg.muted'} fontVariantNumeric="tabular-nums">{ui(counts[topic.id]??0)}</Text></Button>))}</Flex></Box><IconButton hideBelow="md" size="sm" variant="ghost" flexShrink={0} aria-label={ui("向右捲動主題")} disabled={!edges.right} onClick={()=>move(1)}><ChevronRight size={16}/></IconButton></Flex>;
}
