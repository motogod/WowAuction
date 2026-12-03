'use client';
import {ChakraProvider,defaultSystem} from '@chakra-ui/react';
import {InAppAlertsProvider} from '../in-app-alerts';
import {I18nProvider} from '../i18n-provider';
import {ThemeProvider} from 'next-themes';
export function Provider({children}:{children:React.ReactNode}){
 return <ChakraProvider value={defaultSystem}><ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange><I18nProvider><InAppAlertsProvider>{children}</InAppAlertsProvider></I18nProvider></ThemeProvider></ChakraProvider>;
}
