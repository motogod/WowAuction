'use client';
import {Badge,Button,HStack,Stack,Text} from '@chakra-ui/react';
import {useI18n} from './i18n-provider';
import type {useDiscordBinding} from '@/hooks/use-discord-binding';
export function DiscordNotifications({discord}:{discord:ReturnType<typeof useDiscordBinding>}){
 const {t}=useI18n(),binding=discord.status?.binding;
 return <Stack gap="2"><HStack justify="space-between"><Text fontSize="sm" fontWeight="600">{t('Discord 提醒')}</Text><Badge colorPalette={binding?.enabled?'purple':'gray'}>{t(binding?binding.enabled?'已綁定':'已暫停':'未綁定')}</Badge></HStack>
  <Text fontSize="xs" color="fg.muted">{t('綁定後，到價提醒會由 Bot 傳送私訊；網頁關閉也能收到。')}</Text>
  {binding&&<Text fontSize="sm">{binding.name}</Text>}
  {!binding&&<Text fontSize="xs" color="fg.muted">{t('授權時會加入通知專用 Discord 伺服器，請允許該伺服器的私訊。')}</Text>}
  {binding?.error&&<Text role="status" fontSize="xs" color="orange.fg">{t('Discord 私訊暫時無法送達，請確認隱私設定後重新綁定。')}</Text>}
  <HStack gap="2" flexWrap="wrap"><Button size="xs" colorPalette="purple" loading={discord.busy} disabled={!discord.status?.configured||discord.busy} onClick={discord.connect}>{t(binding?'重新綁定 Discord':'綁定我的 Discord')}</Button>{binding&&<Button size="xs" variant="ghost" disabled={discord.busy} onClick={discord.disconnect}>{t('解除綁定')}</Button>}</HStack>
  {discord.status&&!discord.status.configured&&<Text fontSize="xs" color="fg.muted">{t('Discord 通知尚未開放')}</Text>}
  {discord.error&&<Text role="status" fontSize="xs" color="orange.fg">{t('Discord 設定暫時無法讀取，請稍後重試。')} <Button size="xs" variant="plain" onClick={discord.reload}>{t('重試')}</Button></Text>}
  {binding&&<Text fontSize="xs" color="fg.muted">{t('解除綁定只停止此瀏覽器的 Discord 推播，保留追蹤與站內提醒。')}</Text>}
 </Stack>;
}
