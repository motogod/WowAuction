# 正式站行情保留

每日台北時間 04:10 由 wowauction-retention.timer 啟動 wowauction-retention.service。與行情同步各自執行。網站讀取 PostgreSQL，服務從主機專案的 jobs/run-market-retention.sh 執行。既有站安裝只需執行 db/retention.sql，不要為此重跑含全庫行情重建的 db/schema.sql。

- 原始清單按 captured_at 滿 7 天後在下一輪清空。每個市場保留最新完整快照，即使已停更。保留快照編號、時間與來源資訊供外鍵及去重使用。
- 每筆來源快照在寫入時就與推估成交及區間一起提交。批次把每個快照的區間加進 market_daily，並在同一交易記錄 market_rollups。重跑會略過已完成的快照。若以其他工具補登，必須使用新 snapshot_id，不能直接改已入帳的區間。
- 每日按市場和物品統計推估成交單價最低、最高、數量與總額，均價為總額除以數量。沿用圖表區間終點減一毫秒的台北日期。沒有推估成交的物品不填造價格。每日統計永久保留，不包含原始掛單。
- 快照與該批所有成交區間都滿 30 天後，先比對帳本、原始成交與區間統計，確認每日表涵蓋該批，才在同一交易內移除成交及區間明細。每天執行一次，通常會保留 30 到 31 天。
- 價格圖表「每日」可讀取永久統計及未彙整區間。「每小時」為近 30 天。API 範例為 /api/price-chart?market=tw-house-110&item=2770&daily=1，daily 包含 time、quantity、value、price、low、high，價格及金額以銅幣計。
- 清空過期清單及明細後，PostgreSQL 一般 VACUUM 回收的空間可由同表重用。不要在正式站自動執行 VACUUM FULL。每日統計仍會成長，持續監看磁碟。

## 維護

用 psql -X -v ON_ERROR_STOP=1 -v apply=false -f jobs/market-retention.sql 可只彙整不刪除。確認資料完整後用 apply=true 或啟動服務。每批單獨提交，發生錯誤時先查 journalctl -u wowauction-retention.service，再修復並重跑。勿移除帳本或重設標記。勿單獨還原每日表或帳本。

測試使用開發用 PostgreSQL 執行 psql -X -f tests/market-retention.sql，資料位於隔離暫存表。服務與計時器來源為 jobs/market-retention.service、jobs/market-retention.timer，安裝名稱為 wowauction-retention.service、wowauction-retention.timer。
