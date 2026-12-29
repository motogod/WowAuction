# 原創戰士走路循環

以內建 imagegen 編輯原有角色，製作八格、四欄兩列的透明走路圖集，保留原創人物、盔甲、劍盾與漫畫風格。圖集儲存於 `public/equipment/warrior-walk-atlas.png`，原稿保留於 `public/equipment/warrior-original.png`。

網頁以 CSS 離散影格切換播放完整步伐，沒有對整個角色施加上下浮動。循環包含交替腳跟落地、重心轉移、抬膝通過與下一步；陰影保持固定。使用者可暫停；系統偏好減少動態效果時顯示第一格。

## 影格生成提示

Use case: identity-preserve. Asset type: production walk-cycle sprite atlas for a web character equipment panel. Input image is the edit target and exact identity/style reference: preserve this original auburn-haired female warrior, navy bronze armor, teal scarf, sword in her right hand and round shield in her left. Create an EIGHT FRAME front-facing WALK IN PLACE animation sprite sheet, exactly FOUR EQUAL COLUMNS by TWO EQUAL ROWS, ordered left to right top row frames 1-4, bottom row frames 5-8. Landscape atlas with portrait cells, preferably 2048x1536. Every cell contains the SAME full-body warrior at identical scale, head position and horizontal center, whole sword and shield and feet visible, transparent padding in each cell, no overlaps or cropped limbs. Genuinely transparent background, no ground or shadows, no grid lines, labels or text. Frame 1: right heel forward planted, left leg behind. Frame 2: weight lowers onto right foot, left heel rises. Frame 3: right foot planted under hips, left knee clearly raised passing forward. Frame 4: left leg extends forward preparing heel strike. Frame 5: left heel forward planted, right leg behind. Frame 6: weight lowers onto left foot, right heel rises. Frame 7: left foot planted under hips, right knee clearly raised passing forward. Frame 8: right leg extends forward preparing frame 1 heel strike. Strong visible alternating knee bends, raised boots and feet foreshortening, natural opposite arm swing while securely holding weapons, subtle scarf sway. Keep head and torso stable and feet on consistent ground baseline; this is walking, not floating or bouncing an unchanged pose. Clean colored comic ink rendering like input, reduce tiny details for animation consistency. Each pose must be visually distinct yet match perfectly in identity, clothing and anatomy. Exactly 8 poses, regular uniform 4x2 layout.


## 邊緣清理提示

Edit the provided sprite atlas only to clean its transparent edges. Preserve exactly the existing 4 columns by 2 rows, all eight poses, placement, scale, frame alignment, face, armor, sword and shield, and 1448x1086 canvas proportions. Remove all stray red, yellow, green, white and gray glow/noise/fringe artifacts outside the ink outlines, especially the red/white flare running alongside each sword. Replace those areas with true transparent pixels. No aura, magic, spark, glow, smoke, shadow, background, new objects, frame borders, or text. Keep actual sword blade interior metallic gray and armor colors unchanged. Clean antialiased cutout edges only. Do not redraw or move the poses. Output genuinely transparent PNG.

最終圖集尺寸為 1448 × 1086，每格 362 × 543，對應 CSS 的 2:3 比例。循環長度 1.2 秒。TypeScript 檢查通過；配裝頁與圖集 HTTP 回應皆為 200。

## 載入時的黑白手繪版本

`warrior-walk-ink-atlas.png` 以原八格彩色圖集為編輯來源，轉為黑白漫畫筆線、白色人物內部與少量排線，人物外部保留透明。原彩色素材不覆寫。

配裝頁在推薦 API 請求期間以 `aria-busy=true` 切換線稿圖層，成功／失敗／取消後恢復彩色。彩色與線稿圖層持續掛載，使用同一組 1.2 秒影格動畫，切換只改透明度。尊重動畫暫停及減少動態效果；初始未查詢時維持彩色。不強制延長載入時間。


種族／職業擴充：原女戰士八影格完整保留，其餘圖集採四影格走路，男女與彩色／黑白共用一張四列圖集；見 [EQUIPMENT-CHARACTERS.md](EQUIPMENT-CHARACTERS.md)。
