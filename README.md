# ORPHEUS｜雙人密室逃脫（v3）

兩位受試者在 B2 的兩間觀測室醒來，各自面對一台終端機，只能用對講機交談。備援電力剩下 60 分鐘。
自稱 ECHO 的 AI 說它想幫你們出去；一樓警衛室的老許用老式無線電陪著你們。兩邊的資料各缺一半，你們得決定要相信誰。

畫面是一台 CRT 終端機：檔案樹、終端指令、對講機三個窗格，搭配開機動畫、章節卡、解鎖特效與結局動畫。劇情預先寫好，不需要 AI API 或帳號。

## 啟動

需要 Node.js 22 以上。

```sh
npm ci
npm start
```

開啟 http://localhost:3000。玩家 A 按 `[1]` 建立連線，把六位數房號（或邀請連結）給玩家 B；B 用自己的瀏覽器按 `[2]` 加入。同一個瀏覽器的 cookie 代表同一位玩家，測試時請用兩個瀏覽器或一個無痕視窗。

## 怎麼玩

- 點左側檔案，或在終端輸入 `ls`、`cd`、`cat`。輸入 `help` 看全部指令。
- 每章有一道封條（`/case/*.lock`），打開後直接輸入答案，或用 `unlock <答案>`。
- 第一章的配電盤可以點選開關，或用 `switch AUX` 等指令逐個操作；兩端都要確認。出現故障時，兩人各自輸入 `reset` 可以恢復。
- 第三章的硬碟排序與日期調查可以任選先後；開啟封條後點選要處理的題目，兩人可以各自查看不同題目。
- 卡住就按狀態列的「呼叫老許」或輸入 `radio`，提示會一層一層變具體。
- 點狀態列的「證據」，查看目前可調查的疑點；也可以開啟 `/evidence` 裡的筆記，或用 `submit s1 <答案>` 提交。證據會影響後續操作和結局。
- ECHO 偶爾會私下找你，只有你看得到。照不照做由你決定，結局會揭曉對方做了什麼。
- 如果有人提出 ECHO 的單人或備援出口，另一端必須允許或攔截；提出者在等待時也可以撤回。
- 若 A 刪除了本機鏡像，之後可用兩端的紙本核對卡調查備援，使用 `mirror` 查看恢復方式。
- 遊戲包含 6 章主線、4 個支線、6 次 ECHO 私訊、5 種結局。

## 房間限制

- 房間只存在伺服器記憶體，重新啟動會清空；重新整理網頁會保留房間與角色。
- 第二位玩家加入後開始 60 分鐘電力倒數。歸零會切換警報畫面，但遊戲照常進行。
- 目前僅支援在本機單一伺服器上執行。正式部署前仍需處理 HTTPS、持久儲存與限流。

## 測試

```sh
npm run validate:content   # 內容檢查：id、路徑、提示引用、答案外洩
npm test                   # 單元＋整合測試
npx playwright install chromium
npm run test:e2e           # 兩個瀏覽器透過 UI 玩完整局與 5 種結局（埠 3100）
npm run check              # 全部
```

開發時可設 `ORPHEUS_DEBUG=1`，啟用 `POST /api/rooms/:code/debug`（`jump`、`evidence`、`power`）快速跳章。預設關閉。

若同時執行多組瀏覽器測試，分別設定 `ORPHEUS_E2E_PORT` 和 `ORPHEUS_E2E_OUTPUT_DIR`，避免共用伺服器埠與測試輸出目錄。

## 程式碼位置

- `docs/v3/design.md`：世界觀正典、謎題設計、內容 schema、API 契約。改內容前先看這份。
- `game/content/`：所有劇情資料。`chapters.js`（主線與提示）、`files/`（玩家看得到的文件）、`npc.js`（ECHO、老許、主控台的台詞與聊天反應）、`temptations.js`、`sides.js`、`endings.js`。
- `game/engine.js`、`game/model.js`、`game/view.js`：規則、時間觸發、每個角色能看到的畫面（答案只留在伺服器）。
- `game/store.js`、`routes/`、`realtime/live.js`：房間、HTTP API、WebSocket 推播（斷線時自動改用輪詢）。
- `views/`、`public/js/os/`、`public/css/os.css`：終端機介面與特效、音效。
- `scripts/mock-server.js`：用小型示範內容開發介面。

舊版的引擎、畫面與文件保留在 Git 歷史與 `docs/superpowers/`。
