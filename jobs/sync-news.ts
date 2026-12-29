import {mkdir,writeFile,rename} from 'node:fs/promises';
import {articles} from '../src/data/official-news';
import {cacheFile,readIssues} from '../src/lib/news-cache';
import {news,forum,parseHotfixes,parsePost,latest} from '../src/lib/news-feed';

async function get(url:string){
 const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('News HTTP '+response.status+' '+url);
 return response;
}
async function sync(){
 const previous=await readIssues();
 const [index,search]=await Promise.all([
  get(news+'/en-us/world-of-warcraft').then(r=>r.text()),
  get(forum+'/search.json?q=group%3Acommunity-manager%20in%3Afirst%20order%3Alatest').then(r=>r.json()),
 ]);
 const path=index.match(/href="(\/en-us\/article\/\d+\/wow-forever-hotfixes-[a-z0-9-]+)"/i)?.[1];
 if(!path||!search.topics?.length)throw Error('Official news index unavailable');
 const source=news+path;
 const fixes=parseHotfixes(await (await get(source)).text(),source);
 const posts=[];
 for(const topic of search.topics){
  if(topic.category_id!==347||!Number.isSafeInteger(topic.id))continue;
  const date=new Date(Date.parse(topic.created_at)+28800000).toISOString().slice(0,10);
  if(date<previous[4].date)continue;
  posts.push(parsePost(await (await get(forum+'/t/'+topic.id+'.json')).json()));

 }
 const issues=latest(previous,posts.reverse(),fixes,articles);
 await mkdir('.data',{recursive:true});
 const tmp=cacheFile+'.'+process.pid+'.tmp';
 await writeFile(tmp,JSON.stringify(issues),{mode:0o600});
 await rename(tmp,cacheFile);
 console.log('News synced',fixes.length,'hotfix dates,',posts.length,'staff posts:',issues.map(i=>i.date));
}
await sync();
