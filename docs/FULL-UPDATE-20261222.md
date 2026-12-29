# 2026-12-22 完整更新包整合紀錄

來源：`../WowAuction-full-update-20261222`。更新包 `MANIFEST.sha256` 全數校驗通過。

## 整合範圍

- 初次比對：958 個相同檔案，44 個新增或差異檔案。
- 實際整合：13 個新增、26 個取代；各取代檔案與 12/21 原更新包一致，沒有額外本機修改衝突。保留所有未包含在更新包中的專案檔案。
- 裝備模擬器新增 `/api/equipment/search` 與候選搜尋操作，更新本地換裝、結果保存及職業／任務裝備篩選。
- 新增 `src/data/recipe-book-reagents.json`：115 張附魔公式的材料補充；更新配方分類、清單與物品顯示。
- 新增製作產物名稱對照、資料不足時的物品介紹備援、Classic 與 Forever 物品差異補充，以及鍊金術材料修正。
- 更新相關頁面、樣式、語系、快取版本及開發用代理。
- 12/21 副本 JSON 與既有素材保持一致，仍包含在專案中。

## 本機資料與備份

- 原檔備份：`.migration-runtime/update-backups/full-20261222/`。
- 備份內 `integration-manifest.json` 記錄所有新增／取代路徑與整合內容的 SHA-256；回復時需同時處理新增檔案，不能只複製原檔備份。
- 保留 `tsconfig.json` 對 `.migration-runtime` 與 `.data` 的排除；更新包沒有其他編譯設定差異。
- 略過 4 個 Python `__pycache__/*.pyc`；Python 原始程式正常整合。
- 保留 `.env.local`、`.data`、既有部署紀錄與排程設定。
- 七份 `seed-data/growth` 參考檔案均已存在，解析後內容與更新包一致，無需補入。
- `package.json` 與 lockfile 未變，沿用現有相依安裝完成驗證，未重裝套件。

## 驗證

- `npm test`：343 項，341 通過、2 略過、0 失敗。
- `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'`：18 項全數通過。
- `npm run build`：Next.js 16.4.6 正式建置成功，包含新裝備搜尋 API。
- `npm run typecheck`：通過。
- 臨時正式版伺服器：`/equipment`、`/recipes`、`/dungeons` 均回傳 200。
- 裝備搜尋以 `helm`、戰士／武器天賦、60 級、頭部與台服聯盟市場驗證，回傳 200 與 8 筆候選；不完整搜尋條件正確回傳 400。
- 最後逐檔比對更新包，僅剩刻意保留的 `tsconfig.json` 與略過的 4 個 Python 快取檔。
- 臨時驗證伺服器已關閉，未執行瀏覽器視覺驗收。

本次僅更新本機專案，未連線部署 Vultr、未執行資料庫遷移／同步、未修改正式排程，亦未執行 Git commit 或 push。
