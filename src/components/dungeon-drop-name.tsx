'use client';
import {useEffect,useState} from 'react';
import {useI18n} from './i18n-provider';
import {hasChineseName} from '@/lib/item-name';
import {itemDetails} from '@/lib/item-info-cache';
export function DungeonDropName({itemId,name,translated=false}:{itemId:number;name:string;translated?:boolean}){
 const {locale}=useI18n();const [detail,setDetail]=useState(()=>itemDetails.peek(itemId,locale));
 useEffect(()=>{setDetail(itemDetails.peek(itemId,locale));return itemDetails.subscribe(itemId,locale,setDetail);},[itemId,locale,name]);
 const display=detail&&(locale!=='zh-TW'||hasChineseName(detail.name))?detail.name:name;
 return <>{display}{translated&&display===name&&(!detail||detail.source==='community')&&<span style={{fontSize:'10px',fontWeight:400,marginLeft:'6px',color:'var(--chakra-colors-fg-muted)'}}>{locale==='zh-TW'?'暫譯':'Reference translation'}</span>}</>;
}
