import {readFile} from 'node:fs/promises';
import {articles} from '../data/official-news';
import type {Issue} from './news-layout';
import {latest,forum,news} from './news-feed';
export const cacheFile='.data/official-news.json';
export async function readIssues():Promise<Issue[]>{
 try{
  const issues:Issue[]=JSON.parse(await readFile(cacheFile,'utf8'));
  if(issues.length===5&&issues.every(row=>/^20\d\d-\d\d-\d\d$/.test(row.date)&&
   (row.source.startsWith(forum+'/t/')||row.source.startsWith(news+'/en-us/article/'))&&
   (!row.details||row.details.every(d=>(d.source.startsWith(forum+'/t/')||d.source.startsWith(news+'/en-us/article/'))&&
    typeof d.title==='string'&&d.blocks.every(b=>typeof b.heading==='string'&&b.lines.every(t=>typeof t==='string'))))&&
   [row.copy.en,row.copy.ko,row.copy['zh-TW']].every(c=>typeof c.title==='string'&&typeof c.lead==='string'&&
    c.sections.length&&c.sections.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(t=>typeof t==='string')))))
   return latest(issues,articles);
 }catch{/* Missing or damaged cache: keep the bundled editions. */}
 return latest(articles);
}
