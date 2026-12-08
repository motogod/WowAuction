'use client';
import {useEffect,useRef,useState} from 'react';
import {Box,Button,Menu,Portal,Text} from '@chakra-ui/react';
import {Check,ChevronDown} from 'lucide-react';

export type ItemTypeOption={value:string;label:string;count:number};
/** Portal into the enclosing dialog to escape animated scroll containers while keeping its focus trap. */
export function ItemTypeMenu({label,value,options,onChange}:{label:string;value:string;options:ItemTypeOption[];onChange:(value:string)=>void}){
 const [open,setOpen]=useState(false),[container,setContainer]=useState<HTMLElement|null>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>setContainer(trigger.current?.closest<HTMLElement>('[role="dialog"]')??null),[]);
 const selected=options.find(option=>option.value===value)??options[0];
 return <Box w="160px" maxW="full" minW="0" flexShrink={0}>
  <Menu.Root open={open} onOpenChange={event=>setOpen(event.open)} closeOnSelect positioning={{placement:'bottom-end',strategy:'fixed',gutter:6,hideWhenDetached:true}} lazyMount unmountOnExit>
   <Menu.Trigger asChild><Button ref={trigger} variant="outline" w="full" h="8" px="2.5" gap="2" fontSize="xs" fontWeight="normal" justifyContent="space-between" borderColor={value!=='all'?'teal.muted':'border.emphasized'} bg={value!=='all'?'teal.subtle':'bg'} color={value!=='all'?'teal.fg':'fg'} _hover={{bg:value!=='all'?'teal.subtle':'bg.muted',borderColor:'teal.500'}} aria-label={label}>
    <Text as="span" truncate minW="0">{selected?.label}（{selected?.count??0}）</Text><Box as="span" display="inline-flex" flexShrink={0} transform={open?'rotate(180deg)':'none'} transition="transform 180ms ease" _motionReduce={{transition:'none'}}><ChevronDown size={14}/></Box>
   </Button></Menu.Trigger>
   <Portal container={container?{current:container}:undefined}><Menu.Positioner zIndex="popover"><Menu.Content aria-label={label} w="220px" maxW="calc(100vw - 24px)" maxH="min(300px, 50dvh, var(--available-height, 50dvh))" overflowY="auto" overscrollBehavior="contain" p="1" borderRadius="md" shadow="md" bg="bg" color="fg" colorPalette="teal" css={{WebkitOverflowScrolling:'touch',scrollbarWidth:'thin'}}>
    <Menu.RadioItemGroup value={value} onValueChange={event=>{onChange(event.value);setOpen(false);}}>
     {options.map(option=><Menu.RadioItem key={option.value} value={option.value} valueText={option.label} display="grid" gridTemplateColumns="minmax(0, 1fr) auto 14px" minH="9" h="auto" px="2.5" py="1.5" gap="2" css={{'&[data-type]':{paddingInlineStart:'10px'}}} borderRadius="md" cursor="pointer" color={value===option.value?'teal.fg':'fg'} bg={value===option.value?'teal.subtle':'transparent'} _highlighted={{bg:value===option.value?'teal.subtle':'bg.muted',color:'teal.fg'}}>
      <Menu.ItemText flex="1" minW="0" fontSize="sm" whiteSpace="normal" overflowWrap="anywhere">{option.label}</Menu.ItemText><Text as="span" fontSize="xs" fontVariantNumeric="tabular-nums" color="fg.muted" flexShrink={0}>{option.count}</Text><Box w="14px" display="flex" alignItems="center" justifyContent="center"><Menu.ItemIndicator position="static" inset="auto" insetInlineStart="auto" top="auto" transform="none" display="inline-flex"><Check size={14}/></Menu.ItemIndicator></Box>
     </Menu.RadioItem>)}
    </Menu.RadioItemGroup>
   </Menu.Content></Menu.Positioner></Portal>
  </Menu.Root>
 </Box>;
}
