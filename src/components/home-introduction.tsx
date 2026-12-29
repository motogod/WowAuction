'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {ArrowDown,ArrowRight,ArrowUpRight,BellRing,Check,ChevronRight,Compass,Globe,Link2,PackageSearch,Search,Shield,Sparkles,Star,Swords} from 'lucide-react';
import {useIntroductionNotice} from './in-app-alerts';
import {watchParticles} from './watch-particles';
import {priceFromUnits} from '@/lib/watchlist';
import {SiteHeader} from './site-header';
import {AboutAuthor} from './about-author';
import {ItemInfoDialog} from './item-info-dialog';
import {ItemName} from './item-name';
import {useI18n} from './i18n-provider';
import {initialPreferences} from '@/lib/initial-preferences';
import {rememberedMarket,rememberMarket} from '@/lib/market-preference';
import {classifyMarket,normalizeMarketId,switchRegion,serverTypeNames,factionNames} from '@/lib/markets';
import {auctionLink} from '@/lib/auction-link';
import {introductionLink,marketOverviewLink} from '@/lib/site-links';
import {introductionCopy} from '@/lib/introduction-copy';
import {introductionItems as items} from '@/lib/introduction-items';
import {itemDisplayName} from '@/lib/locales';
import {prefetchItemInfo} from '@/lib/item-info-cache';
import {iconCandidates} from '@/lib/crafting-icons';
import type {Listing} from '@/lib/model';

