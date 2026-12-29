# 聲望獎勵查詢

聲望查詢頁面為 `/growth`，目前主導覽的「聲望獎勵」入口暫時隱藏，頁面、API 與資料仍保留。原先的配裝評分／成長計畫介面已改為聲望物品查詢，此階段不提供最強裝備或天賦推薦。

## 操作

- 左側選聲望勢力，可搜尋中英文名稱或依聯盟、部落、中立篩選。
- 手機版點勢力名稱展開選單，選完後自動收起。
- 物品依最低聲望需求分組，可切換聲望階段、裝備／配方／其他物品，或搜尋此勢力的物品。
- 點物品開啟既有物品介紹視窗。
- 聲望相關商人顯示來源的名稱、地區及座標；不代表每位商人都販售全部獎勵。

## 資料範圍

使用既有 `.data/growth/catalog.json` 的 ForeverDB 聲望獎勵清單，補上物品本身明確記錄的聲望門檻。後者標為「物品聲望需求」，不推斷它必然由商人販售。

目前隱藏 8 個主城／種族聲望：達納蘇斯、諾姆瑞根流亡者、鐵爐堡、暴風城、暗矛食人妖、奧格瑪、雷霆崖、幽暗城。依固定勢力 ID 隱藏，不刪除來源，也不因物品數量為零而排除其他勢力。

其餘聲望勢力保留，包括尚無獎勵資料的勢力，空狀態顯示「此勢力尚未收錄獎勵物品」。同名但不同 ID 的獎勵變體分別列出；同一勢力同 ID 去重。排除明確標記季節限定／舊版／活動或廢棄的物品；來源未能確認的可取得狀態仍須以遊戲內為準。

中文與韓文物品名稱優先使用專案現有在地化資料；缺少翻譯時保留原文。勢力以已知中文名稱顯示，未翻譯的新勢力維持原名。商人與地區名稱沿用來源，沒有用 AI 推測譯名。

## 物品名稱語系

聲望獎勵不一定出現在拍賣場，因此不能只沿用拍賣物品的語系同步範圍。新增的專用模式會依聲望獎勵 ID 從暴雪官方資料取得繁體中文、英文、韓文，補入既有物品資料；不會翻譯或猜測名稱。

```sh
NODE_USE_SYSTEM_CA=1 npm run sync:locales -- --reputations
```

此模式僅處理已收錄聲望物品，不執行整份配方的語系同步。官方沒有提供對應語系時仍顯示原文。新的聲望資料同步後，可再次執行此命令補齊新增物品；搬機時若不搬物品資料庫，也需在新機執行一次。

## 更新及部署

```sh
npm run sync:growth
# 不使用 24 小時內的下載快取
npm run sync:growth -- --refresh
```

此同步使用 ForeverDB 公開 JSON，不需 API Key。下載物品、聲望、副本及來源檔後驗證，全部成功才原子替換成長資料檔；失敗保留舊檔。沒有新增自動排程，也不修改拍賣資料庫。macOS Node 憑證若需要系統 CA，可加 `NODE_USE_SYSTEM_CA=1`。

新機需複製 `.data/growth/catalog.json` 與 `.data/growth/NOTICE.txt`，或執行同步建立。保留目標機的環境設定、拍賣資料庫與排程，不需初始化或還原資料庫。

聲望查詢程式：

- `src/app/growth/page.tsx`、`src/app/growth/growth.css`
- `src/app/api/reputations/route.ts`
- `src/lib/reputation.ts`
- 重用 `src/lib/growth-catalog.ts` 的資料檔載入
- `src/components/site-header.tsx`、`src/lib/translations.ts`
- `tests/reputation.test.ts`

驗證：`npm run typecheck`、`npm test`、`npm run build`。

## 署名與授權

保留 `Data from ForeverDB.net`、NOTICE 及來源／授權連結。公開 JSON 包含 ForeverDB 自有 GPL-3.0 資料與各自來源記錄，下載原檔位於 `.data/growth/upstream`。遊戲圖像與資料權利屬 Blizzard。

https://foreverdb.net/about#data-sources-and-licences

## 商人聲望門檻補充

新增 `.data/growth/reputation-reference.json`，保持原本 catalog 不變，讀取時依勢力 ID＋物品 ID 合併：

