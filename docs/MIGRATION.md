# 搬移到另一台電腦：本機開發、資料庫與排程

本文件用於把目前專案及已累積的資料搬到另一台電腦，繼續本機開發與抓資料。**不涉及網站上線、雲端部署或公開資料庫。**

依目前程式核對：Node.js 已在 24.14.0 執行；PostgreSQL 來源為 17.12；Compose 使用 `postgres:17-alpine`。拍賣排程實際為 **每 20 分鐘**，不是每小時；`hourly` 僅是沿用的檔案／排程名稱。

## 1. 要搬哪些內容

| 內容 | 用途 | 搬移方式 |
| --- | --- | --- |
| 專案原始碼、`package-lock.json`、`public`、`db`、`jobs`、`scripts` | 網頁、API、圖樣、同步工作 | 專案壓縮檔 |
| PostgreSQL 整個專案資料庫 | 快照、物品資料、成交估算歷史、示範曲線、掉落來源、熱門搜尋 | `pg_dump` 邏輯備份與 `pg_restore` |
| `.data` | 配方索引、物品介紹、官方 API 與來源資料快取 | 另外壓縮，排除鎖、舊排程狀態及日誌 |
| `.env.local` | Blizzard 憑證、資料庫連線、同步市場設定 | 私下複製，在新機調整連線 |

**只有資料庫備份不夠**：目前配方在 `.data/crafting-tw.json`，不在 PostgreSQL。漏掉它會讓製作／材料用途不完整；其他快取也能減少新機初次呼叫 API 的等待。

2026-12-07 更新另依賴 `.data/growth/catalog.json` 與 `.data/growth/reputation-reference.json` 提供配方、聲望與來源關聯；`.data/quest-details/` 是新增的官方任務詳情快取。請一併帶走 `.data`。任務快取可透過既有 Blizzard 憑證重新取得；聲望／製作目錄若缺少則須還原或執行原本同步工作。功能與檔案交接範圍見 [當日更新日誌](../CHANGELOG.md)。

不必搬 `node_modules`、`.next`、`*.tsbuildinfo`，在新機重新安裝、建置。**不要直接搬 Docker volume／PostgreSQL data 目錄**，也不要把舊機 LaunchAgent plist 直接裝到新機；其 Node 與專案路徑都是舊機路徑。

## 2. 先決定切換時間

建議先在新機裝好 Node.js、Docker Desktop（或 PostgreSQL），再在舊機暫停寫入並做最後備份，縮短收集空窗。

- 最終交接：舊機停排程 → 等工作結束 → 停其他手動同步及網站寫入 → 備份 → 新機還原與比對 → 新機開始同步／排程。
- 備份、還原失敗時，保留舊機原資料庫，可在舊機恢復排程。
- 交接後舊機排程維持停止，避免兩台各自累積不同版本的歷史。鎖檔只在單機生效，不能跨機防重複執行。
- 若最後兩份快照相隔超過 3 小時，現有推估規則會略過這段成交估算；舊紀錄仍完整保留，之後正常累積。無法補回關機期間的真實快照。

以下主流程的終端機指令適用 **macOS／Linux shell**，來源與目標都使用專案 Compose 的 PostgreSQL。Windows 補充見第 9 節；使用原生 PostgreSQL 見第 8 節。

## 3. 舊機：暫停並建立搬移包

### 建議：使用已驗證的一鍵搬移包

完成下方 3.1 停止舊機排程與網站後，執行：

```sh
npm run migration:pack
```

此工具限於本專案 Compose 的本機 PostgreSQL（5432）；會讀取 `.env.local` 的 DB 名稱與使用者，但不輸出密碼。它產生完整 dump，確認備份前後資料一致，建立獨立臨時資料庫實際還原，核對所有資料表內容摘要／筆數及 sequences，再打包程式、`.data` 與 `.env.local`。只有通過比對才產生最終 ZIP；原資料庫不會被刪除。獨立驗證資料庫在完成後清理。

