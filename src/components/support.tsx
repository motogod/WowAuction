'use client';
import {ArrowUpRight,X} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {useI18n} from './i18n-provider';

const url='https://ko-fi.com/mortonwowauction';
const copy={
 'zh-TW':{price:'找到理想的價格了嗎？',cup:'請 Morton 喝杯咖啡',short:'支持網站',close:'關閉贊助浮鈕',gear:'找到理想的裝備了嗎？',about:['如果這個網站讓你少花了一點冤枉錢，或找裝備更省心，','歡迎請我喝杯咖啡','，支持網站持續更新。'],line:['拍賣行街角訊｜夜深了，拍賣行旁的小店還亮著燈。Morton 正對著一疊行情表，核對夢葉草的價格，手邊還攤著剛從黑石塔送來的戰利品清單。據說，這裡最缺的補給，是一杯你們','暖心的咖啡','。']},
 en:{price:'Found the price you wanted?',cup:'Buy Morton a coffee',short:'Support the site',close:'Dismiss support button',gear:'Found the gear you wanted?',about:['If this site helped you save gold or find gear more easily, you can ','buy me a coffee',' to support future updates.'],line:['Late dispatch from the Auction House — One lamp still burns in the café next door. Morton is checking Dreamfoil prices against the day’s trades, a fresh loot list from Blackrock Spire at his elbow. The one supply running low? ','A cup of coffee',' from a kind reader.']},
 ko:{price:'원하는 가격을 찾으셨나요?',cup:'Morton에게 커피 한 잔 사주기',short:'사이트 후원',close:'후원 버튼 닫기',gear:'원하는 장비를 찾으셨나요?',about:['이 사이트 덕분에 골드를 아끼거나 장비를 더 쉽게 찾으셨다면 ','커피 한 잔으로',' 꾸준한 업데이트를 응원해 주세요.'],line:['경매장 골목 소식 — 밤이 깊었지만 경매장 옆 카페에는 아직 불이 켜져 있다. 모튼은 오늘의 꿈풀 시세를 확인하는 중이다. 옆에는 검은바위 첨탑에서 막 도착한 전리품 목록이 펼쳐져 있다. 지금 가장 절실한 보급품은 독자 여러분의 마음이 담긴 ','커피 한 잔','이라고 한다.']},
};
export function Support({place}:{place:'paper'|'about'|'gear'|'price'|'float'}){
 const t=copy[useI18n().locale];
 const props={href:url,target:'_blank',rel:'noopener noreferrer',title:t.cup+' · Ko-fi'};
 if(place==='about')return <div className="coffee-note">{t.about[0]}<a {...props} className="coffee-link coffee-about">{t.about[1]}</a>{t.about[2]}</div>;
 if(place==='paper')return <a {...props} className="coffee-link coffee-paper">
  <img src="/gazette-coffee.webp?v=2" alt="" width="480" height="320" draggable={false}/>
  <span>{t.line[0]}<strong className="coffee-emphasis">{t.line[1]}<ArrowUpRight size="1em" aria-hidden="true"/></strong>{t.line[2]}</span>
 </a>;
 const label=place==='float'?t.short:t.cup;
 const link=<a {...props} className={'coffee-link coffee-'+(place==='price'?'gear':place)} aria-label={label+' · Ko-fi'}>
  {place==='float'&&<span className="coffee-emoji" aria-hidden="true">☕</span>}
  <span className="coffee-label">{label}<ArrowUpRight size={12} aria-hidden="true"/></span>
 </a>;
 return place==='gear'||place==='price'?<div className={'coffee-note coffee-note-'+place}>{t[place]} {link}</div>:link;
}
export function FloatingSupport(){
 const path=usePathname();
 const t=copy[useI18n().locale];
 const [visible,show]=useState(false);
 const [closed,close]=useState(false);
 const [expanded,expand]=useState(false);
 const mobileRoot=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(closed)return;
  const mobile=window.matchMedia('(max-width:767px), (pointer:coarse)');
  const threshold=path==='/auctions'?0:300;
  let timer:number|undefined;
  let shortPage:boolean|undefined;
  const refresh=()=>{
   window.clearTimeout(timer);
   const page=document.documentElement;
   const range=page.scrollHeight-page.clientHeight;
   shortPage=range<=0;
   if(!mobile.matches){
    show(window.scrollY>threshold||range<=threshold);
    return;
   }
   show(false);
   expand(false);
   if(shortPage||window.scrollY>0){
    timer=window.setTimeout(()=>show(true),shortPage?3000:1500);
   }
  };
  const observer=new ResizeObserver(()=>{
   const page=document.documentElement;
   if(!mobile.matches||shortPage!==(page.scrollHeight<=page.clientHeight))refresh();
  });
  observer.observe(document.body);
  refresh();
  mobile.addEventListener('change',refresh);
  window.addEventListener('scroll',refresh,{passive:true});
  window.addEventListener('resize',refresh);
  return ()=>{
   window.clearTimeout(timer);
   observer.disconnect();
   mobile.removeEventListener('change',refresh);
   window.removeEventListener('scroll',refresh);
   window.removeEventListener('resize',refresh);
  };
 },[closed,path]);
 useEffect(()=>{
  if(!expanded)return;
  const collapse=()=>expand(false);
  const outside=(event:PointerEvent)=>{
   if(!mobileRoot.current?.contains(event.target as Node))collapse();
  };
  const timer=window.setTimeout(collapse,5000);
  document.addEventListener('pointerdown',outside,true);
  return ()=>{
   window.clearTimeout(timer);
   document.removeEventListener('pointerdown',outside,true);
  };
 },[expanded]);
 const active=visible&&!closed;
 return <>
  <div className="coffee-float-wrap" inert={!active}><Support place="float"/><button aria-label={t.close} type="button" onClick={()=>close(true)}><X size={13}/></button></div>
  <div className="coffee-mobile" ref={mobileRoot} inert={!active} data-expanded={expanded}
   onKeyDown={event=>{if(event.key==='Escape')expand(false);}}>
   <button type="button" className="coffee-toggle" aria-label={t.short} aria-expanded={expanded} onClick={()=>expand(value=>!value)}>
    <span className="coffee-emoji" aria-hidden="true">☕</span>
   </button>
   <div className="coffee-actions" inert={!expanded}>
    <button type="button" aria-label={t.close} onClick={()=>{expand(false);close(true);}}><X size={16}/></button>
    <a href={url} target="_blank" rel="noopener noreferrer" onClick={()=>expand(false)}>{t.cup}<ArrowUpRight size={14}/></a>
   </div>
  </div>
 </>;
}
