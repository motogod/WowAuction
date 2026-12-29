'use client';
import {useI18n} from '@/components/i18n-provider';
import {Box,IconButton} from '@chakra-ui/react';
import {RefreshCw} from 'lucide-react';

export function RefreshButton({loading,onRefresh}:{loading:boolean;onRefresh:()=>void}){
 const {t}=useI18n();
 return <IconButton className="refresh-icon-button" data-refresh="" size="sm" variant="ghost" boxSize="9" minW="9" p="0" borderRadius="full" flexShrink={0}
  disabled={loading} aria-busy={loading} aria-label={t(loading?'更新中':'重新整理')} title={t(loading?'更新中':'重新整理')}
  _disabled={{opacity:1,cursor:'wait'}} onClick={onRefresh}>
  <Box as="span" display="inline-flex" className={loading?'market-refresh-spinning':undefined}><RefreshCw size={17} aria-hidden="true"/></Box>
 </IconButton>;
}
