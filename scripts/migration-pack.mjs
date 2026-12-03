import {spawn,spawnSync} from 'node:child_process';
import {createReadStream} from 'node:fs';
import {mkdir,readFile,writeFile,copyFile,chmod,readdir,stat,unlink} from 'node:fs/promises';
import {createConnection} from 'node:net';
import {createHash,randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));process.chdir(root);
const stamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',dateStyle:'short',timeStyle:'medium'}).format(new Date()).replace(/\D/g,'');
const name=`WowAuction-transfer-${stamp.slice(0,8)}-${stamp.slice(8)}`;
const parent=path.join(root,'migration-packages'),dir=path.join(parent,name),archive=path.join(parent,`${name}.zip`);
const owner=randomUUID(),containerDump=`/tmp/wowauction-transfer-${owner}.dump`,verifyDatabase=`wowauction_verify_${stamp}_${owner.slice(0,6)}`;
let verifyCreated=false,dumpCreated=false;
function run(command,args,options={}){return new Promise((resolve,reject)=>{const child=spawn(command,args,{cwd:root,env:process.env,stdio:['pipe','pipe','pipe']});let stdout='',stderr='';child.stdout.on('data',chunk=>{stdout+=chunk.toString();});child.stderr.on('data',chunk=>{stderr+=chunk.toString();});child.on('error',reject);child.on('close',code=>{if(code!==0)reject(Error(`${command} failed (${code}): ${stderr.slice(-2500)}`));else resolve(stdout);});child.stdin.end(options.input??'');});}
const docker=(...args)=>run('docker',['compose',...args]);
const exec=(...args)=>docker('exec','-T','postgres',...args);
async function digest(file){const hash=createHash('sha256');for await(const chunk of createReadStream(file))hash.update(chunk);return hash.digest('hex');}
function alive(pid){try{process.kill(pid,0);return true;}catch(error){return error.code!=='ESRCH';}}
async function main(){
 if(process.env.STORAGE_DRIVER==='file')throw Error('The website uses file storage. Use the manual file-storage migration procedure instead of a PostgreSQL handoff.');
 const url=new URL(process.env.DATABASE_URL??'');
 if(!['postgres:','postgresql:'].includes(url.protocol)||!['127.0.0.1','localhost','::1','[::1]'].includes(url.hostname)||(url.port&&url.port!=='5432'))throw Error('This packaging command requires the local Compose PostgreSQL at port 5432. See docs/MIGRATION.md for native/remote alternatives.');
 const database=decodeURIComponent(url.pathname.slice(1)),username=decodeURIComponent(url.username||'postgres');
 if(!database||database===verifyDatabase)throw Error('Invalid source database');
 if(process.platform==='darwin'){
  const target=`gui/${process.getuid()}/com.wowauction.hourly-sync`,status=spawnSync('/bin/launchctl',['print',target],{encoding:'utf8'});
  if(status.status===0)throw Error('Stop the old-machine schedule first: npm run schedule:stop');
 }
 for(const file of await readdir(path.join(root,'.data'))){if(!file.endsWith('.lock'))continue;let lock;try{lock=JSON.parse(await readFile(path.join(root,'.data',file),'utf8'));}catch{continue;}if(Number.isInteger(lock.pid)&&alive(lock.pid))throw Error(`A sync worker is still active (${file}, PID ${lock.pid}). Wait before backing up.`);}
 const websiteRunning=await new Promise(resolve=>{const socket=createConnection({host:'127.0.0.1',port:Number(process.env.PORT)||3000});socket.once('connect',()=>{socket.destroy();resolve(true);});socket.once('error',()=>resolve(false));socket.setTimeout(700,()=>{socket.destroy();resolve(false);});});
 if(websiteRunning)throw Error('Stop the old-machine website on port 3000 before final handoff. PostgreSQL must remain running.');
 await mkdir(parent,{recursive:true,mode:0o700});await mkdir(dir,{mode:0o700});
 const psql=(db,args=[],input)=>exec('psql','-X','-q','-A','-t','-v','ON_ERROR_STOP=1','-U',username,'-d',db,...args).then(v=>v);
 const sql=await readFile(path.join(root,'docs/migration-check.sql'),'utf8');
 const baseline=async db=>run('docker',['compose','exec','-T','postgres','psql','-X','-q','-A','-t','-v','ON_ERROR_STOP=1','-U',username,'-d',db],{input:sql});
 console.log('1/8 Reading the frozen source database and full content baseline…');
 const version=await psql(database,['-c','SHOW server_version']);
 const actual=(await psql(database,['-c','SELECT current_database()'])).trim();if(actual!==database)throw Error('Unexpected source database');
 await writeFile(path.join(dir,'postgres-version.txt'),version);await writeFile(path.join(dir,'node-version.txt'),`${process.version}\n`);
 const before=await baseline(database);await writeFile(path.join(dir,'db-baseline.txt'),before);
 console.log('2/8 Creating the complete custom-format PostgreSQL dump…');
 await exec('pg_dump','-U',username,'-d',database,'-Fc','--no-owner','--no-privileges','-f',containerDump);dumpCreated=true;
 await docker('cp',`postgres:${containerDump}`,path.join(dir,'wowauction.dump'));
 await writeFile(path.join(dir,'db-archive-list.txt'),await exec('pg_restore','--list',containerDump));
 console.log('3/8 Confirming no database data changed during backup…');
 const after=await baseline(database);await writeFile(path.join(dir,'db-after-backup.txt'),after);if(before!==after)throw Error('Source changed during backup. Stop all writers and generate a new package.');
 console.log(`4/8 Restoring to an independent temporary database (${verifyDatabase})…`);
 await exec('createdb','-U',username,verifyDatabase);verifyCreated=true;
 await exec('pg_restore','-U',username,'-d',verifyDatabase,'--no-owner','--no-privileges','--exit-on-error','--single-transaction',containerDump);
 console.log('5/8 Comparing restored row counts, full-row fingerprints and sequence values…');
 const restored=await baseline(verifyDatabase);await writeFile(path.join(dir,'db-restored-check.txt'),restored);if(restored!==before)throw Error('Restored database differs from the source baseline. Package is not approved for handoff.');
 await exec('dropdb','-U',username,verifyDatabase);verifyCreated=false;
 console.log('6/8 Archiving source code, caches and private environment configuration…');
 const excludes=['./node_modules','./.next','./.git','./.data','./migration-packages','*.tsbuildinfo','.DS_Store'];
 for(const file of await readdir(root))if(file.startsWith('.env')&&file!=='.env.example')excludes.push(`./${file}`);
 await run('tar',[...excludes.map(value=>`--exclude=${value}`),'-czf',path.join(dir,'project.tar.gz'),'-C',root,'.']);
 await run('tar',['--exclude=*.lock','--exclude=*.tmp','--exclude=./.data/logs','--exclude=./.data/scheduler-status.json','-czf',path.join(dir,'local-data.tar.gz'),'-C',root,'.data']);
 await copyFile(path.join(root,'.env.local'),path.join(dir,'.env.local'));await chmod(path.join(dir,'.env.local'),0o600);
 await copyFile(path.join(root,'docs/MIGRATION.md'),path.join(dir,'MIGRATION.md'));
 const verification={createdAt:new Date().toISOString(),timezone:'Asia/Taipei',sourceDatabase:database,postgresVersion:version.trim(),sourceWritersStopped:true,sourceStableDuringDump:true,independentRestoreVerified:true,baselineSHA256:await digest(path.join(dir,'db-baseline.txt')),dumpBytes:(await stat(path.join(dir,'wowauction.dump'))).size};
 await writeFile(path.join(dir,'verification.json'),JSON.stringify(verification,null,2)+'\n');
 const start=`# 新電腦 Codex：請從這裡接手\n\n這份是完整且已驗證的搬遷包，不只是原始碼與快取。\n\n- PostgreSQL：${version.trim()}，來源資料庫：${database}。\n- 完成時間：${verification.createdAt}（UTC；使用者時區 Asia/Taipei）。\n- 舊機排程與網站寫入已停止；原資料庫未刪除。\n- wowauction.dump 已在舊機獨立測試 DB 實際還原，完整資料表內容摘要、筆數與 sequences 均與 db-baseline.txt 相同。\n\n## 接手順序\n\n1. 在本資料夾核對 SHA256SUMS（macOS: shasum -a 256 -c SHA256SUMS）。\n2. 讀本資料夾 MIGRATION.md；解開 project.tar.gz 到新專案路徑，再讀 docs/MIGRATION.md。\n3. 使用獨立、空白的 PostgreSQL 17 資料庫；若新機已有 DB，建立另一個名稱或另一組 Compose project/port，絕對不要覆蓋。\n4. 解開 local-data.tar.gz 到專案根目錄，私下複製 .env.local 並修改 DATABASE_URL 為新機實際連線。\n5. 用 pg_restore --no-owner --no-privileges --exit-on-error --single-transaction 還原 wowauction.dump；不要先抓資料、不要用 db:import 代替。\n6. 用 docs/migration-check.sql 產生還原基準，必須與 db-baseline.txt 完全一致，再跑 db:setup、npm ci、測試與建置。\n7. 核對各地區快照及歷史資料後，才執行 npm run schedule:run；成功後在新機執行 schedule:start，啟用每 20 分鐘排程。舊機維持停止。\n\n請勿把新機空 DB 的新資料當作舊機歷史；兩份獨立累積的歷史不會自動合併。\n\n## 瀏覽器中的追蹤／提醒\n\n它們不在 PostgreSQL，也不在這份包裡。原始碼已附 public/migration-browser-settings.html：舊網站已停止，可在舊專案目錄執行 python3 -m http.server 3000 --bind 127.0.0.1 --directory public，再以舊機原本網址開啟 /migration-browser-settings.html 匯出 JSON，在新機相同工具頁匯入。必須使用舊機原本瀏覽器／設定檔；localhost 與 127.0.0.1 的儲存不同。新機匯入前工具會先下載目前設定備份，需使用者確認才取代。\n\n## 私密內容\n\n.env.local 包含 API 憑證及資料庫連線資訊。整包僅供私人搬移，不公開上傳或提交 Git。新機的 host、port、DB 與密碼可能不同，不能假設舊 DATABASE_URL 可直接使用。\n`;
 await writeFile(path.join(dir,'START-HERE.md'),start);
 const files=(await readdir(dir)).sort();for(const file of files)await chmod(path.join(dir,file),0o600);let checksums='';for(const file of files)checksums+=`${await digest(path.join(dir,file))}  ${file}\n`;await writeFile(path.join(dir,'SHA256SUMS'),checksums,{mode:0o600});
 console.log('7/8 Building a single ZIP64 transfer archive…');
 await run('python3',['-c',`import zipfile,pathlib,sys,os,stat\nsource=pathlib.Path(sys.argv[1]); dest=pathlib.Path(sys.argv[2])\nwith zipfile.ZipFile(dest,'w',compression=zipfile.ZIP_STORED,allowZip64=True) as z:\n entry=zipfile.ZipInfo(source.name+'/'); entry.create_system=3; entry.external_attr=(stat.S_IFDIR | 0o700)<<16; z.writestr(entry,b'')\n for file in sorted(source.iterdir()): z.write(file,arcname=source.name+'/'+file.name)\nos.chmod(dest,0o600)\nwith zipfile.ZipFile(dest) as z:\n bad=z.testzip()\n if bad: raise RuntimeError('ZIP verification failed: '+bad)`,dir,archive]);
 console.log('8/8 Writing the final archive checksum…');
 const checksum=await digest(archive);await writeFile(`${archive}.sha256`,`${checksum}  ${path.basename(archive)}\n`,{mode:0o600});
 console.log(JSON.stringify({archive,folder:dir,bytes:(await stat(archive)).size,sha256:checksum,restoreVerified:true},null,2));
}
try{await main();}catch(error){console.error(error instanceof Error?error.message:'Migration packaging failed');process.exitCode=1;}finally{
 if(verifyCreated){try{const username=decodeURIComponent(new URL(process.env.DATABASE_URL).username||'postgres');await exec('dropdb','-U',username,verifyDatabase);}catch{console.error(`Temporary verification database remains: ${verifyDatabase}`);}}
 if(dumpCreated)try{await exec('rm','-f',containerDump);}catch{}
}