輸出在 `migration-packages/WowAuction-transfer-日期時間.zip`，另附 `.zip.sha256` 與展開版資料夾。**整個 ZIP 搬到新機即可**，解壓後請新機 Codex 先讀 `START-HERE.md`，再依本文件還原。`db-baseline.txt`、`db-restored-check.txt`、`verification.json` 及 `SHA256SUMS` 都在裡面。`migration-packages` 不會被打包進原始碼，也已排除 Git。

若使用這個工具，可跳過 3.2／3.3 的手動打包指令。若使用原生／遠端 PostgreSQL，則依原本手動步驟備份，仍需在新機核對完整基準。

### 3.1 暫停寫入

在舊機專案目錄執行（目前位置為 `/Users/morton19/Project/WowAuction`）：

```sh
cd /Users/morton19/Project/WowAuction
npm run schedule:stop
npm run schedule:status
```

若原本有同步正在執行，停止排程可能會取消該輪工作；確認沒有其他終端機在跑 `sync`、`sync:items`、`sync:recipes`、`sync:sources` 等工作。停止網站開發／啟動程序（其終端機按 Ctrl+C），避免新的熱門搜尋或示範圖表寫入。**PostgreSQL 容器要保持運作，備份需要它。**

`status` 可能仍顯示先前執行紀錄，並不表示排程還啟用；以「排程未啟用」及實際程序狀況確認。若不確定工作是否退出，可檢視：

```sh
ps -axo pid,etime,command | rg 'jobs/(hourly-sync|sync-)'
```

### 3.2 建立搬移目錄、資料基準與 DB 備份

搬移目錄放在專案外，避免壓縮包把自己包進去。下列變數只在目前終端機使用，後續保持同一個終端機。

```sh
MIGRATION_DIR="$HOME/WowAuction-transfer-$(date +%Y%m%d-%H%M)"
mkdir -p "$MIGRATION_DIR"
chmod 700 "$MIGRATION_DIR"
docker compose ps
docker compose exec -T postgres psql -X -q -v ON_ERROR_STOP=1 -U postgres -d wowauction -At < docs/migration-check.sql > "$MIGRATION_DIR/db-baseline.txt"
docker compose exec -T postgres pg_dump -U postgres -d wowauction -Fc --no-owner --no-privileges -f /tmp/wowauction-migration.dump
docker compose cp postgres:/tmp/wowauction-migration.dump "$MIGRATION_DIR/wowauction.dump"
docker compose exec -T postgres pg_restore --list /tmp/wowauction-migration.dump > "$MIGRATION_DIR/db-archive-list.txt"
```

上面每一步必須成功才繼續；`pg_restore --list` 用來確認封存可讀，但不能取代實際還原驗證。`psql`／`pg_dump` 的資料庫名稱、使用者如有修改，請換成實際值。**`DATABASE_URL` 不會自動改變這些 Docker 指令的目標**，務必確認備份的是網站目前使用的同一個資料庫。

`pg_dump -Fc` 會備份結構、資料及 identity／sequence 狀態，包含成交估算原始事件與歷史，不只是最新行情。它不備份 PostgreSQL 角色與登入密碼；目標使用者在新機另外建立，還原時忽略舊 owner／ACL。

### 3.3 打包原始碼、快取與環境設定

仍在舊機專案目錄：

```sh
tar --exclude='./node_modules' --exclude='./.next' --exclude='./.git' --exclude='./.data' --exclude='./.env.local' --exclude='*.tsbuildinfo' -czf "$MIGRATION_DIR/project.tar.gz" .
tar --exclude='*.lock' --exclude='*.tmp' --exclude='./.data/logs' --exclude='./.data/scheduler-status.json' -czf "$MIGRATION_DIR/local-data.tar.gz" .data
cp .env.local "$MIGRATION_DIR/.env.local"
chmod 600 "$MIGRATION_DIR/.env.local"
node --version > "$MIGRATION_DIR/node-version.txt"
docker compose exec -T postgres psql -X -q -v ON_ERROR_STOP=1 -U postgres -d wowauction -Atc 'SHOW server_version' > "$MIGRATION_DIR/postgres-version.txt"
```

`.env.local` 是隱藏檔，搬資料夾時也要帶到。**搬移包含 API secret、DB 密碼及專案資料，不要公開上傳或提交 Git**；可用私人加密磁碟、加密壓縮或私人檔案傳輸。文件不需要也不應貼出真實憑證。

