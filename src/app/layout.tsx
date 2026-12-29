import type {Metadata} from 'next';
import './globals.css';
import './home-theme.css';
import './theme-interactions.css';
import './tool-polish.css';
import './extended-hero.css';
import './introduction.css';
import {SiteShell} from '@/components/site-header';
import {VisitorTracker} from '@/components/visitor-tracker';
import {Provider} from '@/components/ui/provider';
export const metadata:Metadata={title:'魔獸世界永恆拍賣行 | WoW Auction',description:'魔獸世界永恆拍賣場物品與市場查詢'};
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="zh-Hant" suppressHydrationWarning><body><Provider><VisitorTracker/><SiteShell>{children}</SiteShell></Provider></body></html>;}
