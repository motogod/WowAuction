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
export function AuctionTable({header,children,sort}:{header:ReactNode;children:ReactNode;sort:MarketSort|null}){
 const {t:ui,locale:language}=useI18n();

 const heading=useRef<HTMLDivElement>(null),body=useRef<HTMLDivElement>(null);
 const sync=(from:HTMLDivElement)=>{for(const area of [heading.current,body.current])if(area)area.dataset.scrolled=from.scrollLeft>1?'true':'false';for(const target of [heading.current,body.current])if(target&&target!==from&&Math.abs(target.scrollLeft-from.scrollLeft)>1)target.scrollLeft=from.scrollLeft;};
 const columns=()=> <Table.ColumnGroup>{ui(widths.map((width,index)=><Table.Column key={index} htmlWidth={width}/>))}</Table.ColumnGroup>;
 // Opaque pinned cells prevent prices from showing through while horizontally scrolling.
 const styles={
  '& tbody > tr > td':{overflow:'hidden'},
  '& th, & td':{paddingInline:'12px'},
  '& th:first-of-type, & td:first-of-type':{paddingInlineStart:'20px'},
  '& th:last-of-type, & td:last-of-type':{paddingInlineEnd:'24px'},
  '& thead > tr > th:first-of-type, & tbody > tr > td:first-of-type':{
   position:'sticky',left:0,zIndex:1,background:'bg',
   boxShadow:'var(--auction-column-shadow, none)',
  },
  '& thead > tr > th:first-of-type':{background:'bg.subtle',zIndex:2},
  '& tbody > tr:hover > td:first-of-type':{background:'colorPalette.subtle'},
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
   '& tbody > tr':{position:'relative',display:'grid',gridTemplateColumns:'minmax(0, 1fr) minmax(0, 1fr)',borderBottomWidth:'1px',padding:'12px',columnGap:'12px',rowGap:0},
   '& tbody > tr > td':{display:'grid',gridTemplateRows:'16px minmax(32px, auto)',alignItems:'center',border:0,padding:'0',textAlign:'start',whiteSpace:'normal',minHeight:0,maxHeight:'0',opacity:0,visibility:'hidden',overflow:'hidden',transition:'max-height 550ms ease, opacity 400ms ease, margin-top 550ms ease, visibility 550ms'},
   '& tbody > tr > td:first-of-type':{display:'block',gridColumn:'1 / -1',padding:0,position:'static',boxShadow:'none',background:'transparent',maxHeight:'none',opacity:1,visibility:'visible',marginBottom:'10px',overflow:'visible'},
   '& tbody > tr > td:nth-of-type(2), & tbody > tr > td:nth-of-type(6)':{maxHeight:'160px',opacity:1,visibility:'visible'},
   '& tbody > tr > td:nth-of-type(2)':{gridColumn:'1',gridRow:'2',gridTemplateRows:'16px minmax(32px, auto)'},
   '& tbody > tr > td:nth-of-type(6)':{gridColumn:'2',gridRow:'2',alignContent:'start',paddingInlineEnd:'36px'},
   '& tbody > tr > td:nth-of-type(3)':{gridColumn:'1',gridRow:'3'},
   '& tbody > tr > td:nth-of-type(4)':{gridColumn:'2',gridRow:'3'},
   '& tbody > tr > td:nth-of-type(5)':{gridColumn:'1',gridRow:'4'},
   '& tbody > tr > td:nth-of-type(7)':{gridColumn:'2',gridRow:'4',paddingInlineEnd:'36px'},
   '& tbody > tr > td:nth-of-type(2) > div':{justifyContent:'flex-start'},
   '& tbody > tr > td:nth-of-type(2) > .mobile-price-content[data-has-price="true"]':{justifyContent:'flex-end'},
   '& tbody > tr > td[data-price-field]':{textAlign:'start'},
   '& .mobile-price-content':{gap:'4px'},
   '& .mobile-price-alert-slot':{position:'absolute',top:'14px',right:'8px',width:'32px',zIndex:2},
   '& tbody > tr[data-has-alert="true"] > td:first-of-type':{paddingInlineEnd:'36px'},
   '& .mobile-price-alert-slot[data-has-alert="false"]':{display:'none'},
   '& .mobile-price-alert-slot [data-alert-toggle]':{width:'32px',minWidth:'32px',height:'32px',minHeight:'32px'},
   '& .mobile-price-alert-slot [data-alert-toggle] svg':{width:'16px',height:'16px'},
   '& tbody > tr > td[data-price-field] .market-inspect-button':{justifyContent:'flex-end',maxWidth:'100%'},
   '& tbody > tr > td .market-inspect-button':{height:'32px',minHeight:'32px',padding:'0',margin:0,justifyContent:'flex-start'},
   '& tbody > tr > td > p':{margin:0},
   '& tbody > tr > td[data-price-field="average"] > p, & tbody > tr > td[data-price-field="last"] > p':{textAlign:'end'},
   '& tbody > tr > td .mobile-numeric-value[data-has-value="true"]':{textAlign:'end'},
   '& tbody > tr > td .market-trend-button':{justifyContent:'flex-end'},
   '& tbody > tr > td::before':{display:'block',fontSize:'11px',fontWeight:500,color:'#52525b',_dark:{color:'#d4d4d8'},marginBottom:'4px'},
   '& tbody > tr > td:nth-of-type(2)::before':{display:'none'},
   '& .mobile-price-label':{display:'flex'},
   '& .mobile-price-label > p':{color:'#52525b',fontWeight:500,_dark:{color:'#d4d4d8'}},
   '& tbody > tr > td:nth-of-type(3)::before':{content:'"'+ui('成交均價')+'"'},
   '& tbody > tr > td:nth-of-type(4)::before':{content:'"'+ui('最後成交')+'"'},
   '& tbody > tr > td:nth-of-type(5)::before':{content:'"'+ui('日線')+'"'},
   '& tbody > tr > td:nth-of-type(6)::before':{content:'"'+ui('七日')+'"'},
   '& tbody > tr > td:nth-of-type(7)::before':{content:'"'+ui('數量')+'"'},
   '& tbody > tr[data-mobile-expanded="true"] > td:not(:first-of-type):not(:nth-of-type(2)):not(:nth-of-type(6))':{maxHeight:'160px',opacity:1,visibility:'visible',marginTop:'12px'},
   '& tbody > tr:hover > td:first-of-type':{background:'transparent'},
   '@media (prefers-reduced-motion: reduce)':{'& tbody > tr > td':{transition:'none'}},
   '& .mobile-row-expand':{display:'inline-flex',position:'absolute',right:'8px',bottom:'8px',margin:0,zIndex:2},
   '& .auction-item-name':{whiteSpace:'normal'},
   '& .auction-item-name > span':{display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',whiteSpace:'normal',overflowWrap:'anywhere'},
   '& td:not([data-price-field="price"]) .price-value':{justifyContent:'flex-end'},
   '& tbody > tr > td .market-inspect-button:not(.market-trend-button)':{height:'auto',minHeight:'32px'},

  },
 };
 return <>
  <Box css={{'@media (max-width: 479px)':{display:'none'}}} position="sticky" top={{base:'var(--site-header-height, 56px)',md:'calc(var(--site-header-height, 72px) + var(--auction-sticky-gap, 0px) + var(--auction-controls-inset, 0px) + var(--auction-controls-height, 0px))'}} zIndex="19" bg="bg.subtle" boxShadow="0 1px 0 var(--chakra-colors-border)" borderTopRadius="lg">
   <Box ref={heading} className="auction-horizontal-scroll" overflowX="auto" onScroll={e=>sync(e.currentTarget)} css={{scrollbarWidth:'none','&::-webkit-scrollbar':{display:'none'}}}>
    <Table.Root role="presentation" size="md" tableLayout="fixed" w="full" minW="1048px" css={styles}>{ui(columns())}{ui(header)}</Table.Root>
   </Box>
  </Box>
  <Box ref={body} className="auction-horizontal-scroll" overflowX="auto" onScroll={e=>sync(e.currentTarget)}>
   <Table.Root aria-label={ui("拍賣商品清單")} size="md" interactive tableLayout="fixed" w="full" minW="1048px" css={styles}>{ui(columns())}<Table.Header css={{position:'absolute',width:'1px',height:'1px',padding:0,overflow:'hidden',clipPath:'inset(50%)',whiteSpace:'nowrap'}}><Table.Row>{ui(labels.map((label,index)=><Table.ColumnHeader key={label} scope="col" aria-sort={sort&&sort.key===sortKeys[index]?(sort.direction==='asc'?'ascending':'descending'):undefined}>{ui(label)}</Table.ColumnHeader>))}</Table.Row></Table.Header>{ui(children)}</Table.Root>
  </Box>
 </>;
}