- 從專案既有、固定 revision 的 CMaNGOS Classic DB 解析 `item_template`、直接與共用商人清單、聲望條件（包含 OR）。不執行 SQL，不把未知／反向條件猜成有效條件。
- 戰場商人最低聲望與 6 個例外物品門檻，保留在 `jobs/reputation-data/vendor-gates.json`，註明阿莫比交叉核對網址、日期與參考性質。冬泉商人使用經典版崇拜門檻，不宣稱永恆實測。
- 合併只補原資料缺少的關聯，不覆蓋原獎勵清單的聲望階段。新增商人關聯標示「聲望門檻：經典版參考」。
- 購買價格優先使用既有暴雪物品原始快取的 `purchase_price`、`purchase_quantity`，缺少才用經典 BuyPrice／BuyCount 並標示經典版價格。不是 SellPrice，也不是拍賣價格；不把缺少價格當成免費。
- 比對中多出的候選變體保留在資料，若沒有永恆實際取得來源，標記待確認並預設隱藏。可點「顯示待確認變體」。這不代表已確認無法取得。
- 新勢力中文名稱補上；新增商人名稱使用既有、核對英文身分後的中文／韓文名稱。未有可靠位置時不推算座標。

完整更新（需既有 `.data/source-import` 經典資料庫與授權檔；不需要資料庫還原）：

```sh
NODE_USE_SYSTEM_CA=1 npm run sync:reputations
```

指令依序生成參考檔、補官方語系資料、重建參考檔納入新的官方購買價。只重建補充檔可執行 `npm run sync:reputation-reference`。新的 ForeverDB catalog 更新後可再次執行，不新增自動排程。

搬機除原檔案外需帶上：

- `.data/growth/reputation-reference.json`（含官方多語名稱與價格，可在沒有拍賣資料庫備份時先顯示）
- `jobs/reputation-data/`、`src/lib/reputation-reference.ts`
- 更新後的 reputation domain／API、頁面、translations、`jobs/sync-locales.ts`、`package.json`
- 若要重建：既有 `.data/source-import` 的固定 revision SQL、`upstream.json`、授權及名稱參照檔，還有 `.data/multilang-cache`

資料來源：CMaNGOS Classic DB（依補充檔 source.revision）、Blizzard 官方 API；少量門檻交叉核對：https://wowamobi.com/sets?v=rep 。保留既有 CMaNGOS／名稱資料授權檔及其來源，補充檔不移除原資料的來源聲明。

## 專業商人聲望販售補充（2026-12-11）

聲望頁除了物品本身的 `rep` 與既有 ranks，也讀取 `src/data/reputation-vendor-reference.json` 的商人販售參考。來源是本機 DungeonsForever 2.2.48 `Sources.lua` 的 `vendorOffers`，並保存來源檔 SHA-256、商人位置與物品繁中名稱。重建指令：

```sh
python3 jobs/reputation-data/extract-vendor-reference.py /path/to/DungeonsForeverProf/Data
```

僅納入明確聲望條件，或白名單貿易營地商人以 Merchant's Favor（currency 3402）販售的物品。不以商人的折扣聲望 faction 推測整間商店都是聲望獎勵，不捲入一般金幣商品；不複製缺少 catalog 本體的物品，不匯入資料庫，也不改寫 catalog 或原有聲望參考快取。無法完整表示的複合成本與額外條件不採用。輸出中的 skipped 保存缺物品本體的候選項（250996，兩個陣營商人）。

商人條件 `minStanding` 為 1–8，轉為本站 0–7；未提供者為 -1，不視為中立。灰熊藥劑配方 250387 的尊敬門檻另以 https://www.azebott.com/recipe/1250800-elixir-of-the-grizzly 交叉核對，兩陣營各需 240 商人貢獻點；其餘不憑價格或專業技能等級推測聲望。現有明確門檻及既有翻譯優先，插件只補缺。補入紀錄標示商人販售參考，不冒稱官方／實測確認。

貨幣 ID 與物品 ID 分開處理。以貨幣購買時不用物品 API 的一般 purchase_price 冒充實際金幣售價；商品卡顯示貨幣成本及對應販售者，商人清單各自保留位置。參考資料不保證完整現行庫存，實際售價與可購條件仍以遊戲內為準。