macOS 可產生完整性檢查：

```sh
(cd "$MIGRATION_DIR" && shasum -a 256 project.tar.gz local-data.tar.gz wowauction.dump .env.local > SHA256SUMS)
```

Linux 可用 `sha256sum` 取代 `shasum -a 256`。搬移包至少包含：

```text
project.tar.gz
local-data.tar.gz
wowauction.dump
.env.local
db-baseline.txt
db-archive-list.txt
node-version.txt
postgres-version.txt
SHA256SUMS
```

## 4. 新機：安裝並解壓縮

安裝 Node.js 24（建議先與舊機同版本）及 Docker Desktop／Docker Engine，啟動 Docker。npm 隨 Node.js 提供；Python 3 只在重建掉落資料或執行 `test:sources` 時需要，平常網站與拍賣排程不需要。

先核對搬移包校驗碼，再選一個新專案路徑。**路徑可以和舊機不同。** 下面兩個變數請換成新機實際路徑：

```sh
MIGRATION_DIR="$HOME/WowAuction-transfer-請改成實際資料夾"
PROJECT_DIR="$HOME/Projects/WowAuction"
(cd "$MIGRATION_DIR" && shasum -a 256 -c SHA256SUMS)
mkdir -p "$PROJECT_DIR"
cd "$PROJECT_DIR"
tar -xzf "$MIGRATION_DIR/project.tar.gz"
tar -xzf "$MIGRATION_DIR/local-data.tar.gz"
cp "$MIGRATION_DIR/.env.local" .env.local
chmod 600 .env.local
node --version
npm ci
```

Linux 校驗用 `sha256sum -c SHA256SUMS`。新機先不要啟用同步排程，也不要執行 `db:import`、`demo:seed` 或重跑整批同步。

## 5. 新機：啟動空資料庫並還原

### 5.1 確認目標是新的空資料庫

```sh
docker compose up -d
docker compose ps
docker compose exec -T postgres pg_isready -U postgres -d wowauction
docker compose exec -T postgres psql -X -q -v ON_ERROR_STOP=1 -U postgres -d wowauction -Atc "SELECT count(*) FROM pg_tables WHERE schemaname='public'"
```

等待資料庫 healthy／接受連線，最後的表數應為 **0**。如果已有資料表，**不要直接覆蓋或執行 `docker compose down -v`**；先辨識原有資料，改用獨立資料庫還原，例如：

```sh
docker compose exec -T postgres createdb -U postgres wowauction_migration
```

之後還原／比對指令的 `-d wowauction` 都改為 `-d wowauction_migration`，`.env.local` 也改用新 DB 名稱。

若 5432 埠已有本機 PostgreSQL，請選第 8 節使用現有服務，或為 Docker 規劃不同的 host 埠並同步修改連線設定；不要讓兩套服務搶同一個埠。

### 5.2 還原完整資料庫

只對已確認為空的目標資料庫執行：

```sh
docker compose cp "$MIGRATION_DIR/wowauction.dump" postgres:/tmp/wowauction-migration.dump
docker compose exec -T postgres pg_restore -U postgres -d wowauction --no-owner --no-privileges --exit-on-error --single-transaction /tmp/wowauction-migration.dump
```

不使用 `--clean`，避免刪除既有資料；還原出錯就停下來檢查。`--single-transaction` 讓本次還原失敗時回滾，不留下半套資料。

### 5.3 在任何同步前比對資料

```sh
docker compose exec -T postgres psql -X -q -v ON_ERROR_STOP=1 -U postgres -d wowauction -At < docs/migration-check.sql > "$MIGRATION_DIR/db-restored.txt"
diff -u "$MIGRATION_DIR/db-baseline.txt" "$MIGRATION_DIR/db-restored.txt"
```

沒有差異才繼續。搬移工具產生的基準使用 `psql -X -q -A -t`，核對時也必須保留 `-X -q`，避免使用者設定或 BEGIN／SET 等命令標籤造成假差異。此檢查涵蓋各資料表筆數、各市場快照範圍、成交估算時間範圍，並計算每張表全部資料列的排序內容摘要及 sequence 值，以核對歷史與流水號。檢查 SQL 會固定 UTC 時區，避免兩台系統時區造成差異；比較過程務必維持停止寫入。

