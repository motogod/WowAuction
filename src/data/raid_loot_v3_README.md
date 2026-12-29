# 團本掉落清單 v3（海加爾山之巔＋地深獸穴）

- 檔案：`raid_loot_hyjal_barrow_v3_zh.json`
- 日期：2026-12-28
- 總筆數：**343**（海加爾山之巔 229、地深獸穴 114）
- 上一版：`raid_loot_hyjal_barrow_v2_zh.json`（319 筆：海加爾 205、地深 114），舊版保留未覆蓋。
- 正式網站未更動；本檔為本地清單，上站請逐筆補入、不要整份覆蓋。

## 與 v2 的差異

依 2026-12-28 稽核檔 `~/workspace/proactivity/hyjal_loot_audit_2026-12-28.json`（本地 v2 對照 wowfdb 2026-12-27 更新的 228 筆首領掉落、Method 掉落表交叉確認），併入海加爾山之巔缺漏 **24 筆**首領掉落，插入各首領區塊尾端。205+24=229，與 wowfdb 228 差 1 筆是 Tome of Tranquilizing Shot（本地已收、wowfdb 歸配方/任務欄）。

v2 原 319 筆內容未改動，僅以下 2 筆在 `notes` 加註歸屬衝突（逐筆 diff 驗證，其餘欄位與順序不變）：

- **Chaps of Faded Reverie（褪色遐想皮褲）**：維持荊棘議會（本地/Method），wowfdb 歸奈瑟斯。先標記不搬動。
- **Legplates of Predatory Instinct（掠食本能腿鎧）**：維持追蹤者靜風（本地），wowfdb/Method 歸荊棘議會。先標記不搬動。

傳說任務物品（Twisted Bough of the World Tree、Undying Leaf）與 7 件小怪隨機掉落未併入首領掉落，見稽核檔。

## 新增 24 筆明細

中文名全為暫譯（`item_zh_source: translated`，無官方譯名），`verified: false`。tooltip（物品說明框）24/24 全數取得，來源 ForeverChanges 物品頁 build 1.60.1.71619（2026-12-14 團本掉落更新後），`tooltip_post_update: true`；物品等級 24/24 有值。耐久度來源未顯示，留 null。售價採 ForeverChanges 數值，部分與其他資料庫不一致，逐筆寫在 notes。

### 安娜拉‧冰風（+1 → 19）
- Starlight Throwing Knives 星光投擲飛刀（投擲，物品等級 65→70）

### 明德瑞（+1 → 19）
- Fang of the Forlorn 孤寂者之牙（主手匕首，65→70）

### 追蹤者靜風（+1 → 13）
- Primeval Beast Girdle 原始野獸腰甲（腰部鎧甲，65→70）

### 荊棘議會（+6 → 18）
- Bracers of Natural Order 自然秩序護腕（腕部鎖甲，65→70）
- Cloak of the Verdant Conclave 翠綠會議披風（背部，65→70）
- Direclaw Greaves 恐爪脛甲（腳部鎧甲，65→70）
- Footpads of the Sisterhood 姊妹會足墊（腳部皮甲，65→70）
- Grovemender's Cinch 林地修復者腰帶（腰部鎖甲，65→70）
- Idol of the Wild Court 荒野宮廷神像（聖物，65→70）

### 『夢縛者』奈瑟斯（+4 → 14）
- Bark of the Scale 鱗膚樹皮（飾品，65→72，Scale of the Gods 套裝）
- Boots of Emerald Lightning 翡翠閃電長靴（腳部鎖甲，65→72）
- Lucid Slumber Leggings 清醒沉眠長褲（腿部布甲，65→72）
- Warplate of Burden 重負戰鎧（胸部鎧甲，65→72）

### 荒野之王（+11 → 22）
- Amalgamation Splitter 融合體劈裂者（單手斧，65→70）
- Band of Fallen Ambition 墮落野心之戒（手指，72，更新前等級來源未載、留 null）
- Bracers of Borrowed Power 借力護腕（腕部鎧甲，65→72）
- Bracers of the Unmade King 未成之王護腕（腕部布甲，65→72）
- Cloak of Wild Majesty 荒野威嚴披風（背部，65→72）
- Gloves of Stolen Divinity 竊神手套（手部皮甲，65→72）
- King's Covenant 國王之約（頸部，65→72）
- Mortal King Legguards 凡王腿甲（腿部鎧甲，65→72）
- Mossmane Groverunner 苔鬃林行者（坐騎，物品等級 60）
- Ritualforged Breastplate 儀式鍛造胸甲（胸部鎖甲，65→72）
- Temerabor, Greatsword of Reckoning 泰梅拉博，清算大劍（雙手劍，65→70）

## 坐騎備註

Mossmane Groverunner（暫譯苔鬃林行者）原名 Gray Druid Moose Mount，12/17 首次掉落、12/21 改名並改拾取綁定；60 級＋熟練騎術、帳號通用（ForeverChanges tooltip 未顯示騎術/帳號通用字樣，已在 notes 標明）。掉率來源不一致（約 0.6% 掉落紀錄／0.78% tooltip 估計），未寫死。

## 驗證

- JSON 可解析；總筆數 343，海加爾 229、地深 114。
- v2 原 319 筆逐筆 diff：除上述 2 筆 notes 加註外無差異。
- 新增 24 筆 tooltip 覆蓋 24/24、物品等級 24/24；`stats_new` 留 null（完整數值在 tooltip）。
- 譯名檢查：新增 24 筆暫譯與既有清單無衝突；全檔唯一重複譯名「他方護腕」為 v2 既有 Bracers of Elsewhere 雙歸屬待去重，非本次新增。
- 欄位順序與 v2 schema 一致。
