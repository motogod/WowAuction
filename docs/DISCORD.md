# Discord 帳號綁定與 Bot 私訊提醒

已實作：通知鈴鐺選單中的「綁定我的 Discord」、OAuth 帳號授權、加入通知專用伺服器、確認私訊、到價提醒私訊、解除綁定與持久化發送佇列。不新增本站帳號／密碼或登入登出介面。

## 1. 你要在 Discord 做的設定

1. 開啟 https://discord.com/developers/applications ，New Application，名稱可用「魔獸世界永恆拍賣行」。
2. General Information：複製 **Application ID**，填入 `DISCORD_CLIENT_ID`。
3. OAuth2：複製／Reset **Client Secret**，填入 `DISCORD_CLIENT_SECRET`。在 Redirects 新增並儲存：
   ```text
   http://localhost:3000/api/discord/callback
   ```
4. Bot：取得 **Bot Token**（必要時 Reset Token），填入 `DISCORD_BOT_TOKEN`。不是 Public Key，也不是 OAuth Client Secret。只發私訊，不需開啟 Message Content、Server Members、Presence 等 Privileged Gateway Intents；也不需要常駐 Gateway 連線。
5. 用你的 Discord 帳號建立通知專用伺服器，例如「永恆拍賣行通知」。使用者授權時會加入這個伺服器，提醒內容仍由 Bot **私訊**，不貼到公開頻道。
6. Discord 使用者設定 → 進階 → 開啟開發者模式；右鍵該伺服器 → 複製伺服器 ID，填入 `DISCORD_GUILD_ID`。
7. 將**同一個應用程式**的 Bot 邀入通知伺服器：Developer Portal 的 Installation／OAuth2 URL Generator 選 **Guild Install**、scope **bot**，Bot Permission **Create Instant Invite（建立邀請）**。不需要 Administrator。可用下列 URL，將 YOUR_CLIENT_ID 改成 Application ID：
   ```text
   https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot&permissions=1
   ```
   由你選擇上述通知伺服器並授權。檢查 Bot 的角色及頻道覆寫，確保能建立邀請。
8. OAuth2 的 `identify guilds.join` 是網站程式自己請求的使用者授權範圍，不需要另外手動輸入在 URL Generator。使用者會在 Discord 授權畫面看到加入伺服器的權限。

`identify` 只讀取帳號基本資料，不要求 email；`guilds.join` 用於加入你指定的通知伺服器。Client ID、Secret、Bot Token 必須來自同一個應用程式。

## 2. 本機環境設定

`.env.local` 已新增欄位，填入以下資料；請勿把 Secret 或 Token 貼到對話或提交公開儲存庫：

```dotenv
APP_URL=http://localhost:3000
DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
DISCORD_BOT_TOKEN=
DISCORD_GUILD_ID=
```

回呼網址固定由 `APP_URL` 加上 `/api/discord/callback` 組成，需與 Portal 完全一致。測試請使用 `http://localhost:3000`，不要一會使用 localhost、一會使用 127.0.0.1；Cookie 與 Origin 是不同的。

填好後：

```sh
npm run db:setup:discord
npm run dev
```

若開發伺服器已在執行，先重啟以載入環境變數。不需要新增套件。部署其他電腦若已有原本資料庫，要執行 `npm run db:setup:discord`（全新資料庫仍先用 `npm run db:setup`），並在該機環境檔設定憑證。

## 3. 使用者操作與驗收

1. 右上角鈴鐺 → Discord 提醒 →「綁定我的 Discord」。未設定憑證時按鈕停用。
2. 前往 Discord 授權，確認帳號並同意加入通知伺服器。
3. 回到網站出現綁定成功訊息；Discord 會收到一封確認私訊。只有確認私訊成功才記錄為可發送狀態。
4. 設定商品到價提醒。綁定適用於此瀏覽器所有已同步的提醒，不必逐項重設；綁定前已觸發的通知不會補發。
5. 行情同步後，新的到價事件會同時記入站內通知與 Discord 佇列。關閉網頁後，只要伺服器與行情排程正常運行，仍會送出。
6. 不想收到：網站鈴鐺 → 解除綁定。保留追蹤與站內提醒；尚未送出的 Discord 訊息會取消。也可在 Discord 封鎖 Bot／關閉私訊；系統收到拒收回應後會暫停此綁定。離開伺服器不視為正式解除本站綁定，建議用網站按鈕解除。

Discord 私訊仍受使用者隱私與 Discord 防濫用限制影響。若顯示無法傳送私訊：在通知伺服器的隱私設定允許成員私訊，確認沒有封鎖 Bot，再重新綁定。開啟成員審核的伺服器可能還需使用者完成審核。

## 4. 發送與排程

- 現有 `npm run sync` 在完成行情發布／提醒判斷後會發送 Discord 佇列，現有每 20 分鐘排程會自動包含這一步，無須額外啟動 Bot 程序。
- 網頁讀取提醒後也會以 Next.js `after()` 背景處理少量待發訊息，不阻塞頁面回應。
- 僅要處理佇列、不抓新行情時可執行 `npm run discord:deliver`。這是**真實發送**，不是預覽通知。
- 大量待發或暫時失敗的項目會保留在資料庫，後續同步／網頁讀取／上述指令再處理。429 依 Discord 回覆時間暫停；暫時失敗最多嘗試 8 次。
- 使用者取消或修改提醒後，不發送舊條件的待發訊息；解除綁定會移除待發訊息。已交給 Discord 的訊息無法收回。
- 站內清單的 3 筆保留限制不影響發送佇列。已發送或失敗的佇列紀錄保留 7 天，由發送程序清理。
- Bot 在 Discord 顯示離線仍可正常以 REST API 發送私訊，並不需要連線 Gateway。

## 5. 資料與跨裝置界線

目前綁定對象是此瀏覽器的匿名提醒識別，不建立本站登入系統。關閉／重開網頁會保留；清除網站 Cookie 後需重新綁定。相同 Discord 帳號可以在其他裝置綁定，但**尚未同步跨裝置追蹤與提醒設定**；各裝置管理自己的提醒。每個瀏覽器解除綁定只解除自己的連線。

資料庫只保存 Discord 帳號 ID、顯示名稱、私訊頻道 ID、授權時的顯示語言與發送狀態；使用者 OAuth access token 在取得帳號／加入伺服器後立即撤銷，不保存 access token／refresh token。Bot Token 和 Client Secret 只放系統環境變數。

OAuth state 有效 10 分鐘、綁定發起瀏覽器、單次使用；綁定／解除只接受同源請求。匿名 Cookie 使用 HttpOnly、SameSite=Lax（以接收 Discord 的頂層回呼），HTTPS 環境加上 Secure。

## 6. 未來上線

改 `APP_URL=https://你的正式網域`，並在 Portal 新增對應 `https://你的正式網域/api/discord/callback`。不要將 localhost 連結當成正式通知連結。通知連結會帶上該商品原本的地區、伺服器類型、陣營與商品搜尋字串。

官方依據：
- https://discord.com/developers/docs/topics/oauth2
- https://discord.com/developers/docs/resources/guild#add-guild-member
- https://discord.com/developers/docs/resources/user#create-dm
- https://discord.com/developers/docs/resources/message#create-message