## 6. 新機：環境設定、啟動與驗收

以文字編輯器修改 `.env.local`，保留原 Blizzard 憑證、市場範圍及批次設定。主要項目：

```env
DATA_MODE=live
STORAGE_DRIVER=postgres
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/wowauction
BLIZZARD_REGION=tw
BLIZZARD_REGIONS=tw,us,eu,kr
BLIZZARD_RULESET_ID=1
BLIZZARD_CLIENT_ID=保留原本的值
BLIZZARD_CLIENT_SECRET=保留原本的值
BLIZZARD_HOUSE_IDS=保留原本設定（空白代表全部市場）
```

上例連線只適用未改密碼的本機 Compose；若設定了 `POSTGRES_PASSWORD`、不同 host 埠、DB 或帳號，請使用對應值。**不要把上面中文占位文字當成實際設定**。密碼有特殊字元時，連線 URL 中需 URL 編碼。修改環境設定後重新啟動網站。

```sh
npm run db:check
npm run db:setup
npm test
npm run typecheck
npm run build
npm run dev
```

還原完成才跑 `db:setup`：它補齊目前版本需要的結構，可重複執行，不是用來還原歷史的工具。`npm ci` 必須保留 devDependencies，排程也依賴 `tsx`；不要只安裝 production dependencies。

開啟：

- 首頁：`http://localhost:3000/`，確認有熱門交易及走勢。
- 拍賣場：`http://localhost:3000/auctions`，確認伺服器、陣營切換、名稱搜尋與中文物品正常。
- 點日線查看舊日期；確認不是只有新機當天資料。真實圖表 API 目前預設只讀最近 32 天，資料庫更早的歷史不會因此被刪除。
- 開物品介紹，確認配方、材料用途、圖示及怪物中文名稱仍在。
- 熱門搜尋 DB 統計會搬過來；舊版瀏覽器站內通知紀錄（`wow-auction-alert-runtime-v1`，新版匿名通知在 DB）、語系與市場偏好（`wow-auction-language-v1`、`wow-auction-market-v1`）、深淺色偏好、搜尋去重識別碼與「我的追蹤」清單（`wow-auction-watchlist-v1`）是瀏覽器 localStorage，不在 DB 備份內；搬 `.data` 也不會帶走它們。新瀏覽器可重新設定與追蹤，若需要保留原追蹤清單須另行轉移該網站的瀏覽器資料。

`npm run dev` 適合持續開發。要用正式建置在本機看頁面，可改為 `npm run build` 後 `npm start`；兩者不要同時占用 3000 埠。

## 7. 新機：接手同步與 macOS 排程

先讓資料庫保持運作，執行一次完整工作：

```sh
npm run schedule:run
```

這個跨平台 runner 會依序跑拍賣同步、物品資料同步，寫入 `.data/logs/sync-YYYY-MM-DD.log` 與 `.data/scheduler-status.json`；不需要網站 `npm run dev` 同時開著。失敗時先修正網路、憑證、DB 或檔案權限，再啟用自動排程。

macOS 使用專案指令重新建立新機專用 LaunchAgent：

```sh
npm run schedule:start
npm run schedule:status
npm run schedule:logs
```

- 每 **20 分鐘（1200 秒）**檢查一次，啟用時立即跑第一輪，之後登入帳號也會載入。
- 它使用安裝當下 Node 執行檔、tsx loader、專案的絕對路徑。登入桌面帳號才會啟用，不是開機但未登入就運作的系統服務。
- 修改專案位置或刪除／更換 Node 路徑前，先在舊位置 `schedule:stop`；改好後在新位置 `schedule:start`。
- 若提示同名排程屬於另一份 checkout，回到那份 checkout 停掉它，再啟用新位置，不要直接覆寫。
- 排程 runner 名為 `hourly-sync.ts`、Label 為 `com.wowauction.hourly-sync`，但頻率已是 20 分鐘。
- `.data/logs`、`.env.local` 及專案必須對登入使用者可讀寫，勿放在會自動移除檔案的同步／暫存目錄。

