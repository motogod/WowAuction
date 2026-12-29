# 2026-12-16：四本新副本掉落補充

來源為專案外 `Project/new_dungeons_loot_4.json` 與其 README；正規化內容位於 `src/data/new-dungeon-loot-reference.json`。原檔 SHA-256 存於該檔，原始 105 筆內容與附註均保留，未修改原檔。

新增沉沒之城 25 筆、克羅多克要塞 21 筆、奧卡茲監獄 19 筆、塑形者露臺 40 筆，共 105 筆掉落關係、89 個實際物品 ID、28 位首領。包含原來源列出的配方、鑰匙、任務物品及貨幣，不限定裝備。61 筆完整 tooltip；其餘保持部分資料並提示缺漏。

## ID 與基本資料

現有及 2026-12-16 讀取的 ForeverDB `data/dungeons.json` 均未列出這四本，故不可拿 NPC ID 或編造的 map ID 冒充官方 ID。

| 副本 | 站內瀏覽 ID（非 Blizzard map ID） | 建議等級 | 人數 |
| --- | --- | --- | --- |
| 沉沒之城 | 900000001 | 35–40 | 5 |
| 克羅多克要塞 | 900000002 | 40–45 | 5 |
| 奧卡茲監獄 | 900000003 | 48–53 | 5 |
| 塑形者露臺 | 900000004 | 58–60 | 5 |

基本資料對照 ForeverDB 的 the-drowned-city、krol-dok-stronghold、alcaz-prison guide 及 endgame／first-dungeon 說明。若未來官方目錄以相同英文名提供 ID，overlay 使用現有 ID，不再加入站內 ID 卡片。ID 欄位的 `idNamespace` 明確標示用途；發生 ID 碰撞會拒絕整合。

物品 ID 依 tooltip URL 的 item ID，或既有物品目錄的唯一完整英文名對應；兩者都存在時檢查一致。貨幣複數名稱 Tarnished Undermine Reals 對應既有目錄的單數 Tarnished Undermine Real（226404）。首領採既有 boss-image-reference 的 NPC ID；奧普國王的 NPC ID／圖片未知，保持空值，不猜測。

## 顯示與資料保留

- 繁中名稱全為來源暫譯，清單標示「暫譯」，商品說明保留參考譯名標示。官方中文名稱存在時優先顯示，英文模式使用原英文名。
- 所有新增關係保留為社群參考，不因匯入就宣稱遊戲內已確認，不產生掉落百分比。
- Linken's Boots of Iron 的六個首領關係保留來源衝突附註。翠鱗共享池、四個首領的貨幣各保留各自關係。overlay 累積共享來源，重複套用不增加重複資料。
- 保留所有 notes／tooltip_notes；清單展開可查看來源附註，商品 modal 亦可查看。缺完整 tooltip 明確提示未收錄，不虛構屬性。套裝效果仍只在商品 modal 顯示。
- 缺 tooltip 或來源自述推定的等級使用既有目錄已知值，不採推定值覆蓋。較新版本資料及其他既有欄位保留。
- 27 位首領沿用既有可用圖片，奧普國王不替換成其他首領圖片。缺副本封面使用既有中性卡片底色。
- 只作程式執行時的唯讀 overlay；不匯入／還原資料庫，不覆蓋 `.data`、環境變數、Git、行情快照、歷史或排程。
