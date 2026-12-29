'use client';
import {Support} from "@/components/support";
import {useEffect,useMemo,useRef,useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {Dialog,Portal} from '@chakra-ui/react';
import {ExternalLink,Newspaper,X,Orbit} from 'lucide-react';
import {useI18n} from './i18n-provider';

import {articles as bundled} from '@/data/official-news';
import {planIssues,type Issue} from '@/lib/news-layout';

const readKey='wow-auction-news-read-date';
const labels={
 'zh-TW':{button:'官方公告',close:'關閉公告',edition:'艾澤拉斯快報',summary:'本頁為重點摘要；完整內容以暴雪原文為準。',read:'閱讀暴雪原文'},
 en:{button:'Official news',close:'Close news',edition:'Azeroth Gazette',summary:'A brief summary. Refer to Blizzard for the full details.',read:'Read Blizzard’s post'},
 ko:{button:'공식 소식',close:'소식 닫기',edition:'아제로스 소식',summary:'요약 내용입니다. 자세한 내용은 블리자드 원문을 확인하세요.',read:'블리자드 원문 보기'},
} as const;

export function OfficialNews(){
 const [articles,setArticles]=useState<readonly Issue[]>(()=>bundled.slice(0,5));
 const [alternate,setAlternate]=useState<boolean[]>([]);

 type Turn={from:number;to:number;direction:'next'|'previous';progress:number;settling:boolean;lift?:number};
 const {locale}=useI18n(),[open,setOpen]=useState(false),[selected,setSelected]=useState(0),[turning,setTurning]=useState<Turn|null>(null),timer=useRef<number|null>(null),drag=useRef<{id:number;x:number;y:number;width:number;turn:Turn|null}|null>(null),language=locale in labels?locale:'en',label=labels[language];

 const latestDate=articles[0].date;
 const [readDate,setReadDate]=useState<string|null>(null);
 useEffect(()=>{
  const refresh=()=>{
   try{setReadDate(localStorage.getItem(readKey)??'');}catch{setReadDate('');}
  };
  const sync=(event:StorageEvent)=>{if(event.key===readKey||event.key===null)refresh();};
  refresh();
  window.addEventListener('storage',sync);
  return ()=>window.removeEventListener('storage',sync);
 },[]);
 useEffect(()=>{
  if(!open||selected!==0)return;
  setReadDate(latestDate);
  try{
   if((localStorage.getItem(readKey)??'')<latestDate)localStorage.setItem(readKey,latestDate);
  }catch{/* Remember the date in this tab when storage is disabled. */}
 },[open,selected,latestDate]);
 const unread=readDate!==null&&readDate<latestDate;
 const hint=label.button+' · '+latestDate+(unread?' · '+({'zh-TW':'未讀',en:'Unread',ko:'읽지 않음'}[language]):'');
 const plans=useMemo(()=>planIssues(articles,language),[articles,language]);
 // Keep a stable set of pages throughout a reading session.
 useEffect(()=>{
  if(open)return;
  const controller=new AbortController();
  const refresh=async()=>{
   try{
    const response=await fetch('/api/official-news',{signal:controller.signal});
    if(!response.ok)return;
    const issues:Issue[]=await response.json();
    if(!controller.signal.aborted&&Array.isArray(issues)&&issues.length===5)setArticles(issues);
   }catch{/* Keep the last readable edition. */}
  };
  void refresh();
  const interval=setInterval(refresh,600000);
  return ()=>{controller.abort();clearInterval(interval);};
 },[open]);

 useEffect(()=>()=>{if(timer.current)cancelAnimationFrame(timer.current);},[]);
 const finish=(turn:Turn,commit:boolean)=>{
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.max(180,Math.round((commit?1-turn.progress:turn.progress)*600));
  const start=performance.now(),target=commit?1:0;
  const tick=(now:number)=>{
   const t=duration?Math.min(1,(now-start)/duration):1;
   if(t<1){
    const eased=turn.progress===0?t*t*(3-2*t):1-(1-t)**3;
    setTurning({...turn,progress:turn.progress+(target-turn.progress)*eased,settling:true});
    timer.current=requestAnimationFrame(tick);
   }else{
    if(commit)setSelected(turn.to);
    setTurning(null);
    timer.current=null;
   }
  };
  timer.current=requestAnimationFrame(tick);
 };
 const turnTo=(index:number)=>{
  if(index===selected||turning)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){setSelected(index);return;}
  const turn:Turn={from:selected,to:index,direction:index>selected?'next':'previous',progress:0,settling:false};
  setTurning(turn);finish(turn,true);
 };
 const pointerDown=(event:ReactPointerEvent<HTMLDivElement>)=>{
  if(drag.current||turning||event.button!==0||(event.target as HTMLElement).closest('a, button'))return;
  const current={id:event.pointerId,x:event.clientX,y:event.clientY,width:event.currentTarget.clientWidth,turn:null as Turn|null};
  drag.current=current;
  if(event.pointerType==='mouse')event.preventDefault();
  const cleanup=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',cancel);};
  const move=(next:PointerEvent)=>{
   if(drag.current!==current||next.pointerId!==current.id)return;
   const dx=next.clientX-current.x,dy=next.clientY-current.y;
   if(!current.turn){
    if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
    // Leave vertical and diagonal gestures to the article scroller.
    if(Math.abs(dx)<=1.35*Math.abs(dy)){drag.current=null;cleanup();return;}
   }
   const direction=dx<0?'next':'previous',to=selected+(direction==='next'?1:-1);
   if(to<0||to>=articles.length){current.turn=null;setTurning(null);return;}
   if(next.cancelable)next.preventDefault();
   const progress=Math.min(1,Math.abs(dx)/Math.max(1,current.width));
   current.turn={from:selected,to,direction,progress,lift:Math.max(-90,Math.min(150,-dy)),settling:false};setTurning(current.turn);
  };
  const end=(next:PointerEvent)=>{
   if(next.pointerId!==current.id)return;
   cleanup();drag.current=null;
   if(current.turn){
    const distance=(next.clientX-current.x)*(current.turn.direction==='next'?-1:1);
    const progress=Math.min(1,Math.max(0,distance/Math.max(1,current.width)));
    finish({...current.turn,progress},progress>.5);
   }
  };
  const cancel=(next:PointerEvent)=>{
   if(next.pointerId!==current.id)return;
   cleanup();drag.current=null;
   if(current.turn)finish(current.turn,false);
  };
  window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',end);window.addEventListener('pointercancel',cancel);
 };
 const page=(index:number,dialogTitle:boolean)=>{const article=articles[index],content=article.copy[language];
  const other=index+1<articles.length?index+1:index-1;
  const brief=articles[other]?.copy[language];
  const [first,...remaining]=content.sections;
  return <>
  <div className="official-news-rule"><span>{content.type}</span><span>{article.date}</span></div>
  <div className="official-news-body"><div className="official-news-spread"><div className="official-news-main">{dialogTitle?<Dialog.Title as="h2" className="official-news-title">{content.title}</Dialog.Title>:<h2 className="official-news-title">{content.title}</h2>}
   <div className="official-news-print" aria-hidden="true">
    <img draggable={false} alt="" onError={({currentTarget})=>{
     const fallback='/dungeons/instance-33.webp';
     if(currentTarget.getAttribute('src')!==fallback)currentTarget.src=fallback;
    }} src={plans[index].image}/>
   </div>
   </div>
   <div className="official-news-side">
    <p className="official-news-lead">{content.lead}</p>
    {first&&<section><h3>{first[0]}</h3><p>{first[1]}</p></section>}
   </div></div>
   <div className="official-news-columns">{remaining.map(([heading,description],position)=><section key={position}><h3>{heading}</h3><p>{description}</p></section>)}</div>
   {index===0&&<Support place="paper"/>}
   {brief&&plans[index].density!=='long'&&<button type="button" className="official-news-brief" onClick={()=>turnTo(other)} disabled={!!turning}>
    <strong><small>{{'zh-TW':'另期快訊',en:'Other edition',ko:'다른 호'}[language]} · {articles[other].date.slice(5).replace('-','/')}</small>{brief.title} ›</strong>
    <span>{brief.lead}</span>
   </button>}
   <p className="official-news-footnote">{content.note} {label.summary}</p><a className="official-news-source" href={article.source} target="_blank" rel="noopener noreferrer">{label.read}<ExternalLink size={15} aria-hidden="true"/></a>
  </div><div className="official-news-bottom" aria-hidden="true">— {index+1} —</div>
 </>};
 const sheet=(issue:number,active:boolean)=><div className="official-news-paper" data-layout={plans[issue].layout} data-density={plans[issue].density}
   data-alternate={alternate[issue]??false} inert={!active}>
   <div className="official-news-masthead">
    <Orbit aria-hidden="true"/><strong>{label.edition}</strong>
   </div>
   <div className="official-news-kicker" aria-hidden="true">✦　 WORLD OF WARCRAFT · FOREVER　 ✦</div>
   <nav className="official-news-issues" aria-label={label.button}>{articles.map((entry,index)=><button key={entry.date} type="button" aria-current={index===issue?'true':undefined} title={entry.copy[language].title} disabled={!!turning} onClick={()=>turnTo(index)}>{entry.date.slice(5).replace('-','/')}</button>)}</nav>
   <div className="official-news-page" key={issue}>{page(issue,active)}</div>
 </div>;
 const progress=turning?.progress??0;
 const reverse=turning?.direction==='previous';
 // Both the cut edge and the shaded paper back share this curved crease.
 const bend=Math.sin(Math.PI*progress);
 const x=1000*(1-progress);
 const top=x+130*bend,bottom=x-(130+(turning?.lift??0))*bend;
 const middle=x+55*bend;
 const edge=(n:number)=>reverse?1000-n:n;
 const point=(n:number,y:number)=>[edge(n)/10+'%',y/10+'%'].join(' ');
 const outline=Array.from({length:33},(_,i)=>{
  const t=i/32;
  return point(top*(1-t)**2+2*middle*t*(1-t)+bottom*t*t,t*1000);
 });
 const clip='polygon('+[point(0,0),...outline,point(0,1000)].join(',')+')';
 const width=195*bend;
 const fold='M '+top+' 0 Q '+middle+' 500 '+bottom+' 1000 L '+(bottom-width)+' 1000 Q '+(middle-width*1.5)+' 500 '+(top-width*.35)+' 0 Z';
 return <Dialog.Root open={open} onOpenChange={({open:next})=>{if(next){setSelected(0);setAlternate(articles.map(()=>Math.random()<0.5));}setOpen(next);}} size="lg" placement="center">
  <Dialog.Trigger asChild><button type="button" className="official-news-trigger" aria-label={hint} title={hint} data-unread={unread}><Newspaper size={18} aria-hidden="true"/></button></Dialog.Trigger>
  <Portal><Dialog.Backdrop className="official-news-backdrop"/><Dialog.Positioner p="3"><Dialog.Content className="official-news-window" overflow="hidden">
   <Dialog.CloseTrigger asChild><button type="button" className="official-news-close" aria-label={label.close}><X size={20}/></button></Dialog.CloseTrigger>
   <div className="official-news-page-stage" data-dragging={!!turning&&!turning.settling} onPointerDown={pointerDown}>
    {turning&&<div aria-hidden="true">{sheet(turning.to,false)}</div>}
    <div className="official-news-front" style={{clipPath:turning?clip:undefined}}>
     {sheet(selected,true)}
    </div>
    {turning?<svg className="official-news-fold" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" style={{transform:reverse?'scaleX(-1)':undefined}}>
     <defs>
      <linearGradient id="news-back" gradientUnits="userSpaceOnUse" x1={x-width} y1="500" x2={x} y2={500+(top-bottom)*width/1000}>
       <stop stopColor="#ae987a"/><stop offset=".16" stopColor="#fffdf3"/><stop offset=".48" stopColor="#f7efdb"/><stop offset=".85" stopColor="#cabb9e"/><stop offset="1" stopColor="#907859"/>
      </linearGradient>
     </defs>
     <path d={fold} fill="url(#news-back)" />
    </svg>:selected<articles.length-1&&<span className="official-news-corner-hint" aria-hidden="true"/>}
   </div>
  </Dialog.Content></Dialog.Positioner></Portal>
 </Dialog.Root>;
}
