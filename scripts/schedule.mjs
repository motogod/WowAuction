import {spawnSync} from 'node:child_process';
import {readFile,mkdir,writeFile,rename,unlink} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const label='com.wowauction.hourly-sync';
const intervalSeconds=20*60;
const domain=`gui/${process.getuid()}`;
const target=`${domain}/${label}`;
const plist=path.join(homedir(),'Library/LaunchAgents',`${label}.plist`);
const runner=path.join(root,'jobs/hourly-sync.ts');
const logDir=path.join(root,'.data/logs');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const launch=(args)=>spawnSync('/bin/launchctl',args,{encoding:'utf8'});
const loaded=()=>launch(['print',target]).status===0;
async function ownPlist(){try{const content=await readFile(plist,'utf8');if(!content.includes(escape(runner)))throw Error('A scheduler with this label belongs to another checkout; refusing to replace it.');return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}
async function status(){
 const info=launch(['print',target]);
 let seconds;try{seconds=Number((await readFile(plist,'utf8')).match(/<key>StartInterval<\/key>\s*<integer>(\d+)<\/integer>/)?.[1]);}catch(e){if(e.code!=='ENOENT')throw e;}
 console.log(info.status===0?`排程已啟用：每 ${seconds?seconds/60:'未知'} 分鐘檢查新快照。`:'排程未啟用。');
 if(info.status===0){const state=info.stdout.match(/^\s*state = (.+)$/m)?.[1];console.log(state==='running'||state==='xpcproxy'?'目前正在啟動或同步。':'目前待命，等待下一次排程。');const exit=info.stdout.match(/^\s*last exit code = (.+)$/m)?.[1];if(exit)console.log(`上次程序結束碼：${exit}`);}
 try{const last=JSON.parse(await readFile(path.join(root,'.data/scheduler-status.json'),'utf8'));const fmt=value=>new Date(value).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false});console.log(`最近開始：${fmt(last.startedAt)}`);console.log(last.finishedAt?`最近結果：${last.success?'成功':last.cancelled?'已取消':'失敗'}，${fmt(last.finishedAt)}`:`執行中：${last.stage}`);console.log(`日誌：${last.logPath}`);}catch(e){if(e.code!=='ENOENT')throw e;console.log('尚無同步紀錄。');}
}
async function main(){
 if(process.platform!=='darwin')throw Error('These scheduler commands require macOS launchd.');
 const action=process.argv[2]??'status';
 if(action==='start'){
 await ownPlist();if(loaded()){
 const existing=await readFile(plist,'utf8');
 if(existing.match(/<key>StartInterval<\/key>\s*<integer>(\d+)<\/integer>/)?.[1]===String(intervalSeconds)){console.log('排程已啟用，未重複建立。');await status();return;}
 const result=launch(['bootout',target]);if(result.status!==0)throw Error(`Unable to update scheduler: ${result.stderr.trim()}`);
 }
 await mkdir(path.dirname(plist),{recursive:true});await mkdir(logDir,{recursive:true,mode:0o700});
 const args=[process.execPath,'--import',path.join(root,'node_modules/tsx/dist/loader.mjs'),runner];
 const content=`<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict>
<key>Label</key><string>${label}</string>
<key>ProgramArguments</key><array>${args.map(a=>`<string>${escape(a)}</string>`).join('')}</array>
<key>WorkingDirectory</key><string>${escape(root)}</string>
<key>StartInterval</key><integer>${intervalSeconds}</integer>
<key>RunAtLoad</key><true/>
<key>ProcessType</key><string>Background</string>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>${escape(`${path.dirname(process.execPath)}:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin`)}</string></dict>
<key>StandardOutPath</key><string>${escape(path.join(logDir,'scheduler.log'))}</string>
<key>StandardErrorPath</key><string>${escape(path.join(logDir,'scheduler.log'))}</string>
</dict></plist>\n`;
 const temp=`${plist}.tmp`;await writeFile(temp,content,{mode:0o600});await rename(temp,plist);
 const result=launch(['bootstrap',domain,plist]);if(result.status!==0)throw Error(`launchctl bootstrap failed: ${result.stderr.trim()}`);
 console.log('已啟用每 20 分鐘檢查新快照，立即執行第一輪；登入後也會自動載入。');await status();return;
 }
 if(action==='stop'){
 const exists=await ownPlist();
 if(loaded()){const result=launch(['bootout',target]);if(result.status!==0)throw Error(`launchctl bootout failed: ${result.stderr.trim()}`);}
 if(exists)await unlink(plist);console.log('已取消自動同步及登入自動載入，資料庫與歷史資料保留。');return;
 }
 if(action==='status'){await status();return;}
 if(action==='logs'){
 try{const last=JSON.parse(await readFile(path.join(root,'.data/scheduler-status.json'),'utf8'));console.log((await readFile(last.logPath,'utf8')).split('\n').slice(-60).join('\n'));}catch(e){if(e.code==='ENOENT')console.log('尚無日誌。');else throw e;}return;
 }
 throw Error('Usage: node scripts/schedule.mjs start|stop|status|logs');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
