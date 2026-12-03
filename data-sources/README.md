# 物品取得來源資料

來源是 CMaNGOS Classic DB 的 Classic 1.12.1 z2815 完整資料庫：
https://github.com/cmangos/classic-db

上游採 GPL v3，完整授權保留於 CMaNGOS-LICENSE.md。上游原始壓縮檔、授權與轉換摘要保存在 `.data/source-import/`；資料庫也保存來源網址、commit、SHA-256、版本與匯入時間。本站提供的是由上游掉落關聯整理的摘要，並非 Blizzard 官方永恆掉落資料。

地圖中文名稱與位置邊界來自 wago.tools 的 Map、UiMap、UiMapAssignment CSV，預設 build 1.60.1.71091、zhTW：
https://wago.tools/db2/Map

## 重建

```sh
npm run db:setup
npm run sync:sources
```

需 `.env.local` 的 DATABASE_URL 及網路；Python 3 只用標準函式庫。可設定 SOURCE_REV 固定 CMaNGOS commit，SOURCE_MAP_BUILD 指定地圖版本。新匯入在單一交易中取代同版本摘要，失敗不刪除原本資料。此為靜態參考資料，不加入拍賣行情的高頻同步；新增物品或更新來源後再手動執行。PostgreSQL 備份會包含來源資料，搬機後也能直接使用。

## 範圍與限制

- 解析 SQL 為資料，從不執行外部 SQL；展開多層 reference loot，處理群組剩餘機率，排除任務限定掉落。
- 只涵蓋有出生位置的怪物；另收錄有出生位置商人的直接販售清單與共用販售清單（npc_vendor、npc_vendor_template），保留庫存與條件標記；未涵蓋任務、採集、寶箱、剝皮或偷竊，缺少關聯不代表不會掉落。
- 至少 25 種怪物的關聯歸為「世界掉落」，此為本站衍生分類。最多保存 30 種代表怪物、8 個摘要地區，按名稱列出而非掉率排名。
- 副本依 map 判斷；野外依座標與區域矩形交集對照，僅一個候選時採用，否則退回大陸；不猜精確刷點。前端隱藏退回的大陸項目（map:0 東部王國、map:1 卡林多），並不顯示「約略」字樣；底層仍保留近似判定標記，移除字樣不代表座標比對已成為精確刷點。
- 怪物名稱優先上游繁中，沒有時保留英文。來源為經典版，永恆版本可能不同；不呈現未經驗證的掉落率。

## 前端

`GET /api/items/:id/sources` 從 PostgreSQL 取得摘要及版本。物品介紹的「取得來源」獨立載入，可重試；前端不直接呼叫 CMaNGOS 或 Blizzard。

驗證：`npm run test:sources`、`npm test`、`npm run build`。

### 繁體中文怪物名稱

名稱補充來源為 [AzerothCore creature_template_locale 的 zhTW](https://github.com/azerothcore/azerothcore-wotlk/tree/0cb60ead1d8458f9f00df67d9444e71f29038894/data/sql/base/db_world)，固定 revision `0cb60ead1d8458f9f00df67d9444e71f29038894`，授權保留於 AzerothCore-LICENSE。只採用與 CMaNGOS 怪物編號、英文名稱（忽略大小寫及多餘空白）都一致且含中文字的翻譯；不採簡中轉換或機翻，不匯入 WotLK 的掉落與屬性。缺漏時保留英文。資料庫 stats 保存名稱來源版本與兩份 SQL 的 SHA-256；原始資料保存在 `.data/source-import/names-{revision}/`。執行同一個 `npm run sync:sources` 可重新匯入。

## 補匯入商人販售

更新程式後執行 `npm run sync:sources`，即可重建取得來源摘要，保留拍賣歷史。已有完整 `.data/source-import` 快取時，可執行 `SOURCE_OFFLINE=1 npm run sync:sources` 離線重建；缺少檔案會停止，不會清除既有資料。新電腦須執行一次此命令才有商人資料。商人名稱沿用經身分核對的多語系名稱；目前顯示所在地、有限／無限庫存與購買條件標記，不以物品回收價推算商店購買價。此資料屬 Classic 1.12.1 參考，並非即時商店庫存。
