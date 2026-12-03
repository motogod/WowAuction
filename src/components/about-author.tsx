'use client';
import Image from 'next/image';
import {Box,Flex,HStack,Stack,Text} from '@chakra-ui/react';
import {ArrowUpRight,AtSign} from 'lucide-react';
import {useI18n} from './i18n-provider';
export function AboutAuthor(){
 const {t}=useI18n();
 return <Box as="section" aria-labelledby="about-author-title" mt={{base:'10',md:'14'}} pt="6" borderTopWidth="1px" borderColor="border">
  <Flex direction="column" gap="4" align="center" textAlign="center" maxW="760px" mx="auto">
   <Box flexShrink={0} boxSize={{base:'12',sm:'14'}} borderRadius="full" overflow="hidden" opacity="0.9" mt="0.5">
    <Image src="/about-avatar.png" alt={t('motogod19 的貓咪頭像')} width={56} height={56} sizes="56px" loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:'50% 40%'}}/>
   </Box>
   <Stack gap="3" minW="0" align="center">
    <Text as="h2" id="about-author-title" fontSize="xs" fontWeight="500" color="fg.muted">{t('關於我')}</Text>
    <Stack gap="3" fontSize="sm" color="fg.muted" lineHeight="1.85">
     <Text>{t('你好，旅行者，我是 Morton，一名 React Native 手機應用開發工程師。從遊戲新創、軟體外包到現在的電商領域，一路把不同產業的需求與想法，打造成使用者每天拿在手上的產品。')}</Text>
     <Text>{t('這次回歸《魔獸世界》，除了練等、打副本，也拉著 AI 一起開工，做起拍賣場的行情工具。把零散的交易資料整理成價格走勢與提醒，讓每次買進、賣出，都多一點依據、少一點憑感覺。')}</Text>
     <Text>{t('寫程式是本業，研究艾澤拉斯的生意是副業。自己少當一點盤子，讓別人來吧。')}</Text>
     <Text fontWeight="600" color="fg">{t('願風指引你的道路，也願你每次逛拍賣場，都能滿載而歸。')}</Text>
    </Stack>
    <HStack gap="3" flexWrap="wrap" justify="center" mt="1">
    <Box asChild alignSelf="center" borderRadius="sm" color="fg.muted" fontSize="xs" transition="color 160ms ease" _hover={{color:'teal.fg'}} _focusVisible={{outline:'2px solid',outlineColor:'teal.focusRing',outlineOffset:'4px'}}>
     <a href="https://www.threads.com/@motogod19" target="_blank" rel="noopener noreferrer" aria-label={t('在 Threads 上追蹤 motogod19（另開分頁）')}><HStack as="span" gap="1.5"><AtSign size={13} aria-hidden="true"/><span>Threads · @motogod19</span><ArrowUpRight size={12} aria-hidden="true"/></HStack></a>
    </Box>
    <Text fontSize="xs" color="fg.muted">{t('有任何意見或想法皆可私訊我')}</Text>
    </HStack>
   </Stack>
  </Flex>
 </Box>;
}
