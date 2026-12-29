import test from 'node:test';
import assert from 'node:assert/strict';
import {articles} from '../src/data/official-news';
import {latest,parseHotfixes,parsePost} from '../src/lib/news-feed';
import {classify,planIssues} from '../src/lib/news-layout';

test('five distinct dates in descending order, editorial copy wins ties',()=>{
 const result=latest([...articles].reverse(),[articles[0]]);
 assert.deepEqual(result.map(i=>i.date),articles.slice(0,5).map(i=>i.date));
});
test('topic follows content, not page position',()=>{
 const plan=planIssues(articles,'zh-TW');
 assert.deepEqual(plan.map(p=>p.layout),['folio','dispatch','ledger','column','feature','folio']);
 assert.equal(planIssues([articles[4]],'en')[0].image,plan[4].image);
 const repeat=planIssues([articles[4],articles[4],articles[4]],'en');
 assert.deepEqual(repeat.map(p=>p.layout),['feature','column','feature']);
 assert.equal(classify({type:'',title:'',lead:'',sections:[['採集','草藥']],note:''}),'market');
});
test('separate hotfix dates and reject broken pages',()=>{
 const fixes=parseHotfixes('<section class="blog"><p><strong>December 24, 2026</strong></p><ul><li>Fixed one.</li></ul><p>December 23, 2026</p><p>Fixed two.</p></section>','url');
 assert.deepEqual(fixes.map(i=>i.date),['2026-12-24','2026-12-23']);
 assert.throws(()=>parseHotfixes('<html></html>','url'));
});
test('forum requires staff first post in Forever and uses Taipei date',()=>{
 const data={id:123,title:'Raid adjustments',category_id:347,created_at:'2026-12-21T18:00:00Z',post_stream:{posts:[{post_number:1,staff:true,cooked:'<p>Raid changes.</p>'}]}};
 assert.equal(parsePost(data).date,'2026-12-22');
 data.post_stream.posts[0].staff=false;
 assert.throws(()=>parsePost(data));
});
test('keep all hotfix lines and same-day blue posts alongside the curated issue across refreshes',()=>{
 const entries=Array.from({length:19},(_,i)=>'<li>Update '+i+'</li>').join('');
 const [fix]=parseHotfixes('<section class="blog"><p>December 18, 2026</p><p><strong>Raid</strong></p><ul>'+entries+'</ul></section>','https://news.blizzard.com/en-us/article/1/test');
 const post=parsePost({id:42,title:'Changes',created_at:'2026-12-18T01:00:00Z',category_id:347,post_stream:{posts:[{post_number:1,staff:true,cooked:'<p>Short note</p>'}]}});
 const saved=latest([fix],[post],articles);
 const issue=latest(saved,[fix],[post],articles).find(x=>x.date===fix.date)!;
 assert.equal(issue.details?.length,2);
 assert.equal(issue.details[0].blocks[0].lines.length,19);
 assert.equal(issue.details[0].blocks[0].lines.at(-1),'Update 18');
 assert.equal(issue.details[1].blocks[0].lines[0],'Short note');
 assert.equal(issue.copy['zh-TW'].title,'12/18 永恆熱修');
});