停止與重啟：

```sh
npm run schedule:stop
npm run schedule:start
```

`stop` 不會刪資料庫。若還有另一個終端機手動執行同步，也要另外停止該程序。

### 重開機、休眠與資料庫

- Docker Desktop 設為登入後啟動；容器也要能恢復。Compose 目前沒有寫 restart policy，可在新機容器建立後設定：

```sh
docker update --restart unless-stopped "$(docker compose ps -q postgres)"
```

- Docker Engine 仍必須先啟動，restart policy 本身不會啟動 Docker Desktop。也可在每次登入後手動 `docker compose up -d`。DB 尚未就緒時那輪同步可能失敗，20 分鐘後會再嘗試，應看日誌確認。
- 休眠、關機、斷網會中斷／停止抓取。螢幕可以熄滅，但要避免電腦休眠；Mac 可在持續開啟的終端機執行 `caffeinate -i` 暫時防止閒置睡眠，按 Ctrl+C 結束。闔蓋仍可能睡眠。
- 搬機完成後，在舊機確認 `schedule:status` 是未啟用；只有新機負責正式累積。

### 非高頻更新工作

一般排程只跑行情與物品資料。配方、掉落來源不需每 20 分鐘重抓，搬好 `.data` 與 DB 後不必立即重建；需要更新時手動執行：

```sh
npm run sync:recipes
npm run sync:crafting-types
npm run sync:sources
```

`sync:sources` 需要 Python 3 與網路；來源授權、版本限制見 [data-sources/README.md](../data-sources/README.md)。

## 8. 已有原生 PostgreSQL，不使用 Docker

保持相同流程：停寫入 → 記錄基準 → `pg_dump` → 新機空 DB → `pg_restore` → 比對 → 改 URL → 接手排程。使用 PostgreSQL 17 client／server 可降低版本差異；`pg_dump` client 不可比來源 server 舊，舊版 server 也不應拿來還原新版 dump。

以下名稱為例，請換成實際 host／使用者；密碼由 PostgreSQL 提示輸入，不要把真實密碼寫在共享文件或貼進指令紀錄。

舊機：

```sh
psql -X -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres -d wowauction -At -f docs/migration-check.sql > "$MIGRATION_DIR/db-baseline.txt"
pg_dump -h 127.0.0.1 -U postgres -d wowauction -Fc --no-owner --no-privileges -f "$MIGRATION_DIR/wowauction.dump"
pg_restore --list "$MIGRATION_DIR/wowauction.dump"
```

新機（使用者先由新機 PostgreSQL 安裝程序／管理者建立）：

```sh
createdb -h 127.0.0.1 -U postgres wowauction_migration
pg_restore -h 127.0.0.1 -U postgres -d wowauction_migration --no-owner --no-privileges --exit-on-error --single-transaction "$MIGRATION_DIR/wowauction.dump"
psql -X -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres -d wowauction_migration -At -f docs/migration-check.sql > "$MIGRATION_DIR/db-restored.txt"
diff -u "$MIGRATION_DIR/db-baseline.txt" "$MIGRATION_DIR/db-restored.txt"
```

把 `.env.local` 的 DATABASE_URL 改為這個新 DB，再執行第 6、7 節。以上 `createdb` 若提示同名 DB 已存在，先確認，改新名稱而非刪除它。

## 9. 新機是 Windows／Linux

### Windows

程式可依 Node、PostgreSQL 相同流程執行，但 `schedule:start/stop/status/logs` 是 macOS 專用，不適用 Windows。

- 安裝 Node.js 24、Docker Desktop，若使用 `sync:sources` 再裝可呼叫 `python3` 的 Python 3（Windows 常見 `py -3` 不等於目前程式使用的 `python3`，需調整環境或使用 WSL）。
- 解壓縮 `project.tar.gz`、`local-data.tar.gz` 至例如 `D:\Projects\WowAuction`；把隱藏的 `.env.local` 複製到專案根目錄。PowerShell 中 `cd D:\Projects\WowAuction` 後 `npm ci`。
- 依第 5 節啟動 Docker。二進位 dump 用 `docker compose cp` 搬進容器後執行 `pg_restore`，**不要在舊版 PowerShell 用 `>` 導出二進位 dump**，避免檔案被文字轉碼。
- 第 5 節的 `< docs/migration-check.sql` 是 shell 寫法，PowerShell 請改用：

