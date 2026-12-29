'use client';
import {Button} from '@chakra-ui/react';
import {ArrowLeft} from 'lucide-react';
export function ParchmentBackButton({label,onClick}:{label:string;onClick:()=>void}){
 return <Button type="button" h="8" size="xs" variant="subtle" borderWidth="1px" borderColor="#d8c7a7" borderRadius="full" bg="#f5eddd" color="#665034" _dark={{bg:'#382f22',color:'#f0dfbf',borderColor:'#796347'}} _hover={{bg:'#ede0c7',borderColor:'#b89a68',_dark:{bg:'#4a3c29',borderColor:'#ae8b58'}}} _focusVisible={{outline:'2px solid',outlineColor:'#ae8b58',outlineOffset:'2px'}} px="2.5" gap="1.5" fontSize="xs" fontWeight="600" flexShrink={0} onClick={onClick}><ArrowLeft size={14}/>{label}</Button>;
}
