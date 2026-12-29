import type {Issue,NewsCopy,NewsDetail} from './news-layout';

export const forum='https://us.forums.blizzard.com/en/wow';
export const news='https://news.blizzard.com';
export function latest(...groups:(readonly Issue[])[]){
 const dates=new Map<string,Issue>();
 for(const group of groups)for(const issue of group){
  const prior=dates.get(issue.date);
  const details=new Map<string,NewsDetail>();
  for(const entry of [...prior?.details??[],...issue.details??[]]){
   // The hotfix URL slug changes whenever the rolling article is updated.
   const key=entry.source.startsWith(news+'/')?'hotfix':entry.source;
   details.set(key,entry);
  }
  dates.set(issue.date,details.size?{...issue,details:[...details.values()]}:issue);
 }
 return [...dates.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
}
function plain(html:string){
 return html.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&')
  .replace(/&#39;|&rsquo;/g,'’').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
}
function extract(date:string,source:string,title:string,html:string,hotfix:boolean):Issue{
 const blocks:NewsDetail['blocks']=[];
 let heading='';
 for(const block of html.split(/<\/?(?:li|p|h[1-6]|ul|ol|br|div|blockquote)\b[^>]*>/i)){
  const text=plain(block);
  if(!text)continue;
  if(/^\s*<(strong|b)\b[^>]*>.*<\/\1>\s*$/is.test(block)){
   heading=heading?heading+' · '+text:text;
   continue;
  }
  if(heading||!blocks.length)blocks.push({heading,lines:[]});
  blocks[blocks.length-1].lines.push(text);
  heading='';
 }
 if(heading)blocks.push({heading:'',lines:[heading]});
 if(!blocks.length)throw Error('No readable announcement text: '+date);
 const lead=blocks[0].lines[0];
 const sections:[string,string][]=[];
 for(const [index,block] of blocks.entries()){
  const body=block.lines.slice(index===0?1:0);
  if(body.length)sections.push([block.heading||String(index+1).padStart(2,'0'),body.join(' ')]);
 }
 if(!sections.length)sections.push([blocks[0].heading||title,lead]);
 const copy=(type:string,note:string):NewsCopy=>({title,type,lead:sections[0][1]===lead?type:lead,sections,note});
 return {date,source,details:[{title,source,blocks}],copy:{
  en:copy(hotfix?'Blizzard · Hotfixes':'Blizzard · Blue post','Selected excerpts.'),
  'zh-TW':copy(hotfix?'暴雪官方 · 熱修':'暴雪藍帖','以上為英文原文節選。'),
  ko:copy(hotfix?'블리자드 · 핫픽스':'블리자드 공식 글','영어 원문 발췌입니다.'),
 }};
}
export function parseHotfixes(html:string,source:string){
 const blog=html.split(/<section class="blog"[^>]*>/)[1]?.split('</section>')[0]??'';
 const dates=[...blog.matchAll(/<p[^>]*>\s*(?:<[^>]+>\s*)*([A-Z][a-z]+ \d{1,2}, 20\d\d)\s*(?:<\/[^>]+>\s*)*<\/p>/g)];
 if(!dates.length)throw Error('No dated hotfixes');
 return dates.slice(0,5).map((match,i)=>{
  const date=new Date(match[1]+' UTC').toISOString().slice(0,10);
  return extract(date,source,'WoW Forever Hotfixes · '+date,blog.slice(match.index!+match[0].length,dates[i+1]?.index),true);
 });
}
export function parsePost(data:{category_id:number;id:number;title:string;created_at:string;post_stream:{posts:{staff:boolean;post_number:number;cooked:string}[]}}){
 const post=data.post_stream.posts[0];
 if(data.category_id!==347||!post?.staff||post.post_number!==1||!Number.isSafeInteger(data.id))throw Error('Unverified forum post');
 const date=new Date(Date.parse(data.created_at)+8*3600000).toISOString().slice(0,10);
 return extract(date,forum+'/t/'+data.id,data.title,post.cooked,false);
}
