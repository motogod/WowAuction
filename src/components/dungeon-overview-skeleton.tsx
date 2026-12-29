'use client';
import {Box,Skeleton,Stack,Text} from '@chakra-ui/react';
import {useI18n} from './i18n-provider';

export function DungeonOverviewSkeleton(){
 const {t}=useI18n();
 return <Box aria-busy="true" aria-label={t('副本列表')}>
  {[{level:50,cards:6},{level:40,cards:3}].map(({level,cards})=><section className="dungeon-level-group" key={level}>
   <Text as="h2" className="dungeon-level-heading" fontSize="md" fontWeight="600" mb="3"><span className="dungeon-level-heading-content">{t('等級')} {level} ~ {level+10}</span></Text>
   <div className="dungeon-overview" aria-hidden="true">
    {Array.from({length:cards},(_,index)=><Box key={index} minH="155px" borderWidth="1px" borderRadius="12px" bg="bg.subtle" p="22px">
     <Stack gap="3">
      <Skeleton h="3" w="24"/>
      <Skeleton h="7" w={index%2?'65%':'80%'}/>
      <Skeleton h="3" w="55%"/>
     </Stack>
    </Box>)}
   </div>
  </section>)}
 </Box>;
}
