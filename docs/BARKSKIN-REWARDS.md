# 樹皮地穴獎勵補充（2026-12-10）

官方 reputation-faction/2747 的 zh_TW 名稱為「樹皮地穴」，英文 Barkskin Burrow；不是敵對的死木部落。死木部落串珠 263439 是相關兌換道具。

ForeverDB 的 data/reputation.json 此勢力 ranks 為空，因此原本被零商品篩選隱藏。data/vendors.json 商人 256629 Dala Fairmaw（海加爾山 21,78.4）有十項明確以 263439 兌換的商品。

在 reputation-reference.json 的 relatedRewards 保存此次商人資料的 item ID、currency ID、數量、來源 URL 及檢查日期。只收錄該商人明確以串珠交換的項目，不收錄普通商品。官方物品 API 補入多語系名稱，保留既有資料與價格。

此來源沒有聲望門檻，rank=-1 表示未知，不能視作中立。UI 顯示「聲望門檻待確認」，不覆蓋已存在的明確門檻。兌換紀錄已確認與聲望門檻未知是不同資訊；沒有捏造崇拜／尊敬要求。

來源：
- https://foreverdb.net/data/vendors.json
- https://foreverdb.net/reputation/barkskin-burrow
- https://foreverdb.net/zh/item/262801-barkskin-satchel
- Blizzard static-forever-tw /data/wow/reputation-faction/2747
- Blizzard static-forever-tw /data/wow/item/{id}

修改前的參考資料備份：.migration-runtime/barkskin-backup/reputation-reference.json。