function ItemArtwork({item}:{item:Listing}){
 const [attempt,setAttempt]=useState(0),sources=iconCandidates(item.icon),src=sources[attempt];
 return <span className="intro-item-art" aria-hidden="true">{src?<img src={src} alt="" width={56} height={56} loading="lazy" onError={()=>setAttempt(value=>value+1)}/>:<PackageSearch size={24}/>}</span>;
}
export function HomeIntroduction(){
 const {t,locale}=useI18n(),c=introductionCopy[locale],router=useRouter();
 const root=useRef<HTMLDivElement>(null);
 const [market,setMarket]=useState(''),[query,setQuery]=useState(''),[units,setUnits]=useState(['30','10','0']),[info,setInfo]=useState<Listing|null>(null);
 useEffect(()=>{
  let active=true;const params=new URLSearchParams(location.search);
  // Preserve existing bookmarked searches while the root becomes the introduction.
  if(params.has('q')){router.replace(auctionLink(params.get('market')??undefined,params.get('q')??undefined));return;}
  initialPreferences().then(settings=>{if(active)setMarket(previous=>previous||normalizeMarketId(params.get('market')||rememberedMarket()||`${settings.region}-house-110`));});
  return()=>{active=false;};
 },[router]);
 useEffect(()=>{
  const element=root.current;if(!element||matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}},{threshold:.12,rootMargin:'0px 0px -24px 0px'});
  element.dataset.revealReady='true';
  element.querySelectorAll('[data-reveal], [data-reveal-card]').forEach(target=>observer.observe(target));
  return()=>{observer.disconnect();delete element.dataset.revealReady;};
 },[]);
 const demo=useIntroductionNotice(),setNotice=demo?.setNotice,watched=!!demo?.notice;
 const particles=useRef<(()=>void)|null>(null);
 useEffect(()=>()=>{setNotice?.(null);particles.current?.();},[setNotice]);
 const amount=priceFromUnits(...units as [string,string,string]);
 const demoNote=locale==='en'?'Try the star and amounts. Demo notifications disappear when closed or when you leave.':locale==='ko'?'별과 금액을 조작해 보세요. 예시 알림은 닫거나 페이지를 이동하면 사라집니다.':'可試點星星與輸入金額；示意通知會在關閉或離開首頁時清除，不會儲存實際追蹤。';
 const toggleDemo=(source:HTMLElement)=>{
  particles.current?.();
  if(watched){setNotice?.(null);return;}
  if(amount===null)return;
  const now=new Date().toISOString();
  setNotice?.({demo:true,id:'introduction-preview',item:items.titans,market:current,price:amount,rule:{condition:'below',price:amount,createdAt:now,updatedAt:now},createdAt:now,sourceUpdatedAt:now,read:false});
  const bell=Array.from(document.querySelectorAll<HTMLElement>('[data-alert-inbox-trigger]')).find(element=>element.getBoundingClientRect().width>0);
  if(bell)particles.current=watchParticles(source,'star',bell);
 };
 const changeUnit=(index:number,value:string)=>{
  const next=units.map((unit,i)=>i===index?value:unit);setUnits(next);
  const price=priceFromUnits(...next as [string,string,string]);
  if(price!==null)setNotice?.(previous=>previous?{...previous,price,rule:{...previous.rule,price}}:null);
 };
 const current=classifyMarket({id:market||'tw-house-110',label:'',faction:'alliance'});
 const changeRegion=(region:Parameters<typeof switchRegion>[2])=>{
  setNotice?.(null);const next=switchRegion([],current,region);setMarket(next.id);rememberMarket(next.id);
  history.replaceState(null,'',introductionLink(next.id));
 };
 const search=(event:FormEvent)=>{event.preventDefault();if(query.trim())router.push(auctionLink(market||undefined,query));};
 const inspect=(item:Listing)=>setInfo(item);
 const itemLink=(item:Listing,className='intro-item-link')=><button type="button" className={className} onClick={()=>inspect(item)} onPointerEnter={()=>prefetchItemInfo(item.itemId,locale)} onFocus={()=>prefetchItemInfo(item.itemId,locale)} aria-label={`${c.viewItem} · ${itemDisplayName(item,locale)}`}><ItemArtwork item={item}/><span><ItemName item={item}/><small>{t(item.category)}</small></span><ArrowUpRight size={17}/></button>;
 const learn=()=>document.getElementById('how-it-works')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
 return <div ref={root} className="sky-home home-introduction">
  <SiteHeader active="intro" marketId={market||undefined} onRegionChange={changeRegion}/>
  <main className="intro-main">
   <section className="intro-hero" aria-labelledby="intro-title">
    <div className="intro-hero-copy"><p className="intro-eyebrow">{c.eyebrow}</p><h1 id="intro-title">{c.headline}</h1><p className="intro-lead">{c.lead}</p><div className="intro-actions"><Link className="intro-primary" href={auctionLink(market||undefined)}>{c.searchAction}<ArrowUpRight size={18}/></Link><button type="button" className="intro-text-action" onClick={learn}>{c.learnAction}<ArrowDown size={17}/></button></div></div>
    <div className="intro-search-board" data-reveal-card="">
     <div className="intro-board-heading"><Search size={19}/><span>{c.searchLabel}</span><span className="intro-small-brand">AUCTION HOUSE</span></div>
     <form className="intro-search" role="search" onSubmit={search}><label className="intro-sr-only" htmlFor="intro-item-search">{c.searchLabel}</label><Search size={19} aria-hidden="true"/><input id="intro-item-search" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={c.searchPlaceholder}/><button type="submit" disabled={!query.trim()} aria-label={c.searchAction}><ArrowRight size={20}/></button></form>
     <p className="intro-search-hint">{c.suggested}</p><div className="intro-example-items">{[items.titans,items.arcanite].map(item=><Link key={item.itemId} href={auctionLink(market||undefined,itemDisplayName(item,locale))}><ItemArtwork item={item}/><span><ItemName item={item}/><small>{t(item.category)}</small></span><ChevronRight size={18}/></Link>)}</div>
     <p className="intro-board-note">{c.searchHint}</p>
    </div>
    <span className="intro-scroll-note" aria-hidden="true"><ArrowDown size={16}/><span>SCROLL TO EXPLORE</span></span>
   </section>

   <section id="how-it-works" className="intro-feature intro-watch" aria-labelledby="intro-watch-title" data-reveal="">
    <div className="intro-feature-copy"><p className="intro-eyebrow">{c.watchLabel}</p><h2 id="intro-watch-title">{c.watchTitle}</h2><p className="intro-description">{c.watchDescription}</p><ol className="intro-steps">{c.watchSteps.map((step,index)=><li key={step}><span>{String(index+1).padStart(2,'0')}</span>{step}</li>)}</ol><Link className="intro-inline-link" href={auctionLink(market||undefined,itemDisplayName(items.titans,locale))}>{c.watchAction}<ArrowUpRight size={17}/></Link></div>
    <figure className="intro-watch-visual" data-reveal-card=""><div className="intro-preview-label"><Star size={15}/>{t('我的追蹤')}</div><div className="intro-watch-row"><button type="button" className={`intro-demo-star${watched?' is-watched':''}`} aria-pressed={watched} aria-label={watched?c.watchOn:c.watchOff} disabled={amount===null} onClick={event=>toggleDemo(event.currentTarget)}><Star className={watched?"watch-star-pop":undefined} size={24} fill={watched?'currentColor':'none'}/></button><ItemArtwork item={items.titans}/><span className="intro-watch-identity"><ItemName item={items.titans}/><small aria-live="polite">{watched?c.watchOn:c.watchTry}</small></span>{watched?<Check className="intro-demo-check" size={20}/>:<span className="intro-dotted-line"/>}</div><div className="intro-alert-preview"><span className="intro-bell-art"><BellRing size={28}/></span><h3>{c.alertTitle}</h3><p>{c.alertDescription}</p><div className="intro-currencies">{c.currency.map((unit,index)=><label key={unit}><i data-currency={index}/><input type="number" inputMode="numeric" min={0} max={index===0?undefined:99} step={1} required value={units[index]} aria-label={`${t("提醒金額")}：${unit}`} onChange={event=>changeUnit(index,event.target.value)}/><small>{unit}</small></label>)}</div>{amount===null&&<p role="status">{t('請輸入有效的整數金額，銀與銅需為 0–99。')}</p>}</div><figcaption>{demoNote}</figcaption></figure>
   </section>

   <section className="intro-feature intro-find" aria-labelledby="intro-find-title" data-reveal="">
    <div className="intro-feature-copy"><p className="intro-eyebrow">{c.findLabel}</p><h2 id="intro-find-title">{c.findTitle}</h2><p className="intro-description">{c.findDescription}</p><ol className="intro-steps">{c.findSteps.map((step,index)=><li key={step}><span>{String(index+1).padStart(2,'0')}</span>{step}</li>)}</ol><Link className="intro-inline-link" href={auctionLink(market||undefined)}>{c.findAction}<ArrowUpRight size={17}/></Link></div>
    <figure className="intro-find-visual" data-reveal-card=""><div className="intro-market-caption"><Globe size={18}/><span>{c.marketCaption}</span></div><div className="intro-market-route"><span>{current.id.split('-')[0].toUpperCase()}</span><ChevronRight size={15}/><span>{t(serverTypeNames[current.serverType??'unknown'])}</span><ChevronRight size={15}/><span>{t(factionNames[current.faction])}</span></div><div className="intro-search-route"><span className="intro-route-search"><Search size={22}/><span>{itemDisplayName(items.arcanite,locale)}</span></span><span className="intro-route-connector"/><div className="intro-route-result">{itemLink(items.arcanite)}<Link href={auctionLink(market||undefined,itemDisplayName(items.arcanite,locale))}>{c.searchAction}<ArrowUpRight size={16}/></Link></div></div><figcaption>{c.searchCaption}</figcaption></figure>
   </section>

   <section className="intro-feature intro-connect" aria-labelledby="intro-connect-title" data-reveal="">
    <div className="intro-feature-copy"><p className="intro-eyebrow">{c.connectLabel}</p><h2 id="intro-connect-title">{c.connectTitle}</h2><p className="intro-description">{c.connectDescription}</p><button type="button" className="intro-inline-link" onClick={()=>inspect(items.arcanite)}>{c.connectAction}<ArrowUpRight size={17}/></button></div>
    <figure className="intro-connect-visual" data-reveal-card=""><div className="intro-preview-label"><Link2 size={17}/>{c.recipeCaption}<span>{t('鍊金術')} 275</span></div><div className="intro-recipe-flow"><div className="intro-result">{itemLink(items.arcanite)}</div><ArrowDown className="intro-recipe-arrow" size={28}/><div className="intro-reagents">{itemLink(items.thorium)}<span className="intro-recipe-plus">+</span>{itemLink(items.crystal)}</div></div><figcaption>{c.recipeNote}</figcaption></figure>
   </section>

   <section className="intro-feature intro-equip" aria-labelledby="intro-equip-title" data-reveal="">
    <div className="intro-feature-copy"><p className="intro-eyebrow">{c.equipLabel}</p><h2 id="intro-equip-title">{c.equipTitle}</h2><p className="intro-description">{c.equipDescription}</p><ol className="intro-steps">{c.equipSteps.map((step,index)=><li key={step}><span>{String(index+1).padStart(2,'0')}</span>{step}</li>)}</ol><Link className="intro-inline-link" href={market?`/equipment?${new URLSearchParams({market})}`:'/equipment'}>{c.equipAction}<ArrowUpRight size={17}/></Link></div>
    <figure className="intro-equip-visual" data-reveal-card=""><div className="intro-preview-label"><Swords size={17}/>{c.equipPreview}<span>{c.equipSample}</span></div><div className="intro-equip-board"><div className="intro-equip-hero" role="img" aria-label={c.equipCaption}><span/></div><div className="intro-equip-flow"><dl className="intro-equip-choices">{c.equipChoices.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><ArrowDown className="intro-recipe-arrow" size={24} aria-hidden="true"/><div className="intro-equip-result"><Sparkles size={20}/><span><strong>{c.equipResult}</strong><small>{c.equipResultNote}</small></span></div></div></div><figcaption>{c.equipCaption}</figcaption></figure>
   </section>

   <section className="intro-destinations" aria-labelledby="intro-paths-title" data-reveal=""><p className="intro-eyebrow">YOUR NEXT ADVENTURE</p><h2 id="intro-paths-title">{c.pathsTitle}</h2><p>{c.pathsDescription}</p><div className="intro-actions"><Link className="intro-primary" href={auctionLink(market||undefined)}>{c.searchAction}<ArrowUpRight size={18}/></Link><Link className="intro-inline-link" href={marketOverviewLink(market||undefined)}>{c.marketAction}<ArrowRight size={17}/></Link></div><div className="intro-explore-links"><Link href={market?`/growth?${new URLSearchParams({market})}`:'/growth'}><Shield size={24}/><span><strong>{c.reputationAction}</strong><small>{c.reputationDescription}</small></span><ArrowUpRight size={19}/></Link><Link href={market?`/dungeons?${new URLSearchParams({market})}`:'/dungeons'}><Compass size={24}/><span><strong>{c.dungeonAction}</strong><small>{c.dungeonDescription}</small></span><ArrowUpRight size={19}/></Link></div><p className="intro-data-note">{c.dataNote}</p></section>
   <footer className="intro-about"><AboutAuthor/></footer>
  </main>
  <ItemInfoDialog marketId={market||'tw-house-110'} item={info} onClose={()=>setInfo(null)} onViewMarket={item=>router.push(auctionLink(market||undefined,itemDisplayName(item,locale)))}/>
 </div>;
}
