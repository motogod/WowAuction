'use client';
import {ChakraProvider} from '@chakra-ui/react';
import {uiSystem} from '@/lib/ui-system';
import {InAppAlertsProvider} from '../in-app-alerts';
import {I18nProvider} from '../i18n-provider';
import {ThemeProvider} from 'next-themes';
export function Provider({children}:{children:React.ReactNode}){
 return <ChakraProvider value={uiSystem}><ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange><I18nProvider><InAppAlertsProvider>{children}</InAppAlertsProvider></I18nProvider></ThemeProvider></ChakraProvider>;
}
