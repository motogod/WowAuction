#!/usr/bin/env python3
"""Package today's source and assets without copying environment settings or runtime data."""
import argparse,datetime,hashlib,json,re,shutil,subprocess,tempfile,zipfile
from pathlib import Path
from zoneinfo import ZoneInfo
ROOT=Path(__file__).resolve().parents[1]
FOLDERS=('src','public','jobs','scripts','tests','docs')
SKIP={'__pycache__','.DS_Store','.next','node_modules','.git','.data','.migration-runtime'}
def digest(data):return hashlib.sha256(data).hexdigest()
def source_files():
    return {p.relative_to(ROOT).as_posix():p for folder in FOLDERS for p in (ROOT/folder).rglob('*') if p.is_file() and not p.is_symlink() and not any(part in SKIP or part.startswith('.env') for part in p.parts) and p.suffix!='.pyc'}
def resolve_import(current,spec):
    if spec.startswith('@/'):base=ROOT/'src'/spec[2:]
    elif spec.startswith('.'):base=current.parent/spec
    else:return None
    for path in [base,*[Path(str(base)+suffix) for suffix in ('.ts','.tsx','.json','.css')],base/'index.ts',base/'index.tsx']:
        if path.is_file():return path.resolve()
    return None

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--date',default=datetime.datetime.now(ZoneInfo('Asia/Taipei')).date().isoformat());args=parser.parse_args();day=datetime.date.fromisoformat(args.date);name='WowAuction-update-'+day.strftime('%Y%m%d');out_root=ROOT/'migration-packages';out_root.mkdir(exist_ok=True)
    source=source_files();today={name for name,path in source.items() if datetime.datetime.fromtimestamp(path.stat().st_mtime,ZoneInfo('Asia/Taipei')).date()==day}
    # Include small equipment dependencies; existing race atlases are checked, not redundantly shipped.
    support={name for name in source if name.startswith(('src/lib/equipment','src/components/equipment','src/data/equipment','src/app/equipment/','tests/equipment','public/equipment/icons/'))}
    support|={name for name in source if name.startswith('public/equipment/') and name.count('/')==2}
    payload=sorted(today|support);requirements={'package.json','src/app/equipment/page.tsx','.data/growth/catalog.json','.data/growth/reputation-reference.json'}
    visited=set();queue=[source[name] for name in payload if name.startswith('src/') and source[name].suffix in ('.ts','.tsx','.css')]
    while queue:
        current=queue.pop()
        if current in visited:continue
        visited.add(current)
        for spec in re.findall(r"(?:\bfrom\s+|\bimport\s*(?:\(\s*)?)[\"']([^\"']+)[\"']",current.read_text()):
            dependency=resolve_import(current,spec)
            if not dependency:continue
            relative=dependency.relative_to(ROOT).as_posix()
            if relative not in payload:requirements.add(relative)
            if dependency.suffix in ('.ts','.tsx','.css'):queue.append(dependency)
    atlases=json.loads((ROOT/'src/data/equipment-character-assets.json').read_text());required_assets=[]
    for path in sorted(set(atlases.values())):
        relative='public'+path
        if relative not in payload:requirements.add(relative);required_assets.append({'path':relative,'sha256':digest((ROOT/relative).read_bytes())})
    validations={}
    for filename in ['verification.json','installer-tests.json']:
        path=ROOT/'.migration-runtime/update-20261218'/filename
        if path.is_file():validations[filename]=path.read_text()
    with tempfile.TemporaryDirectory(prefix='wowauction-daily-package-') as temp:
        staging=Path(temp)/name;staging.mkdir();entries=[]
        for relative in payload:
            data=source[relative].read_bytes();dest=staging/'code'/relative;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
            entries.append({'path':relative,'size':len(data),'sha256':digest(data),'scope':'today' if relative in today else 'equipment-compatibility'})
        manifest={'format':1,'name':name,'date':args.date,'timezone':'Asia/Taipei','createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'kind':'source-snapshot-update','baseline':'Intended for the project with the 2026-12-17 equipment simulator already present. No verified end-of-yesterday Git baseline is available; this is not a three-way patch.','sourceCommit':None,'files':entries,'requiredFiles':sorted(requirements),'requiredExistingAtlases':required_assets,'deleteFiles':[],'dataFiles':[],'databaseChanges':False,'dependenciesChanged':False,'runtimeDataIncluded':False}
        (staging/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
        shutil.copyfile(ROOT/'scripts/apply-source-update.py',staging/'apply-update.py')
        (staging/'CODE_FILES.txt').write_text('\n'.join(payload)+'\n')
        (staging/'TODAY_FILES.txt').write_text('\n'.join(sorted(today))+'\n')
        (staging/'REQUIRED_FILES.txt').write_text('\n'.join(sorted(requirements))+'\n')
        (staging/'START-HERE.md').write_text('''# 12/18 更新包：先讀這份

適用：已經具有 12/17 裝備模擬器、既有種族角色圖集與聲望資料的 WowAuction 專案。這不是從零安裝包，也不是任意早期版本的完整升級包。缺前置檔案時，套用工具會停止並列出缺少的路徑。

## 套用方式

先把 ZIP 解壓在目標專案外（例如兩者都放在 Project 下），在更新包資料夾執行：

```sh
python3 apply-update.py --verify-only
python3 apply-update.py /完整路徑/WowAuction --report /tmp/wowauction-20261218-preview.json
```

上面只校驗／預覽，完全不寫入專案。要看每個程式的實際差異：

```sh
python3 apply-update.py /完整路徑/WowAuction --diff
```

確認這是要更新的專案後，先正常停止目標的開發／正式服務，再執行：

```sh
python3 apply-update.py /完整路徑/WowAuction --apply
```

工具先備份並校驗所有要覆寫的既有檔案，再逐檔原子寫入；備份及 applied.json 位於目標 `.migration-runtime/update-backups/20261218-時間戳/`。套用失敗會回復本次已寫入的檔案。重複套用相同更新不會再覆寫。

## 這是檔案快照更新，並非三方合併

此專案沒有可驗證的昨日 Git 基準。本包提供今天檔案的最終版本，以及所需的小型裝備模組與圖示相依檔；`TODAY_FILES.txt` 區分今天異動，`CODE_FILES.txt` 是完整套用清單。預覽中的 REPLACE 會取代清單內同路徑原始碼，並不自動保留該檔案裡的自訂修改。若接收端同時有其他開發，先用 `--diff` 比對並人工合併，不要直接套用。清單外的檔案不動。

不包含／不覆寫 `.env*`、資料庫、`.data`、node_modules、.next、套件鎖檔、Git、排程設定或拍賣歷史；不會連 Vultr、不會部署或發送訊息。不需要新增 npm 相依套件。既有聲望與裝備目錄仍使用接收端原資料；這些檔案若缺少請先補前置更新，不要用其他電腦的行情快照覆蓋。

## 檢查與啟動

在目標專案依序執行：

```sh
npm run build
npm run typecheck
npm test
npm run test:sources
```

沒有 node_modules 時才按原本 package-lock.json 執行 npm ci；不要改用別的鎖檔。現有裝備素材檢查可另執行 `node scripts/check-equipment-characters.mjs --warrior-actions`。完成後依目標原本的方式啟動服務；遠端 API 或 Vultr 環境設定不由更新包修改。

## 回復本次更新

使用套用完成時印出的備份目錄，先預覽，再回復：

```sh
python3 apply-update.py /完整路徑/WowAuction --restore /完整路徑/WowAuction/.migration-runtime/update-backups/20261218-時間戳
python3 apply-update.py /完整路徑/WowAuction --restore /完整路徑/WowAuction/.migration-runtime/update-backups/20261218-時間戳 --apply
```

回復只處理本包修改／新增的檔案，不碰資料與環境設定；若某檔在更新後又被編輯，會停止並保留它，請依備份人工合併。
''')
        (staging/'CHANGELOG.md').write_text('''# 2026-12-18 更新摘要

- 裝備模擬器條件流程：職業／天賦／冒險介紹卡與過場、副本目標（團本／一般）步驟、可修改條件標籤與 45 度斜切外觀；移除中立及進階命中輸入。
- 結果保留：修改條件保留完成配裝，重新分析成功後才替換；跨頁／同分頁恢復條件與完成結果，資料市場與待分析市場分開，避免價格與連結混用。
- 推薦邏輯：接入有證據的聲望獎勵來源，保留參考標示與陣營限制；唯一裝備限制；補足薩滿／聖騎士／德魯伊聖物技能適配與職業法術系別傷害評分。
- 手動換裝改為本地即時重算，保留其他部位，不重新查詢整套；武器備選、雙手／副手／唯一檢核、圖示飛行及手機捲動。只有整套分析顯示 Skeleton 與黑白角色。
- 載入效能：裝備目錄、名稱與行情快取、重複請求合併、短期背景更新與平行載入；保留原始資料時間。
- 介面：裝備／候選兩欄與全寬分析區對齊；手機主頁捲動與浮動條件列；命中資訊簡化；數值明細跨排展開及過場、品質色與部位標示。
- 樣式：日夜模式品質色、透明裝備格 hover、雙層邊框分析提醒、圓角接合、總分與文案精簡、角色 AI 製作標示、移除動畫控制。
- 物品資訊浮窗套用拍賣場與聲望獎勵；配方維持原快速展開，不加浮窗；修正黑暗配方 hover／展開底色。
- 拍賣場資料超過兩小時時，搜尋／分類／主題／品質／排序／分頁觸發同手動更新的重讀流程，合併與節流，不在搜尋時強制啟動上游整批匯入。
- 首頁文案與示範互動的今日調整，以及既有角色圖集、戰士圖集與取景修正；這些均為現有檔案，不另外生成素材。

完整技術說明在 code/docs/。本包保留今天結束時的程式版本；較早的技術文件可能記載已被後續調整取代的中間設計，應以後段與目前程式為準。
''')
        (staging/'DATABASE-AND-ENV.md').write_text('''# 資料與環境

沒有資料庫 schema migration，也不包含資料庫 dump。沒有 .env 或任何帳密。只更新清單內原始碼、測試、說明與角色素材。`reputation-reference.json` 與 `catalog.json` 必須沿用接收端既有資料，不從開發機複製；更新工具只檢查它們存在，不解析或寫入內容。

public/equipment/characters 的 57 張既有圖集不重複打包，避免額外增加約 161MB；manifest 記錄前置路徑。30 張今日戰士圖集約 79MB 已含在本包。若前置素材不完整，先補上先前的裝備模擬器更新，再套本包。
''')
        for filename,text in validations.items():
            path=staging/'validation'/filename;path.parent.mkdir(exist_ok=True);path.write_text(text)
        checks=[]
        for path in sorted(staging.rglob('*')):
            if path.is_file():checks.append(f'{digest(path.read_bytes())}  {path.relative_to(staging).as_posix()}\n')
        (staging/'SHA256SUMS').write_text(''.join(checks))
        subprocess.run(['python3',str(staging/'apply-update.py'),'--verify-only'],check=True)
        archive=out_root/(name+'.zip');temp_zip=out_root/(name+'.building.zip')
        with zipfile.ZipFile(temp_zip,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as target:
            for path in sorted(staging.rglob('*')):
                if path.is_file():target.write(path,name+'/'+path.relative_to(staging).as_posix())
        temp_zip.replace(archive)
        shutil.copyfile(staging/'START-HERE.md',out_root/(name+'-README.md'))
        checksum=digest(archive.read_bytes());(out_root/(name+'.zip.sha256')).write_text(checksum+'  '+archive.name+'\n')
        print(json.dumps({'archive':str(archive),'bytes':archive.stat().st_size,'files':len(entries),'todayFiles':len(today),'requiredExistingFiles':len(requirements),'sha256':checksum},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