```powershell
docker compose cp docs/migration-check.sql postgres:/tmp/migration-check.sql
docker compose exec -T postgres psql -X -q -v ON_ERROR_STOP=1 -U postgres -d wowauction -At -f /tmp/migration-check.sql
```

將輸出與舊機 `db-baseline.txt` 核對；其餘 `docker compose`、npm 指令相同。校驗可用 `Get-FileHash -Algorithm SHA256` 比對 SHA256SUMS。

先在 PowerShell 執行 `npm run schedule:run` 確認成功，再用「工作排程器」新增工作（專案路徑與 Node 路徑換成實際值）：

| 欄位 | 設定 |
| --- | --- |
| 名稱 | WowAuction Sync |
| 觸發程序 | 登入時開始，每 20 分鐘重複，持續時間無限期 |
| 程式 | `C:\Program Files\nodejs\node.exe`（用 `Get-Command node` 確認） |
| 引數 | `--import tsx jobs/hourly-sync.ts` |
| 起始位置 | `D:\Projects\WowAuction` |
| 同一工作已執行 | 不要啟動新執行個體 |

檢查 `.data\logs\sync-YYYY-MM-DD.log`、工作最後執行結果。取消時停用此工作；不要使用 macOS 的 schedule:stop。Docker 啟動及休眠條件同樣需要處理。

### Linux

`npm run schedule:run` 可執行；macOS 排程指令不適用。可以在執行使用者的 crontab 設定：

```cron
*/20 * * * * cd /home/你的帳號/Projects/WowAuction && /usr/bin/node --import tsx jobs/hourly-sync.ts >> /home/你的帳號/Projects/WowAuction/.data/logs/cron.log 2>&1
```

先用 `command -v node` 找到實際 Node 24 路徑，不一定是 `/usr/bin/node`；把專案與 log 路徑都改好，先 `mkdir -p .data/logs`。cron 的 PATH 與互動 shell 不同，不依賴 nvm 自動初始化。`crontab -e` 加入／移除該行即為啟用／取消；先 `crontab -l` 確認沒有重複工作。資料庫服務或 Docker Engine 必須運行。

## 10. 常見問題與回復

| 現象 | 處理 |
| --- | --- |
| 只有示範價格／沒有舊紀錄 | 確認 live、postgres、DATABASE_URL 指到已還原的 DB，重新啟動網站；比對基準 |
| 配方不見、用途清單空白 | 確認 `.data/crafting-tw.json` 有搬到，且不是只有 SQL dump |
| 掉落來源不見 | 核對 acquisition_datasets、item_acquisition_sources 筆數與資料版本 |
| `EADDRINUSE`／5432 被占用 | 確認本機 PostgreSQL 與 Docker 不要搶同埠；URL 對應實際埠 |
| API 401／同步失敗 | 檢查 .env.local 憑證、檔案位置、網路與電腦時間；不要貼 secret 到日誌分享 |
| `Job already active` | 先確認同機有無工作；搬移包不應包含 *.lock。不要直接刪仍在執行工作的鎖 |
| 排程存在但沒有新快照 | 看最近同步日誌、DB、網路、電腦休眠；來源沒有更新也不會重複保存 |
| 新電腦顯示舊排程日誌路徑 | scheduler-status.json 不應從舊機搬入；新機手動跑 schedule:run 會建立新紀錄 |
| 還原顯示已存在／duplicate key | 目標不是空 DB 或重跑還原。停止並使用另一個新的空 DB，不要硬合併 |

若新機尚未通過驗收：保留新機資料供查問題，停止新機排程，在舊機原專案執行 `npm run schedule:start` 恢復累積。若新機已收集新歷史，不可直接覆蓋回舊 DB；先另做備份，再決定哪份是主資料。這份流程是單次接手，不提供兩份獨立歷史自動合併。

## 11. 完成確認

