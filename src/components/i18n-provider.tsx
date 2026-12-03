'use client';
import {createContext,useCallback,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import {parseLocale,intlLocales,type Locale} from '@/lib/locales';
import {translate} from '@/lib/translations';
import {initialPreferences,LANGUAGE_KEY} from '@/lib/initial-preferences';
type Translate=<T>(value:T)=>T;
const Context=createContext<{locale:Locale;t:Translate;setLocale:(locale:Locale)=>void}>({locale:'zh-TW',t:value=>value,setLocale:()=>{}});
export function I18nProvider({children,initialLocale='zh-TW'}:{children:ReactNode;initialLocale?:Locale}){
 const [locale,changeLocale]=useState<Locale>(initialLocale);
 useEffect(()=>{let active=true;initialPreferences().then(settings=>{if(active)changeLocale(settings.locale);});const sync=(e:StorageEvent)=>{if(e.key===LANGUAGE_KEY)changeLocale(parseLocale(e.newValue));};window.addEventListener('storage',sync);return()=>{active=false;window.removeEventListener('storage',sync);};},[]);
 useEffect(()=>{document.documentElement.lang=intlLocales[locale];document.title=locale==='zh-TW'?'魔獸世界永恆拍賣行 | WoW Auction':locale==='en'?'WoW Forever Auction House':'월드 오브 워크래프트 영원 경매장';},[locale]);
 const setLocale=useCallback((next:Locale)=>{changeLocale(next);try{localStorage.setItem(LANGUAGE_KEY,next);}catch{}},[]);
 const t=useCallback<Translate>(value=>{if(typeof value==='string')return translate(value,locale) as typeof value;if(Array.isArray(value))return value.map(v=>typeof v==='string'?translate(v,locale):v) as typeof value;return value;},[locale]);
 const state=useMemo(()=>({locale,t,setLocale}),[locale,t,setLocale]);
 return <Context.Provider value={state}>{children}</Context.Provider>;
}
export const useI18n=()=>useContext(Context);
