# 2026-12-21 完整更新包整合紀錄

來源：`../WowAuction-full-update-20261221`。已驗證更新包 `MANIFEST.sha256` 全部檔案，並依實際內容與接收端比較；這是完整快照，不是逐日差異包。

## 整合範圍

- 比對時有 736 個相同檔案、259 個新增或差異檔案；實際新增 219 個、取代 35 個。
- 加入 `/equipment` 裝備模擬器與 `/api/equipment`，包含職業／天賦、命中條件、配裝推薦、本地換裝與結果保存。
- 補齊角色及戰士動作素材；測試確認 57 組種族／職業與 114 位男女角色的資產參照有效。`public/equipment` 約 245 MB。
- 整合 12/21 副本補充資料，包括 `raid-site-supplement-v2.json`、`raid-loot-source-v2.json`、`raid-boss-source-v2.json`，及相關頁面、名稱與掉落資料處理。
- 更新拍賣物品缺漏補齊、過期行情互動重讀、物品預覽與同步程式；新增僅限開發模式的遠端公開 API 代理。
- `package.json` 只增加 `dev:remote`；依賴與 lockfile 內容相同，沿用現有安裝完成驗證，未重裝套件。

## 本機設定與備份

- 保留本機 `tsconfig.json` 對 `.migration-runtime`、`.data` 的排除，避免備份程式與執行資料進入型別檢查；更新包沒有其他 tsconfig 變更。
- 略過更新包的 4 個 `__pycache__/*.pyc`，不影響 Python 原始程式。
- 沒有修改 `.env.local`，也沒有執行資料庫遷移、同步匯入、排程調整或正式部署。
- 七份 `seed-data/growth` 參考檔案在本機均已存在；六份位元相同，`reputation-reference.json` 僅 JSON 鍵順序不同，解析後內容相同，全部保留本機資料。
- 所有取代前檔案已存至 `.migration-runtime/update-backups/full-20261221/`。
- 備份內的 `integration-manifest.json` 記錄全部新增／取代路徑及整合內容的 SHA-256。還原時需同時處理新增檔案，不能只複製備份。
- `next-env.d.ts` 的路由型別路徑由正式建置自動產生。

## 驗證

- `npm test`：332 項，330 通過、2 略過、0 失敗。略過項目為資料庫通知收件匣及 Discord 佇列整合測試，未宣稱通過。
- `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'`：18 項全數通過。
- `npm run build`：Next.js 16.4.6 正式建置成功，包含 `/equipment`、`/api/equipment` 及 Proxy。
- `npm run typecheck`：通過。
- 臨時 `next start` HTTP 檢查：`/equipment`、`/dungeons`、`/auctions` 均為 200，且含裝備模擬器導覽連結。
- `/api/equipment?market=tw-house-110&class=7&spec=elemental&level=60&purpose=dungeon` 回傳 200、17 個已選部位與 19 個候選部位。
- `/api/equipment?level=61` 正確回傳 400。
- 臨時伺服器已關閉；未進行瀏覽器視覺驗收、正式行情新鮮度驗證或正式部署。

完整性檢查確認程式、資料與素材可在目前環境建置及執行；副本補充資料仍保留來源確認與 tooltip 缺漏標記，不代表每筆遊戲資料均經官方查證。
