'use client';
import {useI18n} from '@/components/i18n-provider';
import {useRef} from 'react';
import type {ReactNode} from 'react';
import {Box,Table} from '@chakra-ui/react';
import type {MarketSort} from '@/lib/market-sort';
// Explicit widths keep product identity and prices close even on wide desktops.
const widths=['320px','160px','160px','160px','88px','76px','84px'];
const labels=['物品名稱','現價','成交均價','最後成交','日線','七日','數量'];
const sortKeys=[undefined,'price','estimate','lastTrade',undefined,undefined,'quantity'];
/** Page owns vertical scrolling; header and body stay horizontally aligned. */
export function AuctionTable({header,children,offset,sort}:{header:ReactNode;children:ReactNode;offset:number;sort:MarketSort|null}){
 const {t:ui,locale:language}=useI18n();

 const heading=useRef<HTMLDivElement>(null),body=useRef<HTMLDivElement>(null);
 const sync=(from:HTMLDivElement)=>{for(const target of [heading.current,body.current])if(target&&target!==from&&Math.abs(target.scrollLeft-from.scrollLeft)>1)target.scrollLeft=from.scrollLeft;};
 const columns=()=> <Table.ColumnGroup>{ui(widths.map((width,index)=><Table.Column key={index} htmlWidth={width}/>))}</Table.ColumnGroup>;
 // Opaque pinned cells prevent prices from showing through while horizontally scrolling.
 const styles={
  '& tbody > tr > td':{overflow:'hidden'},
  '& th, & td':{paddingInline:'12px'},
  '& th:first-child, & td:first-child':{paddingInlineStart:'20px'},
  '& th:last-child, & td:last-child':{paddingInlineEnd:'24px'},
  '& thead > tr > th:first-child, & tbody > tr > td:first-child':{
   position:'sticky',left:0,zIndex:1,background:'bg',
   boxShadow:'1px 0 0 var(--chakra-colors-border)',
  },
  '& thead > tr > th:first-child':{background:'bg.subtle',zIndex:2},
  '& tbody > tr:hover > td:first-child':{background:'colorPalette.subtle'},
  '& .mobile-row-expand, & .mobile-price-label':{display:'none'},
  '& .auction-item-name':{display:'block',textAlign:'start',minWidth:0},
  '& .auction-item-name > span':{display:'block',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'},
  '& td:not([data-price-field="price"]) .price-value':{maxWidth:'100%',minWidth:0,flexWrap:'wrap',whiteSpace:'normal',justifyContent:'flex-end',rowGap:'2px'},
  '& td:not([data-price-field="price"]) .price-unit':{maxWidth:'100%',minWidth:0},
  '& td:not([data-price-field="price"]) .price-amount':{minWidth:0,whiteSpace:'normal',overflowWrap:'anywhere'},
  '& td:not([data-price-field="price"]) .market-inspect-button:not(.market-trend-button)':{maxWidth:'100%',minWidth:0,whiteSpace:'normal',height:'auto'},
  '& td:not([data-price-field="price"]) .market-inspect-content':{maxWidth:'100%',minWidth:0},

  '@media (max-width: 479px)':{
   minWidth:'0',display:'block',
   '& colgroup':{display:'none'},
   '& thead, & tbody':{display:'block'},
   '& thead':{display:'none'},
   '& tbody > tr':{display:'grid',gridTemplateColumns:'minmax(0, 1fr) minmax(0, 1fr)',borderBottomWidth:'1px',padding:'12px',columnGap:'12px',rowGap:0},
   '& tbody > tr > td':{display:'grid',gridTemplateRows:'16px minmax(32px, auto)',alignItems:'center',border:0,padding:'0',textAlign:'start',whiteSpace:'normal',minHeight:0,maxHeight:'0',opacity:0,visibility:'hidden',overflow:'hidden',transition:'max-height 550ms ease, opacity 400ms ease, margin-top 550ms ease, visibility 550ms'},
   '& tbody > tr > td:first-child':{display:'block',gridColumn:'1 / -1',padding:0,position:'static',boxShadow:'none',background:'transparent',maxHeight:'none',opacity:1,visibility:'visible',marginBottom:'10px'},
   '& tbody > tr > td:nth-child(2), & tbody > tr > td:nth-child(6)':{maxHeight:'160px',opacity:1,visibility:'visible'},
   '& tbody > tr > td:nth-child(2)':{gridColumn:'1',gridRow:'2',gridTemplateRows:'16px minmax(32px, auto)'},
   '& tbody > tr > td:nth-child(6)':{gridColumn:'2',gridRow:'2',alignContent:'start'},
   '& tbody > tr > td:nth-child(3)':{gridColumn:'1',gridRow:'3'},
   '& tbody > tr > td:nth-child(4)':{gridColumn:'2',gridRow:'3'},
   '& tbody > tr > td:nth-child(5)':{gridColumn:'1',gridRow:'4'},
   '& tbody > tr > td:nth-child(7)':{gridColumn:'2',gridRow:'4'},
   '& tbody > tr > td:nth-child(2) > div':{justifyContent:'flex-start'},
   '& tbody > tr > td .market-inspect-button':{height:'32px',minHeight:'32px',padding:'0',margin:0,justifyContent:'flex-start'},
   '& tbody > tr > td > p':{margin:0},
   '& tbody > tr > td::before':{display:'block',fontSize:'11px',color:'fg.muted',marginBottom:'4px'},
   '& tbody > tr > td:nth-child(2)::before':{display:'none'},
   '& .mobile-price-label':{display:'flex'},
   '& tbody > tr > td:nth-child(3)::before':{content:'"'+ui('成交均價')+'"'},
   '& tbody > tr > td:nth-child(4)::before':{content:'"'+ui('最後成交')+'"'},
   '& tbody > tr > td:nth-child(5)::before':{content:'"'+ui('日線')+'"'},
   '& tbody > tr > td:nth-child(6)::before':{content:'"'+ui('七日')+'"'},
   '& tbody > tr > td:nth-child(7)::before':{content:'"'+ui('數量')+'"'},
   '& tbody > tr[data-mobile-expanded="true"] > td:not(:first-child):not(:nth-child(2)):not(:nth-child(6))':{maxHeight:'160px',opacity:1,visibility:'visible',marginTop:'12px'},
   '& tbody > tr:hover > td:first-child':{background:'transparent'},
   '@media (prefers-reduced-motion: reduce)':{'& tbody > tr > td':{transition:'none'}},
   '& .mobile-row-expand':{display:'inline-flex'},
   '& .auction-item-name':{whiteSpace:'normal'},
   '& .auction-item-name > span':{display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',whiteSpace:'normal',overflowWrap:'anywhere'},
   '& td:not([data-price-field="price"]) .price-value':{justifyContent:'flex-start'},
   '& tbody > tr > td .market-inspect-button:not(.market-trend-button)':{height:'auto',minHeight:'32px'},

  },
 };
 return <>
  <Box css={{'@media (max-width: 479px)':{display:'none'}}} position="sticky" top={{base:'var(--site-header-height, 56px)',md:`calc(var(--site-header-height, 72px) + ${offset}px)`}} zIndex="19" bg="bg.subtle" boxShadow="0 1px 0 var(--chakra-colors-border)" borderTopRadius="lg">
   <Box ref={heading} overflowX="auto" onScroll={e=>sync(e.currentTarget)} css={{scrollbarWidth:'none','&::-webkit-scrollbar':{display:'none'}}}>
    <Table.Root role="presentation" size="md" tableLayout="fixed" w="full" minW="1048px" css={styles}>{ui(columns())}{ui(header)}</Table.Root>
   </Box>
  </Box>
  <Box ref={body} overflowX="auto" onScroll={e=>sync(e.currentTarget)}>
   <Table.Root aria-label={ui("拍賣商品清單")} size="md" interactive tableLayout="fixed" w="full" minW="1048px" css={styles}>{ui(columns())}<Table.Header css={{position:'absolute',width:'1px',height:'1px',padding:0,overflow:'hidden',clipPath:'inset(50%)',whiteSpace:'nowrap'}}><Table.Row>{ui(labels.map((label,index)=><Table.ColumnHeader key={label} scope="col" aria-sort={sort&&sort.key===sortKeys[index]?(sort.direction==='asc'?'ascending':'descending'):undefined}>{ui(label)}</Table.ColumnHeader>))}</Table.Row></Table.Header>{ui(children)}</Table.Root>
  </Box>
 </>;
}