- [ ] 專案、完整 DB dump、`.data`、`.env.local` 都已搬移，校驗一致。
- [ ] 新機還原前確認空 DB，還原成功，首次同步前基準比對一致。
- [ ] 新機使用 live＋postgres，舊快照、估算成交歷史、配方與來源皆可讀。
- [ ] `npm ci`、測試、型別檢查、建置成功，首頁／拍賣場正常。
- [ ] 手動 schedule:run 成功，新機排程每 20 分鐘執行，已核對成功日誌。
- [ ] 重開機登入後，資料庫與排程能恢復；已處理休眠問題。
- [ ] 舊機排程停止，原 DB 與搬移包先保留，尚未公開上傳任何憑證或資料。


## 多地區／多語系版本補充

- 搬機後執行最新 `npm run db:setup`，確保 `items.localized` 欄位存在；舊的拍賣快照及成交歷史不需要重建。
- `.env.local` 保留 `BLIZZARD_REGION=tw` 作為共用靜態資料來源，新增 `BLIZZARD_REGIONS=tw,us,eu,kr` 控制排程行情地區；同一組全球 Battle.net API 憑證可用於四區，CN 不在此範圍。
- 若要保留語系資料，完整複製 `.data`，包括 `multilang-cache/`、`item-details/`、`source-import/` 以及 `crafting-tw.json`。缺少時可依序執行 `npm run sync:locales`、`npm run sync:sources` 補回。
- `sync:locales` 與 `sync:items` 共用鎖，避免同時覆寫物品資料。看到等待中的訊息時不需刪除鎖檔，等待正在進行的工作結束。
- 原本追蹤與提醒仍使用「地區市場 ID＋物品 ID」，搬移瀏覽器記錄時不會將不同區域合併。


## 搬移瀏覽器追蹤、提醒與顯示偏好

DB dump 不包含 localStorage。此版本附 `/migration-browser-settings.html`，可以匯出／匯入追蹤（含提醒門檻）、站內通知紀錄、語系、市場與深淺色偏好。它只操作專案指定的儲存鍵，不讀寫 PostgreSQL。

舊機停止 Next 網站後，若要避免再啟動可寫 DB 的網站，可只啟動靜態工具：

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory public
```

用**原本瀏覽網站的同一個瀏覽器、設定檔、hostname 與 port**開啟 `http://localhost:3000/migration-browser-settings.html`，按「匯出瀏覽器設定」，把產生的 JSON 私下帶到新機。若原本用 `127.0.0.1:3000`，工具網址也要用 `127.0.0.1:3000`；兩者 localStorage 不同。

新機網站還原並啟動後，開同一路徑匯入 JSON。工具會先下載新機現有設定備份，並要求使用者確認後才取代；請先關閉其他網站分頁，匯入後再重新開啟。若只搬資料庫、不需要原本追蹤與提醒，可略過此步。


## 匿名身分與後端到價提醒（新增）

更新程式後先執行 `npm run db:setup`，新增 `anonymous_alert_users`（不刪既有行情），再重新啟動網站；原有拍賣同步命令會在取得快照後判斷提醒，無須另加排程。舊機若已交接，維持排程停止。

- 首次使用通知 API，由後端設定一年效期的 HttpOnly、SameSite=Strict Cookie；HTTPS 時啟用 Secure。資料庫只保存隨機憑證的 SHA-256 雜湊，不保存原始憑證。
- 原有 localStorage 追蹤及提醒仍保留；開啟網頁後自動同步有效提醒到後端（每瀏覽器上限 200 個），取消提醒也同步刪除後端條件。純追蹤不送到後端。
- 後端保存提醒、判斷狀態與最多 3 則通知；重複同步不會反覆通知，條件解除後再次達成才再通知。網頁每分鐘或重新取得焦點時讀取，也可補判斷。即使關閉網頁，行情同步仍會判斷並保存通知。
- 預設為站內通知，可另外開啟下節的瀏覽器系統通知；尚無 Web Push 或外部發送。網頁關閉時不會彈出，但再次開啟可讀取未讀通知。
- DB 備份包含匿名提醒與通知；Cookie 不在 DB／瀏覽器設定匯出工具中，不能只搬 DB 就認得新瀏覽器。新瀏覽器匯入追蹤設定後會建立新匿名身分，既有通知歷史不會自動認領。請勿分享或手動公開 Cookie。
- 更新前舊的 localStorage 通知歷史不匯入後端，僅原提醒設定自動同步。清除 Cookie／換網址（例如 localhost 改為 127.0.0.1）會建立新身分；沒有帳號就無法恢復舊身分。不同分頁共用 Cookie，但不同瀏覽器不共用。
- 僅支援 PostgreSQL。部署時需確保瀏覽器可接受 Cookie，並使用 HTTPS；匿名身分不是跨裝置帳號。

