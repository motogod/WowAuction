'use client';
import {createContext,useContext,useState,useId,useEffect,useRef,type ReactNode,type Dispatch,type SetStateAction} from 'react';
import {usePathname} from 'next/navigation';
import {Price} from './price';
import {Badge,Box,Button,CloseButton,HStack,IconButton,Popover,Portal,Separator,Stack,Text} from '@chakra-ui/react';
import {Bell,BellRing,RefreshCw,ChevronDown} from 'lucide-react';
import {useDiscordBinding,discordResultText} from '@/hooks/use-discord-binding';
import {DiscordNotifications} from './discord-notifications';
import {useSystemNotifications} from '@/hooks/use-system-notifications';
import {useInAppAlerts} from '@/hooks/use-in-app-alerts';
import {alertWasNotified,type AlertNotice} from '@/lib/in-app-alerts';
import {auctionLink} from '@/lib/auction-link';
import {itemDisplayName,intlLocales} from '@/lib/locales';
import {MarketBadges} from './market-badges';
import {AlertItemSummary} from './alert-item-summary';
import {AlertPriceComparison} from './alert-price-comparison';
import {useI18n} from './i18n-provider';
const DemoContext=createContext<{notice:AlertNotice|null;setNotice:Dispatch<SetStateAction<AlertNotice|null>>}|null>(null);
export function useIntroductionNotice(){return useContext(DemoContext);}
export const OPEN_ALERT_ITEM_EVENT='wow-auction-open-alert-item';
const Context=createContext<(ReturnType<typeof useInAppAlerts>&{system:ReturnType<typeof useSystemNotifications>;discord:ReturnType<typeof useDiscordBinding>})|null>(null);
export function useAlertWasNotified(key:string,rule:import('@/lib/model').PriceAlertRule|undefined){
 const alerts=useContext(Context);return alertWasNotified(alerts?.states??{},key,rule);
}
export function InAppAlertsProvider({children}:{children:ReactNode}){
 const alerts=useInAppAlerts(),{t}=useI18n();
 const [notice,setNotice]=useState<AlertNotice|null>(null),pathname=usePathname();
 useEffect(()=>{setNotice(null);},[pathname]);
 const system=useSystemNotifications(alerts.notices),discord=useDiscordBinding();
 return <DemoContext.Provider value={{notice,setNotice}}><Context.Provider value={{...alerts,system,discord}}>{children}<Portal><Stack position="fixed" bottom="4" right={{base:'4',md:'6'}} left={{base:'4',sm:'auto'}} w={{sm:'360px'}} zIndex="1600" gap="3" maxH="calc(100dvh - 32px)" overflowY="auto" pointerEvents="none" role="status" aria-live="polite" aria-label={t('站內到價通知')}>{discord.result&&<Box bg="bg.panel" borderWidth="1px" borderColor={discord.result==='connected'?'teal.muted':'border'} borderRadius="lg" p="4" shadow="lg" pointerEvents="auto"><HStack justify="space-between"><Text fontSize="sm">{t(discordResultText(discord.result))}</Text><CloseButton size="xs" onClick={discord.dismissResult} aria-label={t('關閉通知')}/></HStack></Box>}{alerts.toasts.map(notice=><Box key={notice.id} className="alert-toast-enter" bg="bg.panel" color="fg" borderWidth="1px" borderColor="teal.muted" borderRadius="lg" shadow="lg" p="4" pointerEvents="auto"><HStack justify="space-between" mb="2"><HStack gap="2" color="teal.fg"><BellRing size={17} style={{color:'var(--watch-alert-color)'}}/><Text fontSize="sm" fontWeight="600">{t('到價提醒已達成')}</Text></HStack><CloseButton size="xs" aria-label={t('關閉通知')} onClick={()=>alerts.dismiss(notice.id)}/></HStack><NoticeAnchor notice={notice} onOpen={()=>alerts.markRead(notice.id)}><Box p="2"><NoticeDetails notice={notice}/></Box></NoticeAnchor></Box>)}</Stack></Portal></Context.Provider></DemoContext.Provider>;
}
function NoticeDetails({notice,identity=true}:{notice:AlertNotice;identity?:boolean}){
 const {t,locale}=useI18n();
 return <Stack gap="2">{identity&&<AlertItemSummary item={notice.item} compact/>}<MarketBadges market={notice.market}/><AlertPriceComparison price={notice.price} rule={notice.rule}/><Text fontSize="xs" color="fg.muted">{t('提醒建立時間')} {notice.rule.createdAt?<>{new Date(notice.rule.createdAt).toLocaleString(intlLocales[locale],{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})} {t('（台北時間）')}</>:t('未紀錄')}</Text></Stack>;
}
function NoticeAnchor({notice,onOpen,children}:{notice:AlertNotice;onOpen:()=>void;children:ReactNode}){
 const {t,locale}=useI18n(),name=itemDisplayName(notice.item,locale),href=`${auctionLink(notice.market.id,name)}&alert=1`;
 return <Box asChild display="block" borderRadius="md" cursor="pointer" transition="background-color 160ms ease" _hover={{bg:'teal.subtle'}} _motionReduce={{transition:'none'}} _focusVisible={{outline:'2px solid',outlineColor:'teal.focusRing',outlineOffset:'-2px'}}><a href={href} aria-label={t(`查看${name}拍賣場`)} style={{color:'inherit',textDecoration:'none'}} onClick={event=>{if(event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&location.pathname==='/auctions'){event.preventDefault();window.dispatchEvent(new CustomEvent(OPEN_ALERT_ITEM_EVENT,{detail:{marketId:notice.market.id,query:name}}));}onOpen();}}>{children}</a></Box>;
}
function NoticeHistoryItem({notice,onOpen,onDelete,onRead}:{notice:AlertNotice;onOpen:()=>void;onDelete:()=>void;onRead:()=>void}){
 const {t}=useI18n(),[expanded,setExpanded]=useState(false),detailsId=useId();
 return <Box onPointerEnter={event=>{if(!notice.read&&(event.pointerType==='mouse'||event.pointerType==='pen'))onRead();}} onPointerDown={event=>{if(!notice.read&&event.pointerType==='touch')onRead();}} position="relative" borderBottomWidth="1px" borderRadius="md" transition="background-color 160ms ease" _hover={{bg:'teal.subtle'}} _motionReduce={{transition:'none'}}>
  <NoticeAnchor notice={notice} onOpen={onOpen}><Box p="3">
   <Stack gap="1" pr="16"><AlertItemSummary item={notice.item} compact/><HStack gap="2" fontSize="xs" color="fg.muted" flexWrap="wrap"><AlertPriceComparison price={notice.price} rule={notice.rule} compact/></HStack></Stack>
   <Box id={detailsId} display="grid" gridTemplateRows={expanded?'1fr':'0fr'} opacity={expanded?1:0} aria-hidden={!expanded} transition="grid-template-rows 260ms ease, opacity 200ms ease" _motionReduce={{transition:'none'}}><Box overflow="hidden" minH="0"><Box pt="3"><NoticeDetails notice={notice} identity={false}/></Box></Box></Box>
  </Box></NoticeAnchor>
  <IconButton position="absolute" top="2" right="9" size="xs" variant="ghost" color="fg.muted" _hover={{bg:'teal.muted',color:'teal.fg'}} aria-label={t(expanded?'收合通知詳情':'展開通知詳情')} title={t(expanded?'收合通知詳情':'展開通知詳情')} aria-expanded={expanded} aria-controls={detailsId} onClick={()=>{if(!notice.read)onRead();setExpanded(value=>!value);}}><Box transform={expanded?'rotate(180deg)':'rotate(0deg)'} transition="transform 260ms ease" _motionReduce={{transition:'none'}}><ChevronDown size={16}/></Box></IconButton>
  <CloseButton position="absolute" top="2" right="1" size="xs" color="fg.muted" _hover={{bg:'red.subtle',color:'red.fg'}} aria-label={t('刪除通知')} title={t('刪除通知')} onClick={onDelete}/>
 </Box>;
}
export function AlertInbox(){
 const alerts=useContext(Context),demo=useIntroductionNotice(),{t,locale}=useI18n(),[open,setOpen]=useState(false);
 const unread=(alerts?.unread??0)+(demo?.notice?1:0);
 const close=()=>{setOpen(false);demo?.setNotice(null);};
 const demoLabel=locale==='en'?'Demo notification':locale==='ko'?'예시 알림':'示意通知';
 const nudged=useRef(false),[nudge,setNudge]=useState(0);
 useEffect(()=>{if(unread&&!nudged.current){nudged.current=true;setNudge(1);}},[unread]);
 if(!alerts)return null;
 return <Popover.Root open={open} onOpenChange={event=>{if(event.open)setOpen(true);else close();}} lazyMount unmountOnExit positioning={{placement:'bottom-end',gutter:12}}><Popover.Trigger asChild><IconButton data-alert-inbox-trigger="" position="relative" flexShrink={0} size="sm" variant="ghost" color="var(--watch-alert-color)" _hover={{bg:'yellow.subtle'}} aria-label={`${t('站內通知')}${unread?` (${unread})`:''}`} title={t('站內通知')}><Bell key={nudge} className={nudge?'alert-bell-return-shake':undefined} size={18} fill={unread?'currentColor':'none'}/>{unread>0&&<Badge position="absolute" top="0" right="0" colorPalette="teal" size="xs" borderRadius="full" minW="4" justifyContent="center">{unread>99?'99+':unread}</Badge>}</IconButton></Popover.Trigger><Portal><Popover.Positioner><Popover.Content w="min(380px, calc(100vw - 32px))" maxH="75vh" overflowY="auto" borderRadius="lg" shadow="lg"><Popover.Body p="4"><HStack justify="space-between" gap="3" mb="2"><Popover.Title fontWeight="600">{t('站內通知')}</Popover.Title><CloseButton size="xs" aria-label={t('關閉通知')} onClick={close}/><HStack gap="1"><Button size="xs" variant="ghost" loading={alerts.checking} disabled={!alerts.count} onClick={alerts.checkNow}><RefreshCw size={13}/>{t('立即檢查')}</Button>{alerts.notices.length>0&&<Button size="xs" variant="ghost" onClick={alerts.clear}>{t('清空')}</Button>}</HStack></HStack><Text fontSize="xs" color="fg.muted">{t('系統隨行情同步判斷，網頁每分鐘讀取通知，回到頁面會立即更新。')}</Text><Text fontSize="xs" color="fg.muted" mt="1">{t('以最新拍賣資料判斷，並非遊戲內即時刊登。')}</Text>{alerts.lastCheck&&<Text fontSize="xs" color="fg.muted" mt="1">{t('上次檢查')} {new Date(alerts.lastCheck).toLocaleTimeString(intlLocales[locale],{hour:'2-digit',minute:'2-digit',hour12:false})}</Text>}{alerts.error&&<Text role="status" fontSize="xs" color="orange.fg" mt="2">{t('提醒同步或通知讀取暫時失敗，稍後會自動重試。')}</Text>}{alerts.stale&&<Text role="status" fontSize="xs" color="orange.fg" mt="2">{t('部分市場資料已過期或尚無資料，暫不觸發提醒。')}</Text>}{alerts.storageError&&<Text role="status" fontSize="xs" color="orange.fg" mt="2">{t('提醒紀錄無法儲存，重新開啟時可能再次提示。')}</Text>}{demo?.notice&&<Box mt="3" p="3" borderWidth="1px" borderColor="teal.muted" borderRadius="md" bg="teal.subtle" role="status"><HStack justify="space-between" mb="2"><Badge colorPalette="teal">{demoLabel}</Badge><CloseButton size="xs" aria-label={t('關閉通知')} onClick={()=>demo.setNotice(null)}/></HStack><AlertItemSummary item={demo.notice.item} compact/><HStack mt="2" fontSize="sm"><Text>{t('到價提醒')}</Text><Price value={demo.notice.rule.price}/></HStack><Text fontSize="xs" color="fg.muted" mt="2">{locale==='en'?'Preview only. Cleared when closed or when you leave the page.':locale==='ko'?'예시입니다. 닫거나 페이지를 이동하면 사라집니다.':'僅供操作示意，關閉或離開首頁即清除。'}</Text></Box>}<Separator my="3"/><Stack gap="2"><HStack justify="space-between"><Text fontSize="sm" fontWeight="600">{t('瀏覽器提醒')}</Text><Badge colorPalette={alerts.system.enabled&&alerts.system.permission==='granted'?'teal':'gray'}>{t(alerts.system.enabled&&alerts.system.permission==='granted'?'已開啟':'未開啟')}</Badge></HStack><Text fontSize="xs" color="fg.muted">{t('切換分頁或最小化時，透過瀏覽器發送通知；網頁關閉後不會即時提醒。')}</Text>{alerts.system.permission==='unsupported'?<Text fontSize="xs" color="orange.fg">{t('此環境不支援瀏覽器提醒，請使用 HTTPS 或 localhost。')}</Text>:alerts.system.permission==='denied'?<Text fontSize="xs" color="orange.fg">{t('通知權限已被封鎖，請至瀏覽器的網站設定允許通知。')}</Text>:<HStack gap="2" flexWrap="wrap">{alerts.system.enabled&&alerts.system.permission==='granted'?<><Button size="xs" variant="ghost" onClick={alerts.system.disable}>{t('關閉瀏覽器提醒')}</Button></>:<Button size="xs" colorPalette="teal" loading={alerts.system.busy} onClick={alerts.system.enable}>{t('開啟瀏覽器提醒')}</Button>}</HStack>}{alerts.system.enabled&&alerts.system.permission==='granted'&&<Text fontSize="xs" color="fg.muted">{t('未看到橫幅時，請檢查系統通知設定與勿擾模式。')}</Text>}{alerts.system.error&&<Text role="status" fontSize="xs" color="orange.fg">{t('瀏覽器提醒無法送出，請檢查瀏覽器與作業系統的通知設定。')}</Text>}</Stack><Separator my="3"/><DiscordNotifications discord={alerts.discord}/><Separator my="3"/><Text fontSize="xs" color="fg.muted" mb="3">{t("僅保留最新 3 則通知；新增通知時，會自動刪除最舊的一則。")}</Text>{!alerts.notices.length?<Text color="fg.muted" fontSize="sm" py="5" textAlign="center">{t(alerts.count?'尚無到價通知':'點擊商品現價設定到價提醒。')}</Text>:<Stack gap="3">{alerts.notices.map(notice=><NoticeHistoryItem key={notice.id} notice={notice} onRead={()=>alerts.markRead(notice.id)} onOpen={()=>{alerts.markRead(notice.id);setOpen(false);}} onDelete={()=>alerts.removeNotice(notice.id)}/>)}</Stack>}</Popover.Body></Popover.Content></Popover.Positioner></Portal></Popover.Root>;
}
