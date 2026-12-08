import {createSystem,defaultConfig,defineConfig} from '@chakra-ui/react';

/** Shared dark input contrast; field-specific focus and semantic accents stay local. */
export const uiSystem=createSystem(defaultConfig,defineConfig({
 theme:{recipes:{input:{base:{
  _dark:{
   color:'#f4f4f5',bg:'#141416',borderColor:'#71717a',
   _placeholder:{color:'#c4c4cc',opacity:1},
   _hover:{borderColor:'#a1a1aa'},
   _invalid:{borderColor:'border.error'},
  },
 }}}},
}));