驗證：`npm test`；若要跑資料庫隔離測試：`TEST_POSTGRES_ALERTS=1 node --env-file=.env.local --import tsx --test tests/anonymous-alerts.test.ts`。隔離測試僅建立／清除隨機匿名測試紀錄，不修改拍賣快照。


## 瀏覽器系統通知

右上角鈴鐺 →「開啟系統通知」，主動點擊後才要求瀏覽器權限。允許後，符合提醒條件時可在切換分頁／最小化的狀態收到系統通知。既有權限為已允許時不會重複跳出權限視窗；已拒絕需至瀏覽器網站設定解除封鎖。系統勿擾模式、瀏覽器本身的作業系統通知權限也會影響橫幅顯示。

正式通知在網站背景或失去焦點時，取得新的未讀到價紀錄後透過 Notifications API 顯示。前景使用原站內通知；跨分頁使用 Web Locks 與 localStorage 去重，最多一次送出 3 則，更多可至通知清單查看。點擊系統通知會回到商品原市場與搜尋結果。

`public/notification-sw.js` 只負責顯示與點擊，不攔截網頁請求、不快取 API，也沒有 Push API 訂閱或背景定時抓取。這不是 Web Push：網頁關閉、被瀏覽器凍結、電腦休眠或離線時，不保證即時送達；後端仍保存到價紀錄，重開網站可補讀。需要關閉網站也即時通知時，另實作 Web Push。手機支援依瀏覽器與安裝模式而異，不保證一般行動分頁能背景運作。

部署需 HTTPS（localhost 可供本機開發）；區網 HTTP IP 通常不支援。允許 `/notification-sw.js` 以 JavaScript、同源公開路徑提供。桌面瀏覽器在 Service Worker 無法啟用時會嘗試 Notification 建構式。設定鍵為 `wow-auction-system-notifications-v1`，已送通知去重鍵為 `wow-auction-system-notifications-seen-v1`；權限與設定依瀏覽器／網站來源保存，不隨資料庫搬移。正式環境重新開啟權限即可，不需要修改 DB。


### 正式介面

正式介面已移除預覽通知、測試系統通知及示範歷史切換；線圖僅讀取真實資料。既有示範通知不再顯示，資料不足時呈現空狀態，不使用假資料補齊。系統通知仍保留開啟／關閉與權限設定。

### 首次開啟的市場與語言

沒有既有瀏覽器設定時，由瀏覽器向 `https://api.country.is/` 查詢公網 IP 所屬國家（不需要定位權限，不在本站資料庫儲存 IP）。台港澳預設台服／繁體中文，韓國預設韓服／韓文，歐洲預設歐服／英文，其餘地區及查詢失敗預設美服／英文。VPN 或代理會影響國家判斷。

使用者已儲存的市場與語言優先，跳過 IP 查詢；市場連結若明確指定 `market` 則仍開啟連結指定市場。第三方查詢最多等待 4 秒，同頁查詢共用一次請求。此功能在 localhost 也可使用，不需要新增金鑰或資料表。

### Discord 提醒的搬遷

設定與驗收步驟請見 [DISCORD.md](./DISCORD.md)。已有資料庫先執行 `npm run db:setup:discord` 新增綁定與發送佇列資料表。新機 `.env.local` 需設定 `APP_URL`、Discord Client ID／Secret、Bot Token、Guild ID；憑證不會跟著程式碼或 PostgreSQL 備份搬移。若網址改變，Discord Portal 的回呼網址也需更新。既有資料庫備份會包含綁定及待發訊息；瀏覽器匿名 Cookie 未保留時需重新綁定。
