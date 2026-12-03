'use client';
import {useI18n} from '@/components/i18n-provider';
import {startTransition,useEffect,useId,useState} from 'react';
import {Box,Button,Collapsible,Flex,IconButton,Stack,Text} from '@chakra-ui/react';
import {ChevronRight} from 'lucide-react';
import type {CategoryNode} from '@/lib/item-categories';
export function CategoryTree({nodes,selected,onSelect,total}:{nodes:CategoryNode[];selected:string;onSelect:(id:string)=>void;total:number}){
 const {t:ui,locale:language}=useI18n();

 const idPrefix=useId();
 const [visualSelected,setVisualSelected]=useState(selected);
 useEffect(()=>setVisualSelected(selected),[selected]);
 const [shine,setShine]=useState<{id:string;serial:number}|null>(null);
 const highlight=(id:string)=>setShine(previous=>({id,serial:(previous?.serial??0)+1}));
 const [expanded,setExpanded]=useState<Set<string>>(()=>new Set());
 useEffect(()=>{const parts=visualSelected.split('/');setExpanded(previous=>{const next=new Set(previous);for(let i=1;i<parts.length;i++)next.add(parts.slice(0,i).join('/'));return next;});},[visualSelected]);
 const toggle=(id:string)=>{highlight(id);setExpanded(previous=>{const next=new Set(previous);if(next.has(id))next.delete(id);else next.add(id);return next;});};
 const select=(node:CategoryNode)=>{highlight(node.id);setVisualSelected(node.id);startTransition(()=>onSelect(node.id));if(node.children.length)setExpanded(previous=>{const next=new Set(previous);if(visualSelected===node.id&&next.has(node.id))next.delete(node.id);else next.add(node.id);return next;});};
 const render=(list:CategoryNode[],depth=0)=>list.filter(node=>node.id!=='unknown').map((node,index)=>{
 const open=expanded.has(node.id);
 const active=visualSelected===node.id;
 const panel=`${idPrefix}-category-${node.id.replaceAll('/','-')}`;
 return <Collapsible.Root key={node.id} data-category-entry="" style={{'--category-stagger':`${Math.min(index,8)*35}ms`} as React.CSSProperties} open={open} ids={{content:panel}} lazyMount unmountOnExit>
  <Flex position="relative" overflow="hidden" isolation="isolate" align="center" pl={`${depth*12}px`} bg={active?'teal.subtle':undefined} boxShadow={active?'inset 2px 0 0 var(--chakra-colors-teal-solid)':undefined} borderRadius="md" _hover={{bg:active?'teal.subtle':'bg.muted','& [data-category-text], & [data-category-count]':{color:'teal.fg'}}} transition="background-color 150ms ease">
   {ui(shine?.id===node.id&&<Box key={shine.serial} aria-hidden="true" className="category-selection-shine"/>)}
   {ui(node.children.length?<IconButton position="relative" zIndex="1" flexShrink={0} variant="ghost" size="2xs" aria-label={ui(`${open?'收合':'展開'}${node.label}`)} aria-expanded={open} aria-controls={panel} onClick={()=>toggle(node.id)}><Box as="span" className="category-chevron" display="inline-flex" transform={open?'rotate(90deg)':'rotate(0deg)'} transition="transform 180ms ease"><ChevronRight size={14}/></Box></IconButton>:<Box w="6" flexShrink={0}/>)}
   <Button position="relative" zIndex="1" minW="0" flex="1" variant="plain" size="sm" justifyContent="space-between" textAlign="start" px="1.5" color={active?'teal.fg':'fg.muted'} _dark={{color:active?'#5EEAD4':'#D4D4D8'}} fontWeight={active?'600':'400'} aria-pressed={active} title={ui(node.label)} onClick={()=>select(node)}>
    <Text as="span" data-category-text="" transition="color 150ms ease" overflow="hidden" textOverflow="ellipsis">{ui(node.label)}</Text><Text as="span" data-category-count="" transition="color 150ms ease" fontSize="xs" color="fg.subtle" _dark={{color:active?'#5EEAD4':node.count===0?'#71717A':'#A1A1AA'}} minW="5ch" textAlign="right" fontVariantNumeric="tabular-nums">{ui(node.count)}</Text>
   </Button>
  </Flex>
  {ui(node.children.length>0&&<Collapsible.Content className="category-children" _open={{animationDuration:"380ms",animationTimingFunction:"ease-out"}} _closed={{animationDuration:"180ms",animationTimingFunction:"ease-in"}}>{ui(render(node.children,depth+1))}</Collapsible.Content>)}
 </Collapsible.Root>;
 });
 return <Stack gap="0.5" aria-label={ui("物品階層分類")}>
  <Button position="relative" overflow="hidden" isolation="isolate" variant="ghost" size="sm" justifyContent="space-between" px="3" color={visualSelected==='all'?'teal.fg':'fg.muted'} _dark={{color:visualSelected==='all'?'#5EEAD4':'#D4D4D8'}} bg={visualSelected==='all'?'teal.subtle':undefined} _hover={{bg:visualSelected==='all'?'teal.subtle':'bg.muted',color:'teal.fg','& [data-category-count]':{color:'teal.fg'},_dark:{color:'#5EEAD4'}}} transition="background-color 150ms ease, color 150ms ease" aria-pressed={visualSelected==='all'} onClick={()=>{highlight('all');setVisualSelected('all');startTransition(()=>onSelect('all'));}}>{ui(visualSelected==='all'&&shine?.id==='all'&&<Box key={shine.serial} aria-hidden="true" className="category-selection-shine"/>)}<Text as="span" position="relative" zIndex="1">{ui("所有商品")}</Text><Text position="relative" zIndex="1" as="span" data-category-count="" transition="color 150ms ease" color="fg.subtle" _dark={{color:visualSelected==='all'?'#5EEAD4':total===0?'#71717A':'#A1A1AA'}} fontSize="xs" minW="5ch" textAlign="right" fontVariantNumeric="tabular-nums">{ui(total)}</Text></Button>
  {ui(render(nodes))}
 </Stack>;
}
