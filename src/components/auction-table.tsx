'use client';
import {useI18n} from '@/components/i18n-provider';
import {useRef} from 'react';
import type {ReactNode} from 'react';
import {Box,Table} from '@chakra-ui/react';
import type {MarketSort} from '@/lib/market-sort';
// Numeric columns total 768px; a 1028px table leaves at least 260px for product identity.
const widths=[undefined,'196px','160px','160px','88px','76px','88px'];
const labels=['物品名稱','現價','成交均價','最後成交','日線','七日','數量'];
const sortKeys=[undefined,'price','estimate','lastTrade',undefined,undefined,'quantity'];
/** Page owns vertical scrolling; the two horizontal viewports stay aligned. */
export function AuctionTable({header,children,offset,sort}:{header:ReactNode;children:ReactNode;offset:number;sort:MarketSort|null}){
 const {t:ui,locale:language}=useI18n();

 const heading=useRef<HTMLDivElement>(null),body=useRef<HTMLDivElement>(null);
 const sync=(from:HTMLDivElement,to:HTMLDivElement|null)=>{if(to&&Math.abs(to.scrollLeft-from.scrollLeft)>1)to.scrollLeft=from.scrollLeft;};
 const columns=()=> <Table.ColumnGroup>{ui(widths.map((width,index)=><Table.Column key={index} htmlWidth={width}/>))}</Table.ColumnGroup>;
 const styles={'& tbody > tr > td':{overflow:'hidden'},'& th, & td':{paddingInline:'12px'},'& th:last-child, & td:last-child':{paddingInlineEnd:'24px'}};
 return <>
  <Box position="sticky" top={{base:'var(--site-header-height, 56px)',md:`calc(var(--site-header-height, 72px) + ${offset}px)`}} zIndex="19" bg="bg.subtle" boxShadow="0 1px 0 var(--chakra-colors-border)" borderTopRadius="lg">
   <Box ref={heading} overflowX="auto" onScroll={e=>sync(e.currentTarget,body.current)} css={{scrollbarWidth:'none','&::-webkit-scrollbar':{display:'none'}}}>
    <Table.Root role="presentation" size="md" tableLayout="fixed" w="full" minW="1028px" css={styles}>{ui(columns())}{ui(header)}</Table.Root>
   </Box>
  </Box>
  <Box ref={body} overflowX="auto" onScroll={e=>sync(e.currentTarget,heading.current)}>
   <Table.Root aria-label={ui("拍賣商品清單")} size="md" interactive tableLayout="fixed" w="full" minW="1028px" css={styles}>{ui(columns())}<Table.Header css={{position:'absolute',width:'1px',height:'1px',padding:0,overflow:'hidden',clipPath:'inset(50%)',whiteSpace:'nowrap'}}><Table.Row>{ui(labels.map((label,index)=><Table.ColumnHeader key={label} scope="col" aria-sort={sort&&sort.key===sortKeys[index]?(sort.direction==='asc'?'ascending':'descending'):undefined}>{ui(label)}</Table.ColumnHeader>))}</Table.Row></Table.Header>{ui(children)}</Table.Root>
  </Box>
 </>;
}
