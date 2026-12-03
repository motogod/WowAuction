'use client';
import {useEffect,useRef,useState} from 'react';
import {useI18n} from '@/components/i18n-provider';
import {IconButton} from '@chakra-ui/react';
import {Bell} from 'lucide-react';
import type {PriceAlertRule} from '@/lib/model';
import {useAlertWasNotified} from './in-app-alerts';
export function AlertToggle({name,pulse,shake=0,onClick,noticeKey,rule,viewKey}:{name:string;pulse:number;shake?:number;onClick:()=>void;noticeKey:string;rule:PriceAlertRule;viewKey:string}){
 const {t:ui,locale:language}=useI18n();
 const notified=useAlertWasNotified(noticeKey,rule);
 const [entry,setEntry]=useState(0),lastEntry=useRef(0);
 useEffect(()=>{
  if(!notified)return;
  const resume=()=>{const now=Date.now();if(document.visibilityState==='visible'&&document.hasFocus()&&now-lastEntry.current>500){lastEntry.current=now;setEntry(value=>value+1);}};
  window.addEventListener('focus',resume);document.addEventListener('visibilitychange',resume);
  return()=>{window.removeEventListener('focus',resume);document.removeEventListener('visibilitychange',resume);};
 },[notified]);

 return <IconButton data-alert-toggle="" size="xs" variant="ghost" flexShrink={0} borderRadius="full" color="var(--watch-alert-color)" _hover={{bg:'yellow.subtle'}} aria-label={ui(notified?`${name}已通知，點擊修改提醒`:`修改${name}的到價提醒`)} title={ui(notified?"此設定已發送過通知，點擊修改提醒":"已設定站內提醒，點擊修改")} onClick={onClick}><Bell key={`${pulse}:${shake}:${notified}:${viewKey}:${entry}`} size={16} fill={notified?'none':'currentColor'} className={notified?'alert-bell-return-shake':shake?'alert-bell-shake':pulse?'alert-bell-pop':undefined}/></IconButton>;
}
