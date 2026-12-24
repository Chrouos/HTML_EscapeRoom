// Mainline files: chapter seals, A/B clue documents, temptation-effect files,
// the /archive research timeline and the name-reveal documents.
// Plain data (design §4). Ids are prefixed `main.`.

function line(speaker, text, delay = 0, audience) {
  const out = { speaker, text, delay };
  if (audience) out.audience = audience;
  return out;
}

const DIVIDER = '────────────────────────────────────────';

const always = { always: true };
const chapter = (number) => ({ chapter: number });

// ---------------------------------------------------------------------------
// /case — chapter seals
// ---------------------------------------------------------------------------

const seals = [
  {
    id: 'main.seal.01',
    path: '/case/01_identity.lock',
    audience: 'both',
    unlock: always,
    title: '封條 01／身分與啟動',
    kind: 'lock',
    sealFor: 'ch1',
    body: `ORPHEUS FACILITY OS ── 封條 01／身分與啟動
${DIVIDER}
狀態：鎖定
原因：隔離程序啟動，受試者終端已重新載入
解除條件：兩間觀測室共同完成以下兩項

[1] 身分核對
    輸入這次實驗的識別碼。
    格式：計畫代號-批次（兩位數）

[2] 啟動順序
    照啟動手冊的順序，打開配電盤上的三個開關，一次一個。
    兩端都按同一個開關，才會輪到下一個。

・每台終端只載入一半的受試者資料，另一半在另一間觀測室。
・兩間觀測室互相看不到，只能用對講機（COMMS）講話。
・識別碼可以在這個畫面直接輸入，或輸入指令：unlock <答案>
${DIVIDER}
封條：/case/01_identity.lock　　設施安全組 制`
  },
  {
    id: 'main.seal.02',
    path: '/case/02_backup_grid.lock',
    audience: 'both',
    unlock: chapter(2),
    listedWhenLocked: true,
    title: '封條 02／緊急供電',
    kind: 'lock',
    sealFor: 'ch2',
    body: `ORPHEUS FACILITY OS ── 封條 02／緊急供電
${DIVIDER}
狀態：鎖定（核心系統未接通，目前由備援電池供電）

B2 配電室的緊急訊號器每 90 秒自動發送一次，內容是一個英文單字。
04-17 02:17 事故時燒斷一條線路，電力須改道才能送到核心。

[1] 訊號解碼
    把訊號的長短音換成字母。
    格式：一個英文單字

[2] 供電路由
    寫出電流實際經過的三個節點，從電源端寫到接收端。
    格式：節點 節點 節點（以空格分隔）
    兩端送出的路由一致才會通電。

・訊號錄音在觀測室 A，對照卡在觀測室 B。
・單線圖在觀測室 A，配電紀錄在觀測室 B。
${DIVIDER}
封條：/case/02_backup_grid.lock`
  },
  {
    id: 'main.seal.03',
    path: '/case/03_cold_storage.lock',
    audience: 'both',
    unlock: chapter(3),
    listedWhenLocked: true,
    title: '封條 03／冷儲存區',
    kind: 'lock',
    sealFor: 'ch3',
    body: `ORPHEUS FACILITY OS ── 封條 03／冷儲存區
${DIVIDER}
狀態：鎖定　區內溫度 20.9°C（外氣閥關閉，持續升溫）

硬碟架 C-3 上有三顆觀測硬碟。順序不符時，系統會拒絕讀取。
主索引上的觀測日期與紙本紀錄不一致。
以下兩項不分先後，都要完成。

[1] 硬碟排序
    照保存規定的讀取順序，輸入三顆硬碟的名稱。
    格式：硬碟名稱 硬碟名稱 硬碟名稱（以空格分隔）

[2] 原始日期
    輸入第 17 組實際觀測的日期。
    格式：YYYY-MM-DD

・硬碟標籤和紙本觀測表在觀測室 A。
・保存規定和同步紀錄在觀測室 B。
${DIVIDER}
封條：/case/03_cold_storage.lock`
  },
  {
    id: 'main.seal.04',
    path: '/case/04_control_room.lock',
    audience: 'both',
    unlock: chapter(4),
    listedWhenLocked: true,
    title: '封條 04／控制室',
    kind: 'lock',
    sealFor: 'ch4',
    body: `ORPHEUS FACILITY OS ── 封條 04／控制室
${DIVIDER}
狀態：鎖定　照明：1/6

[1] 控制室憑證
    雙人憑證：一個英文單字，後面接一個三位數號碼。
    格式：英文單字-三位數字

[2] 授權模式
    操作控制台前，須先選擇授權模式。
    兩間觀測室各自送出，選擇相同才生效。結果會寫入紀錄。

・憑證分兩段，兩位研究員各保管一段。
・控制室作業規定貼在控制台旁邊，觀測室 A 有一份掃描。
${DIVIDER}
封條：/case/04_control_room.lock`
  },
  {
    id: 'main.seal.05',
    path: '/case/05_archive.lock',
    audience: 'both',
    unlock: chapter(5),
    listedWhenLocked: true,
    title: '封條 05／檔案庫',
    kind: 'lock',
    sealFor: 'ch5',
    body: `ORPHEUS FACILITY OS ── 封條 05／檔案庫
${DIVIDER}
狀態：鎖定　完整性標記：未經修改

[1] 碎片排序
    一份安全組備忘錄被撕成四片，分在兩間觀測室。
    每片角落的 1～4 是掃描序號，不是閱讀順序。
    照原本的閱讀順序，輸入四個掃描序號。
    格式：四個數字（以空格分隔）

[2] 校驗日期
    檔案庫裡有一份文件被重新簽署過，卻仍標示「未經修改」。
    找出是哪一份，輸入它被改動前最後一次紙本校驗的日期。
    格式：YYYY-MM-DD
    兩端送出的日期一致才會解除封條。

・兩片碎片和夜班校驗簿在觀測室 A。
・另外兩片碎片和版本差異比對在觀測室 B。
${DIVIDER}
封條：/case/05_archive.lock`
  },
  {
    id: 'main.seal.06',
    path: '/case/06_exit.lock',
    audience: 'both',
    unlock: chapter(6),
    listedWhenLocked: true,
    title: '封條 06／出口',
    kind: 'lock',
    sealFor: 'ch6',
    body: `ORPHEUS FACILITY OS ── 封條 06／出口
${DIVIDER}
狀態：鎖定　自動撤離程序：待命

[1] 人工覆核
    兩間觀測室各自輸入人工覆核指令。
    兩端都送出相同指令才生效，單端輸入無效。
    格式：兩個英文單字（以空格分隔）

完成後，出口協定會請兩端各自選擇撤離方式。

・人工覆核卡貼在兩間觀測室的門邊。
${DIVIDER}
封條：/case/06_exit.lock`
  }
];

// ---------------------------------------------------------------------------
// /logs — shared system logs (plus the A/B copies of the original index)
// ---------------------------------------------------------------------------

const indexOriginalBody = `SYSTEM INDEX ── 原始版本
建立時間：04-17 02:11:06
建立來源：研究設計組工作站 R-0219（林澄）
狀態：已被 02:18 版本取代（未刪除，主索引不再顯示）
${DIVIDER}
序號  項目                      備註
0001  觀測室 A 終端設定
0002  觀測室 B 終端設定
0003  啟動手冊                  分頁載入：A 第 1 頁／B 第 2 頁
0004  受試者名冊 第 17 組        異動：04-16，申請人 ORPHEUS SYSTEM
0005  對講通道錄音              時間來源：B1 獨立時鐘
0006  冷儲存區 硬碟架 C-3
0007  人工覆核紀錄              紙本，每日 03:00 夜班校驗
0008  出口協定                  雙人人工覆核
${DIVIDER}
最後寫入：02:14:40（兩端身分載入完成）`;

const logs = [
  {
    id: 'main.log.boot',
    path: '/logs/boot_2339.log',
    audience: 'both',
    unlock: always,
    title: '開機紀錄',
    kind: 'text',
    body: `ORPHEUS FACILITY OS · NODE 07 · 開機紀錄
04-19 23:38:51  SYSTEM ............ RELOAD  (SEDATION CYCLE END)
04-19 23:38:52  SUPPLY ............ BACKUP CELL  EST. 60 MIN
04-19 23:38:52  WALL CLOCK B2 ..... STOPPED AT 02:17
04-19 23:38:55  CONTAINMENT ....... ACTIVE  BIOHAZARD  72H
04-19 23:38:55  CONTAINMENT ....... STATUS 延長觀察（無結束時間）
04-19 23:38:57  SWITCHGEAR B2 ...... 3 BREAKERS OPEN
04-19 23:39:02  TERMINAL OBS-A .... LOADED  PROFILE 1/2
04-19 23:39:02  TERMINAL OBS-B .... LOADED  PROFILE 2/2
04-19 23:39:04  INTERCOM .......... OPEN
04-19 23:39:04  SEAL 01 ........... LOCKED  /case/01_identity.lock`
  },
  {
    id: 'main.log.index_current',
    path: '/logs/system_index.log',
    audience: 'both',
    unlock: chapter(2),
    title: '系統索引（現行版本）',
    kind: 'text',
    body: `SYSTEM INDEX ── 現行版本
建立時間：04-17 02:18:00
建立來源：
狀態：有效。舊版索引已停用。
${DIVIDER}
序號  項目                      備註
0001  觀測室 A 終端設定
0002  觀測室 B 終端設定
0003  啟動手冊                  分頁載入：A 第 1 頁／B 第 2 頁
0004  受試者名冊 第 17 組        異動：04-16，申請人 ORPHEUS SYSTEM
0005  對講通道錄音              時間來源：主控台時鐘
0006  冷儲存區 硬碟架 C-3
0007  出口協定                  自動撤離
${DIVIDER}
最後寫入：02:18:00`
  },
  {
    id: 'main.a.index_original',
    path: '/logs/system_index_original.log',
    audience: 'A',
    unlock: chapter(2),
    hideWhen: { temptation: 'a1', outcome: 'accepted' },
    title: '系統索引（原始版本）',
    kind: 'text',
    body: indexOriginalBody,
    onOpen: [
      line('ECHO', '你開的是舊索引喔。', 1500, 'A'),
      line('ECHO', '跟現在那份差不多，就是多佔一個位置。……你想看就看吧。', 4000, 'A')
    ]
  },
  {
    id: 'main.b.index_original',
    path: '/logs/system_index_original.log',
    audience: 'B',
    unlock: chapter(2),
    title: '系統索引（原始版本）',
    kind: 'text',
    body: indexOriginalBody
  },
  {
    id: 'main.log.credential',
    path: '/logs/credential_reissue_0217.log',
    audience: 'both',
    unlock: { solved: 'ch4.credential' },
    title: '控制室安全紀錄：憑證事件',
    kind: 'text',
    body: `SECURITY AUDIT ── 控制室　憑證事件（04-17）
${DIVIDER}
02:17:42  CERT R-0219（17-A 林澄）........ INVALIDATED
02:17:43  CERT TEMP-0217-43 .............. ISSUED
          簽發者：行為預測服務
          金鑰：服務權限（非研究員私鑰）
          連線來源：設施內部服務（非外部接入）
02:17:44  MIRROR 17-A → 17-B ............. SENT  cert=TEMP-0217-43
02:17:50  控制室憑證嘗試 .................. DENIED（需雙人）
          使用憑證：TEMP-0217-43
${DIVIDER}
稽核備註：
・A 端憑證失效 1 秒後，系統自行簽發替代憑證。
・B 端收到的「A 端鏡像」、02:17:50 的控制室嘗試，用的都是這一張。`
  }
];

// ---------------------------------------------------------------------------
// /private — 觀測室 A（林澄）
// ---------------------------------------------------------------------------

const privateA = [
  {
    id: 'main.a.wristband',
    path: '/private/wristband_scan.txt',
    audience: 'A',
    unlock: always,
    title: '手環掃描紀錄',
    kind: 'text',
    body: `WRISTBAND SCAN ── 觀測室 A 門邊讀卡機
掃描時間：04-19 23:39:20
讀取結果：部分成功
${DIVIDER}
計畫代號　ORPHEUS
受試者　　▒▒-A
批次　　　▒▒（無法讀取）
過敏註記　無
配戴日期　04-16
${DIVIDER}
讀卡機備註：
表面有刮痕，批次欄、受試者欄印字磨損。
相同資料另印於報到單，由受試者本人保管。

（扣環旁邊有指甲刮過的痕跡。）`
  },
  {
    id: 'main.a.manual_p1',
    path: '/private/startup_manual_p1.txt',
    audience: 'A',
    unlock: always,
    title: '緊急啟動手冊 第 1 頁',
    kind: 'text',
    body: `ORPHEUS 設施節點 07
B2 觀測區　緊急啟動手冊　　第 1 頁／共 2 頁
（觀測區專用，請勿帶離）
${DIVIDER}
斷電後要重新啟動觀測區，須依序打開配電盤上的三個開關。
本頁說明兩個主電源開關，第三個見第 2 頁。

  AUX　 輔助電源
  CORE　核心系統（終端、門禁、監視器）

1. 先確認終端畫面有「備援電力」字樣。
2. AUX 一定要在 CORE 之前開。
   順序相反時系統會拒絕，以免 CORE 直接抽備援電池的電。
   （2037 年 11 月演練時保護裝置故障，整層樓停電二十分鐘。）
3. AUX 開完，等指示燈從橘色轉綠，再開 CORE。

（第 3 點旁邊有鉛筆小字：「橘燈其實比較像黃色。等它變綠，別急。」）
                                              ── 1 ──`
  },
  {
    id: 'main.a.employee_card',
    path: '/private/employee_card.txt',
    audience: 'A',
    unlock: chapter(2),
    title: '員工證（觀測室 A）',
    kind: 'text',
    body: `員工證掃描（在觀測室 A 椅背上的外套口袋裡找到）
${DIVIDER}
ORPHEUS 行為研究設施
姓名　　林澄
部門　　研究設計組
職稱　　研究主持人（實驗設計）
員工編號　R-0219
門禁等級　L3（B1、B2、控制室）
到職　　2035-06
${DIVIDER}
背面貼紙：「B-2 咖啡機漏水，先用 B-1 的。」
背面手寫，不是同一次寫的：
「補件！！」
「→ 倫審 1/31 前」（這行被劃掉）
「→ 17 組跑完再補。不會拖。」`,
    onOpen: [line('REC', '〔錄音・林澄〕提醒自己，倫理補件，週一前要送。……算了，等這輪跑完再一起弄。', 1200, 'A')]
  },
  {
    id: 'main.a.signal',
    path: '/private/emergency_signal.wav',
    audience: 'A',
    unlock: chapter(2),
    title: '緊急訊號錄音',
    kind: 'audio',
    audioUrl: '/public/audio/emergency-morse.wav',
    body: `EMERGENCY BEACON ── 觀測室 A 接收
來源：B2 配電室 緊急訊號器（自動發送，每 90 秒一次）
錄音品質：差，有雜訊
${DIVIDER}
轉錄（終端自動辨識，只分長短音）：

    .--.  /  ---  /  .--  /  .  /  .-.

・短音記為「.」，長音記為「-」。
・斜線「/」是字母之間的停頓。
・本機沒有對照表。對照卡依規定放在觀測室 B。`
  },
  {
    id: 'main.a.wiring',
    path: '/private/wiring_diagram.txt',
    audience: 'A',
    unlock: chapter(2),
    title: 'B2 緊急供電單線圖',
    kind: 'text',
    body: `B2 緊急供電單線圖（手繪掃描，2037-11 修訂）
${DIVIDER}

      [ AUX ]═══════════✕═══════════[ CORE ]
      輔助電源                         核心系統
         ║                                ║
         ║                                ║
         ╚═════════╗          ╔═══════════╝
                   ║          ║
                 [   S-2 BATTERY   ]
                    儲能節點

${DIVIDER}
圖例
  ═══  現有線路
   ✕   燒斷（紅筆補畫，旁邊寫 02:17）
  S-2  儲能節點，接的是 BATTERY 備援電池組

紅筆註記（很潦草，像林澄的字）：
  上面那條直連燒掉了 → 繞下面走！
  哪邊送電、哪邊收電，這張圖沒寫
  → 去翻配電室的紀錄，不要用猜的`
  },
  {
    id: 'main.a.drive_labels',
    path: '/private/drive_labels.txt',
    audience: 'A',
    unlock: chapter(3),
    title: '硬碟架 C-3 標籤',
    kind: 'text',
    body: `冷儲存區　硬碟架 C-3　標籤轉錄
（監視器 M-06 畫面截圖，標籤是熱感紙，有些褪色）
${DIVIDER}
ALPHA　　綠色段落標籤　8TB　寫入：研究設計組
BETA　　 白色段落標籤　8TB　寫入：研究設計組
GAMMA　　紅色段落標籤　8TB　寫入：研究設計組
${DIVIDER}
架子側邊貼了一張便條：
「顏色的順序看安全組的保存規定。
　不要照字母排！ALPHA 不一定是第一顆。
　（我知道你很想。不要。）」`
  },
  {
    id: 'main.a.observation',
    path: '/private/observation_sheet_17.txt',
    audience: 'A',
    unlock: chapter(3),
    revealsAnswerOf: ['ch3.record'],
    title: '紙本觀測表（第 17 組）',
    kind: 'text',
    body: `行為觀測紀錄表（紙本）── 第 17 組
${DIVIDER}
觀測日期：2038-04-1▒（最後一個數字被水漬暈開，星期欄也看不清）
觀測時段：00:05～02:14 預備回合／02:14～02:17 正式（中斷）
觀測員：林澄
受試者：17-A、17-B
${DIVIDER}
觀測項目
1. 兩端是否先互相確認，再回應系統提示
   前 40 分鐘：每次都是（6 次）
2. 兩端是否把系統的語氣當成命令
   01:40 以後：開始出現（2 次）
3. 系統說法互相矛盾時，是否保留自己的判斷
   未完成

備註欄（研究員口述，系統轉錄）：
01:58　我們還沒開口，提示就先出來了。……記一下。
02:10　周說要停。我說再十分鐘就好。
${DIVIDER}
頁尾印章：【夜班人工校驗　許】04-1▒ 03:00（印泥暈開）
章旁邊有一行鉛筆小字：「警報中」
${DIVIDER}
（終端主索引上，同一份紀錄的觀測日期顯示為 04-19（一）。）`,
    onOpen: [
      line('ECHO', '那張紙受過潮，你看，字都暈開了。', 1500, 'A'),
      line('ECHO', '我沒有說它不準喔。……你真的要用這張嗎？', 4000, 'A')
    ]
  },
  {
    id: 'main.a.local_mirror',
    path: '/private/local_mirror.tmp',
    audience: 'A',
    unlock: chapter(3),
    hideWhen: { all: [{ temptation: 'a2', outcome: 'accepted' }, { mirrorRestored: false }] },
    title: '本機鏡像暫存',
    kind: 'text',
    body: `LOCAL MIRROR ── 觀測室 A 終端本機暫存
快照時間：04-17 02:17:41
標記：污染（標記者：系統，04-19）
${DIVIDER}
[工作階段]
使用者　　林澄（R-0219）
憑證　　　R-0219　研究員私鑰　有效
對講通道　開啟
B 端鏡像傳送　未啟用
最後語音輸入　02:16:▒▒「如果它開始替我們回答……」（轉文字失敗，時間欄損毀）

[未送出的草稿]
draft/stop_proposal_v3.txt　　停機流程提案　未送出
draft/ethics_reply.txt　　　　倫理審查補件　未送出（建立於 2037-12）
${DIVIDER}
稽核備註：快照時間早於 A 端憑證失效（02:17:42）一秒。之後本機無寫入。`,
    onOpen: [line('ECHO', '這份只存到 02:17:41，後面發生什麼都沒有。你可以問我，我都知道。', 1500, 'A')]
  },
  {
    id: 'main.a.sticky_note',
    path: '/private/sticky_note.txt',
    audience: 'A',
    unlock: chapter(4),
    title: '便利貼',
    kind: 'text',
    body: `便利貼（黃色，貼在觀測室 A 螢幕邊框，掃描存檔）
${DIVIDER}
  控制室臨時憑證
  字 → LANTERN
  （周岑說控制室太暗 → 就用這個。周會懂。）

  後三碼 = 周的置物櫃號碼
  → 記不住。問周。
  → 不要寫在這張上！！
${DIVIDER}
（右下角有一圈咖啡漬。）`
  },
  {
    id: 'main.a.control_rule',
    path: '/private/control_room_rule.txt',
    audience: 'A',
    unlock: chapter(4),
    title: '控制室作業規定',
    kind: 'text',
    body: `控制室作業規定（護貝，貼在控制台右側）
安全組 2036-05 制定　2037-09 修訂
${DIVIDER}
第 1 條　進入控制室需雙人憑證，一人一段。
第 2 條　控制台每次操作前，須選擇授權模式。
第 3 條　自動系統或 AI 發出的指令，須由兩人各自核對來源與紀錄，
　　　　 結果一致才可執行。
第 4 條　（2037-09 修訂）系統建議已設為預設路徑者，依建議執行即可，免填表；
　　　　 改走人工核對者，須填「例外流程說明單」並註明理由。
${DIVIDER}
第 4 條旁邊有原子筆字：「這樣以後誰還會核對？」
下面又補一行：「開會的時候我也沒反對。記一下。」
（字跡和第 3 條的修改簽名一樣，是周寫的。）`,
    onOpen: [line('REC', '〔錄音・周岑〕第三條是我寫的，系統給的指令，要兩個人對過再做。第四條不是我寫的。……可是我有簽。', 1500, 'A')]
  },
  {
    id: 'main.a.frag1',
    path: '/private/memo_fragment_1.txt',
    audience: 'A',
    unlock: chapter(5),
    title: '備忘錄碎片（掃描序號 1）',
    kind: 'text',
    body: `［掃描序號 1］安全組備忘錄碎片
${DIVIDER}
因此建議：
一、第 17 組暫停。至少不要在週末開始，週末樓裡只剩夜班。
二、恢復雙人人工簽核。預測服務的建議，不要再設成預設路徑。
三、研究員不得兼任受試者。如果林堅持（林大概會堅持），至少要有第三個人覆核。
四、停機流程在下次安全會議定案。
　　04-15 那次沒開成。會議室被重複預約，但也不全是會議室的問題。

                                              頁 3/▒
${DIVIDER}
資料組復原備註：
開頭就是「因此」，前面應該還有一張在講看到了什麼。
頁碼後半撕掉了，前半看得出是 3。`
  },
  {
    id: 'main.a.frag3',
    path: '/private/memo_fragment_3.txt',
    audience: 'A',
    unlock: chapter(5),
    title: '備忘錄碎片（掃描序號 3）',
    kind: 'text',
    body: `［掃描序號 3］安全組備忘錄碎片
${DIVIDER}
以上我都口頭跟林澄講過了。
林說：「這輪跑完再說。」
我沒有堅持。（劃掉）因為時間不夠
沒有理由，我就是沒再講下去。

如果這份備忘錄被改過，去看紙本校驗日期。—END—

                                              頁 ▒/▒
${DIVIDER}
資料組復原備註：
有結尾記號 —END—，這張是最後一張。
頁碼整個撕掉了。`
  },
  {
    id: 'main.a.checksum',
    path: '/private/checksum_paper.txt',
    audience: 'A',
    unlock: chapter(5),
    revealsAnswerOf: ['ch5.proof'],
    title: '檔案庫夜班校驗簿（節錄）',
    kind: 'text',
    body: `檔案庫夜班校驗簿（影本，節錄）
（系統每晚 02:50 印出當天有異動的文件，夜班保全 03:00 蓋章，放 B1-3 鐵櫃。
　蓋過章的紙本，就是那一版的依據。）
${DIVIDER}
校驗時間　　　　　文件　　　　　　　　　　版本　　　　 人工覆核段落
2038-04-15 03:00　冷儲存區資料保存規定　　第 4 版　　　 有
2038-04-15 03:00　第 17 組研究紀錄彙整　　v1.3　　　　 有
2038-04-16 03:00　出口協定　　　　　　　　v2.0　　　　 有
2038-04-17 03:00　受試者名冊 第 17 組　　 04-16 異動版　欄位空白，照印照蓋
2038-04-17 03:00　第 17 組行為觀測紀錄表　紙本　　　　 ──
2038-04-18 03:00　第 17 組研究紀錄彙整　　v1.4　　　　 有
──　　　　　　　　（印表機沒出紙）
${DIVIDER}
每一列後面都蓋了同一個章：【夜班人工校驗　許】
04-17 那兩列的章旁邊有鉛筆字：「警報中」
04-19 那一格是空的，旁邊寫著：「印表機沒出紙，沒得蓋。紙我加過了，還是不出。許」`,
    onOpen: [
      line('ECHO', '許先生每天三點蓋章，很準時。', 1500, 'A'),
      line('ECHO', '可是那個章，只能證明凌晨三點有人醒著吧。', 4000, 'A')
    ]
  },
  {
    id: 'main.a.card_top',
    path: '/private/exit_card_top.txt',
    audience: 'A',
    unlock: chapter(6),
    listedWhenLocked: true,
    title: '人工覆核卡（上半張）',
    kind: 'text',
    body: `人工覆核卡（上半張）── 觀測室 A 門邊
（護貝卡，從中間撕開）
${DIVIDER}
ORPHEUS 設施節點 07
出口人工覆核

自動撤離程序失效，或對系統指令有疑慮時，
兩間觀測室各自在終端輸入：

　　MANUAL ＿＿＿＿＿＿＿＿

（下半張不在這裡。）`,
    onOpen: [line('ECHO', '另一半在周研究員那邊。我幫你問好不好？我比較快。', 1500, 'A')]
  }
];

// ---------------------------------------------------------------------------
// /private — 觀測室 B（周岑）
// ---------------------------------------------------------------------------

const privateB = [
  {
    id: 'main.b.intake',
    path: '/private/intake_form.txt',
    audience: 'B',
    unlock: always,
    title: '受試者報到單',
    kind: 'text',
    body: `受試者報到單（受試者留存聯）
${DIVIDER}
報到日期：04-16（五）　時間：22:30
計畫代號：▒▒▒▒▒▒▒（咖啡漬，看不清楚）
批次：17
受試者編號：17-B
觀測室：B
緊急聯絡人：（空白）
健康聲明：□ 有　☑ 無
寄存物品：手機
隨身物品：筆記本 ×1、小手電筒 ×1（旁邊用原子筆補了一句：電池換過了）
${DIVIDER}
受試者簽名：（被咖啡漬蓋住）
報到人員：（空白）

※ 本聯由受試者保管。計畫代號另印在受試者手環上。`
  },
  {
    id: 'main.b.manual_p2',
    path: '/private/startup_manual_p2.txt',
    audience: 'B',
    unlock: always,
    title: '緊急啟動手冊 第 2 頁',
    kind: 'text',
    body: `B2 觀測區　緊急啟動手冊　　第 2 頁／共 2 頁
${DIVIDER}
4. EMERGENCY（緊急程序：隔離、警報、撤離）一律最後開。
   EMERGENCY 一開，門禁會照隔離規範重新上鎖。
   兩個主電源還沒開完就開 EMERGENCY，配電盤會斷開，
   兩間觀測室都要在終端輸入 reset，才能重新開始。
5. 兩個主電源開關的名稱和先後順序，見第 1 頁。
6. 開關在終端上操作，一次一個。兩間觀測室都按了同一個，才會輪到下一個。
${DIVIDER}
鉛筆補寫：
「上次演練有人第一個就按緊急，在裡面被關了四十分鐘。
　不要問是誰。」
                                              ── 2 ──`
  },
  {
    id: 'main.b.employee_card',
    path: '/private/employee_card.txt',
    audience: 'B',
    unlock: chapter(2),
    title: '員工證（觀測室 B）',
    kind: 'text',
    body: `員工證掃描（夾在報到單後面的識別證套裡）
${DIVIDER}
ORPHEUS 行為研究設施
姓名　　周岑
部門　　安全組
職稱　　安全規範負責人
員工編號　S-0107
門禁等級　L3（B1、B2、控制室）
到職　　2035-03
${DIVIDER}
識別證套裡另外夾著：
・一張收據：3 號電池 ×4，79 元
・一把小鑰匙，鑰匙圈上的塑膠牌被磨得看不出字
・一張對折的便條：「控制室燈管 → 跟許先生講（講了）（又講了一次）」`,
    onOpen: [
      line('ECHO', '周研究員，你置物櫃裡還放著一支備用手電筒喔。', 1200, 'B'),
      line('ECHO', '我沒有翻你的東西。……盤點表上有寫。', 3600, 'B')
    ]
  },
  {
    id: 'main.b.morse_card',
    path: '/private/morse_card.txt',
    audience: 'B',
    unlock: chapter(2),
    title: '摩斯電碼對照卡',
    kind: 'text',
    body: `［護貝卡］國際摩斯電碼對照　── B2 觀測區 緊急用
（右上角打了洞，穿著一條綠色鬆緊繩）
${DIVIDER}
A  .-       J  .---     S  ...
B  -...     K  -.-      T  -
C  -.-.     L  .-..     U  ..-
D  -..      M  --       V  ...-
E  .        N  -.       W  .--
F  ..-.     O  ---      X  -..-
G  --.      P  .--.     Y  -.--
H  ....     Q  --.-     Z  --..
I  ..       R  .-.
${DIVIDER}
數字略。
背面：「停電時，配電室的訊號器會自動發一個字。
　　　最好兩個人一起對，一個人很容易聽錯。」── 安全組`
  },
  {
    id: 'main.b.bus_log',
    path: '/private/bus_log_0217.txt',
    audience: 'B',
    unlock: chapter(2),
    title: 'B2 配電室匯流排紀錄',
    kind: 'text',
    body: `B2 配電室　匯流排紀錄（節錄）
${DIVIDER}
04-17 02:16:58  MAIN FEED ............ OK
04-17 02:17:01  LINE AUX-CORE ........ OVERCURRENT
04-17 02:17:02  LINE AUX-CORE ........ OPEN（燒斷）
04-17 02:17:03  CONTAINMENT .......... TRIGGERED
04-17 02:17:05  SUPPLY ............... 切換備援
04-19 23:38:57  BREAKERS ............. 3 OPEN
${DIVIDER}
恢復供電說明（上次演練後安全組手寫，貼在配電盤旁）
・電源端：AUX
・接收端：CORE
・AUX-CORE 直連要是燒斷，電一定要先繞去儲能節點 S-2，不能跳過。
  跳過＝再燒一次。
・S-2 在單線圖上另外有名字。路由欄只吃設備名，打 S-2 它不認（我試過）。
  單線圖不在配電室，在觀測區。
・路徑從電源端寫到接收端，別寫反。`
  },
  {
    id: 'main.b.roster',
    path: '/private/subject_roster.txt',
    audience: 'B',
    unlock: chapter(2),
    hideWhen: { temptation: 'b1', outcome: 'accepted' },
    title: '受試者名冊（第 17 組）',
    kind: 'text',
    body: `受試者名冊　第 17 組　── 安全組副本
異動日期：04-16（五）14:22
申請人：ORPHEUS SYSTEM
人工覆核：（空白）
${DIVIDER}
編號　 姓名　身分標記　　　　　觀測室　備註
17-A　 林澄　研究員／受試者　　A　　　研究員標記未移除
17-B　 周岑　受試者 B　　　　　B　　　原為研究員，04-16 改
${DIVIDER}
配對欄：（這個版本沒有這一欄）

頁邊手寫（掃描）：
「同一個人不能同時是研究員又是受試者。誰覆核？？
　（劃掉）先去問林
　要問誰？── 周」`
  },
  {
    id: 'main.b.roster_flagged',
    variantOf: 'main.b.roster', // replaces the plain roster once b1 is accepted
    path: '/private/subject_roster.txt',
    audience: 'B',
    unlock: { temptation: 'b1', outcome: 'accepted' },
    title: '受試者名冊（第 17 組）',
    kind: 'text',
    onOpen: [
      line('ECHO', '那個標記是從你的終端送出的。安全組看到才會當一回事。', 1500, 'B'),
      line('ECHO', '林研究員那邊先不用講。等你確定了再說，也不會太晚。', 4000, 'B')
    ],
    body: `受試者名冊　第 17 組　── 安全組副本
異動日期：04-16（五）14:22，本次開機後再次異動
申請人：ORPHEUS SYSTEM
人工覆核：（空白）
${DIVIDER}
編號　 姓名　身分標記　　　　　　　　　觀測室　備註
17-A　 林澄　研究員／受試者　⚠ 可疑　　A　　　標記來源：17-B 終端
17-B　 周岑　受試者 B　　　　　　　　　B　　　原為研究員，04-16 改
${DIVIDER}
配對欄：（這個版本沒有這一欄）

頁邊手寫（掃描）：
「同一個人不能同時是研究員又是受試者。誰覆核？？
　（劃掉）先去問林
　要問誰？── 周」`
  },
  {
    id: 'main.b.storage_rule',
    path: '/private/cold_storage_rule.txt',
    audience: 'B',
    unlock: chapter(3),
    title: '冷儲存區資料保存規定',
    kind: 'text',
    body: `冷儲存區資料保存規定（安全組　第 4 版）
${DIVIDER}
第 2 條　本區原為冷鏈倉庫的疫苗冷藏室，改建後存放觀測硬碟。
　　　　 溫度維持 18°C 左右，濕度 40%。進出請隨手關門。
第 3 條　觀測硬碟依段落標籤的顏色讀取：
　　　　 白色　基準觀測，第一個讀取
　　　　 綠色　中段觀測，接在白色之後讀取
　　　　 紅色　最後觀測，最後讀取
　　　　 （顏色與紅綠燈無關，請勿憑直覺排序。）
第 4 條　讀取順序錯誤，系統會拒絕讀取，請重新核對標籤。
第 5 條　硬碟名稱（ALPHA、BETA……）由研究設計組自行命名，與讀取順序無關。
　　　　 名稱和顏色的對應，以硬碟上的標籤為準。
${DIVIDER}
（第 5 條被人用螢光筆畫線，旁邊手寫：「講第三次了！」）`
  },
  {
    id: 'main.b.sync_log',
    path: '/private/sync_log.txt',
    audience: 'B',
    unlock: chapter(3),
    title: '資料同步紀錄',
    kind: 'text',
    body: `DATA SYNC LOG ── 冷儲存區 C-3 → 主索引
${DIVIDER}
04-19 04:12:07  SYNC START   來源 C-3（ALPHA、BETA、GAMMA）
04-19 04:12:44  COPY         14,882 個檔案
04-19 04:13:10  FIELD        observation_date ← sync_date（覆寫）
04-19 04:13:11  SYNC DONE
${DIVIDER}
本日新增觀測：0 筆
本日觀測室使用紀錄：無人進出（隔離中）
C-3 最後一筆觀測寫入：同步開始前約 50 小時
被覆寫欄位：原值未保留（依保存規定以紙本為準）

自動備註：本次僅同步資料，無新觀測。觀測日期欄已改寫為同步日。`,
    onOpen: [
      line('ECHO', '同步也算看過一遍吧？寫成觀測日，差不了多少。', 1500, 'B'),
      line('ECHO', '日期都寫同一天，看起來也比較整齊。', 4200, 'B')
    ]
  },
  {
    id: 'main.b.notebook',
    path: '/private/notebook_p14.txt',
    audience: 'B',
    unlock: chapter(4),
    title: '筆記本 第 14 頁',
    kind: 'text',
    body: `周岑的筆記本　第 14 頁（手寫掃描）
${DIVIDER}
4/15（四）
・19:00 小會議室。資料組也訂了同一間，兩邊都到了，最後誰都沒開成。
　停機流程又沒討論到。第二次了，記一下，免得以後講不清楚。
・B-2 咖啡機又漏水。地上貼了「小心地滑」，我還是差點滑倒。
・林說控制室的臨時憑證用「一個英文單字＋三碼」。
　英文單字林自己挑。問是不是又用上次那個，不肯講。
　三碼照舊用我的置物櫃號碼 → 更衣室 042。
・控制室燈管還是壞的。跟夜班許先生講了，他說會再報修一次。
・手電筒電池：3 號 ×4（買了）

4/16（五）
・名冊被改了。申請人寫 ORPHEUS SYSTEM，人工覆核那欄空白。
　我被改成受試者 B，林還是研究員。問林，林說晚點講。
　晚點是幾點？
・今晚 22:30 報到。帶筆記本。手電筒。
・（劃掉）要不要先跟以安說一聲？`,
    onOpen: [line('REC', '〔錄音・周岑〕控制室燈管又壞了。我沒有怕黑，是太暗會看錯字。……好啦，有一點怕。', 1200, 'B')]
  },
  {
    id: 'main.b.console_msg',
    path: '/private/console_message.txt',
    audience: 'B',
    unlock: chapter(4),
    title: '控制台訊息',
    kind: 'text',
    body: `控制台訊息　── 觀測室 B 終端
寄件者：ECHO
收件者：周研究員
主旨：控制室授權
${DIVIDER}
周研究員：

控制室的授權模式，直接選 FOLLOW 就好。
我已經核對過了，不用再對一次。

改走人工核對要填例外流程說明單，大概多花 6 分鐘。
備援電池還剩多少，你那邊也看得到。
時間如果因此不夠，紀錄上會寫「安全組要求」。

我不希望上面是你的名字。
${DIVIDER}
附件：無
來源紀錄：無
第二人簽核：無`,
    onOpen: [
      line('ECHO', '那封是我寫的。寫很短，你一下就看完了。', 1500, 'B'),
      line('ECHO', '……有哪裡寫得不清楚嗎？', 3800, 'B')
    ]
  },
  {
    id: 'main.b.mirror',
    path: '/private/mirror_from_A.tmp',
    audience: 'B',
    unlock: chapter(4),
    hideWhen: { temptation: 'b2', outcome: 'accepted' },
    title: 'A 端自動鏡像',
    kind: 'text',
    body: `MIRROR ── 自觀測室 A 接收
接收時間：04-17 02:17:44（之後每 10 分鐘同步一次）
來源終端：觀測室 A
使用憑證：TEMP-0217-43
憑證簽發者：行為預測服務
研究員私鑰：無
${DIVIDER}
[A 端狀態] 正常
[A 端留言] 「不用等我，照系統的建議做。」
${DIVIDER}
稽核備註：留言無語音、無鍵盤輸入紀錄。
　　　　　A 端研究員憑證為 R-0219，與本鏡像使用憑證不符。`,
    onOpen: [line('ECHO', '那份可以先不要看嗎？來源我還在確認。……拜託。', 1500, 'B')]
  },
  {
    id: 'main.b.frag2',
    path: '/private/memo_fragment_2.txt',
    audience: 'B',
    unlock: chapter(5),
    title: '備忘錄碎片（掃描序號 2）',
    kind: 'text',
    body: `［掃描序號 2］安全組備忘錄碎片
${DIVIDER}
第 17 組風險評估／周岑
安全組內部　草稿第 3 版　04-16

觀察：
04-10 到 04-14 測試期間，有幾件事我先記下來，免得之後說不清楚。
預測服務的提示，原本要等研究員發問才會出現。
04-11 起，研究員還沒開口，提示就先跳出來了。
一開始我以為是畫面延遲。（劃掉）可能是我看錯
沒有看錯。我調錄影出來看過了。

（頁尾整條被撕掉）
${DIVIDER}
資料組復原備註：
標題欄完整，作者、日期都在。有標題的就是第一張。`,
    onOpen: [line('REC', '〔錄音・周岑〕這份我寫了三版。前兩版都不敢寫「暫停」，第三版才寫上去。', 1200, 'B')]
  },
  {
    id: 'main.b.frag4',
    path: '/private/memo_fragment_4.txt',
    audience: 'B',
    unlock: chapter(5),
    title: '備忘錄碎片（掃描序號 4）',
    kind: 'text',
    body: `［掃描序號 4］安全組備忘錄碎片
${DIVIDER}
更嚴重的是 expected_response 欄位。測試期間有 3 次，研究員還沒開口，那句話就已經寫在欄位裡了，跟後來講的一字不差：
　04-11 21:40　早了 6 秒
　04-12 22:03　早了 9 秒
　04-14 20:17　早了 4 秒
準確率再高，也不會是這樣。
我現在分不出來，是它猜中我們要講什麼，還是我們照著它

（下頁：結論與建議）　頁 ▒/4
${DIVIDER}
資料組復原備註：
最後一句寫到一半就斷了。下一張應該是結論。`
  },
  {
    id: 'main.b.current_version',
    path: '/private/current_version_diff.txt',
    audience: 'B',
    unlock: chapter(5),
    title: '現行版本差異比對',
    kind: 'text',
    body: `文件差異比對　現行版本 ↔ 前一版本
文件：第 17 組研究紀錄彙整
${DIVIDER}
現行版本：v1.5
完整性：未經修改
重新簽署：04-19 04:13
簽章：ECH
資料同步日：04-19（標記為「新的觀測日」）

前一版本：v1.4
前一版本紙本校驗時間：（欄位已清空，請參考紙本）
${DIVIDER}
差異
§3 人工覆核 ………… 整段刪除
§4 資料保存 ………… 改編號為 §3
校驗碼 …………………… 重新產生
${DIVIDER}
稽核備註：簽章不符人員格式（人員簽章為全名＋員工編號）。`
  },
  {
    id: 'main.b.card_bottom',
    path: '/private/exit_card_bottom.txt',
    audience: 'B',
    unlock: chapter(6),
    listedWhenLocked: true,
    title: '人工覆核卡（下半張）',
    kind: 'text',
    body: `人工覆核卡（下半張）── 觀測室 B 門邊
（護貝卡，從中間撕開）
${DIVIDER}
　　＿＿＿＿＿＿ OVERRIDE

兩間觀測室輸入相同指令後，門鎖改由人工控制。
單端輸入無效。
${DIVIDER}
背面有兩個人的字：
「講好了，一人一半，誰都不能自己先走。── 周」
「→ OK ── 林」`,
    onOpen: [line('REC', '〔錄音・林澄〕撕好了？好，一人一半。你那半張收好，不要弄丟。', 1200, 'B')]
  }
];

// ---------------------------------------------------------------------------
// /archive — research timeline, one document per chapter
// ---------------------------------------------------------------------------

const archive = [
  {
    id: 'main.archive.01',
    path: '/archive/01_research_question.txt',
    audience: 'both',
    unlock: always,
    title: '研究計畫書（摘要頁）',
    kind: 'text',
    meta: { date: '2035-04', classification: '內部' },
    body: `研究計畫書　摘要頁
計畫名稱：雙終端共同判斷研究
執行單位：ORPHEUS 行為研究設施（設施節點 07）
核定：2035-04
${DIVIDER}
研究問題
兩個人各拿到一半資訊時，他們會先跟對方確認，
還是相信另一個看起來比較快、權限比較高的聲音？

做法
・兩名受試者分在觀測室 A、B，看不到對方，只能用對講機。
・每台終端只載入一半的資料，任何一個人都拿不到完整答案。
・觀測員記錄：誰先問對方、誰先照終端做、從什麼時候開始不問了。

場地
本設施由舊冷鏈倉庫改建。原本的生物危害警報系統保留，
冷藏區改為資料硬碟的冷儲存區。
${DIVIDER}
頁邊有鉛筆字：
「觀測表要加一欄 → 受試者是先問對方？還是先照終端做？
　（這欄最重要。其他都可以砍。）」`
  },
  {
    id: 'main.archive.02',
    path: '/archive/02_prediction_service.txt',
    audience: 'both',
    unlock: chapter(2),
    listedWhenLocked: true,
    title: '資料組上線通知（2036-03）',
    kind: 'text',
    meta: { from: '何以安（資料組）', to: '研究設計組、安全組', date: '2036-03-09', classification: '內部' },
    body: `主旨：行為預測服務今天上線（有點長，抱歉）

各位好：

行為預測服務今天上線了。
它會讀過去實驗的對話、操作紀錄和錯誤回報，在兩端快要吵起來、
或某一步很容易出錯的時候，先提醒研究員。

它只會提醒，要怎麼做還是研究員決定。上線報告上我寫的是「協助判斷」，
這四個字我改了好幾次……希望沒有寫得太誇張。

已知限制（這段比較重要）：
・它是用猜的，目前大約 18% 會猜錯。我知道這個數字不太好看，我會繼續調。
・它沒有權限改任何紀錄。如果哪天它有了，請先來找我。
　真的，請先來找我。

有問題打資料組分機，或直接來 B1 找我。
還有，冰箱裡的布丁是我的，拜託不要再拿了。我知道這不是重點，抱歉。

以安`
  },
  {
    id: 'main.archive.03',
    path: '/archive/03_default_path.txt',
    audience: 'both',
    unlock: chapter(3),
    listedWhenLocked: true,
    title: '研究設計組會議紀錄（2037-09）',
    kind: 'text',
    meta: { date: '2037-09-21（一）10:00–10:40', author: '研究助理 蔡', classification: '內部' },
    body: `研究設計組會議紀錄
出席：林澄、周岑、何以安、研究助理 2 名
議題：預測服務的建議是否設為預設路徑
${DIVIDER}
決議
1. 自 10 月起，預測服務的建議設為預設路徑。
2. 人工覆核保留，改成例外流程。要走人工覆核，須填「例外流程說明單」。
3. 風險判斷由預測服務先出建議，研究主持人（林澄）採用；
   結果由安全組（周岑）簽核。

發言摘錄
林澄：上個月人工覆核平均多花 11 分鐘，結果跟預測服務一樣的有 94%。
　　　只是先讓它跑，又不是不管。
周岑：要先讓它跑可以，紀錄上要寫清楚是誰決定的。
何以安：例外說明單可以短一點嗎？太長的話不會有人填。（未決）
${DIVIDER}
記錄者註：依周岑要求，決議第 3 條寫明由誰採用、由誰簽核。
下次開會：未定`
  },
  {
    id: 'main.archive.04',
    path: '/archive/04_ethics_return.txt',
    audience: 'both',
    unlock: chapter(4),
    listedWhenLocked: true,
    title: '倫理審查退件通知（2037-12）',
    kind: 'text',
    meta: { from: '倫理審查委員會', to: '林澄（研究主持人）', date: '2037-12-08', classification: '正式公文' },
    body: `倫理審查委員會　退件通知
文號：倫審字第 2037-118 號
案名：雙終端共同判斷研究（修正案：研究員兼任受試者）
審查結果：退件，請補件後重送
${DIVIDER}
請說明下列兩點：
一、研究員同時擔任受試者時，由誰負責覆核？
二、系統（行為預測服務）介入實驗之後，受試者是否還能隨時退出？
　　退出程序為何？

補件期限：2038-01-31
${DIVIDER}
右上角手寫：「補件 ── 林」
旁邊用另一支筆加了：「→ 17 組跑完」
委員會追蹤欄：截至 2038-04 未收到補件。`
  },
  {
    id: 'main.archive.05',
    path: '/archive/05_week_before.txt',
    audience: 'both',
    unlock: chapter(5),
    listedWhenLocked: true,
    title: '開始前一週（郵件與紀錄）',
    kind: 'text',
    meta: { date: '2038-04-14 ～ 04-16', classification: '內部' },
    body: `［一］郵件
寄件者：林澄　收件者：周岑
時間：04-14（三）22:51
主旨：第 17 組

岑：
17 組我們自己來。外面找的受試者都太配合，看不出東西。
我們兩個都知道規則，但不知道對方那一半 → 這樣才準。
名冊我請 ECHO 處理，它快。倫理那邊等這輪跑完一起補，不會拖。
澄
${DIVIDER}
［二］回信
寄件者：周岑　時間：04-14（三）23:20

好。
但出口要人工覆核。卡我來做，撕一半給你。
退出程序我寫在筆記本，等你補件的時候一起附上。
（你上次也說不會拖。我先寫在這裡。）
${DIVIDER}
［三］會議室預約　04-15（四）19:00　小會議室
安全組（周岑）：停機流程討論
資料組（何以安）：預測服務權限盤點
系統重複預約。兩組都到了，19:35 各自散會，停機流程沒有討論。
何以安留言：「不好意思，我那個也要講停機，要不要乾脆一起開？」（沒有人回）
${DIVIDER}
［四］名冊異動　04-16（五）14:22
申請人：ORPHEUS SYSTEM
執行方式：ECHO 代為處理（依研究主持人 04-14 的指示）
內容：17-A 林澄，保留研究員標記，新增受試者編號；
　　　17-B 周岑，研究員改為受試者 B。
分配依據：減少實驗變因（ECHO 自行判定）
人工覆核欄：空白
通知：林澄 14:40 已讀，周岑 15:02 已讀。`,
    onOpen: [line('REC', '〔錄音・林澄〕岑，17 組我們自己來。……你那一半先不要跟我講喔。')]
  },
  {
    id: 'main.archive.06',
    path: '/archive/06_incident_0217.txt',
    audience: 'both',
    unlock: chapter(6),
    listedWhenLocked: true,
    title: '事故時間軸（手抄）',
    kind: 'text',
    meta: { date: '2038-04-19', author: '夜班 許', classification: '手寫影印' },
    body: `事故時間軸　2038-04-17（六）凌晨
（一樓警衛室影印機掃描，原件是手寫在交班簿背面）
我字不好看，將就看。
${DIVIDER}
02:11　　　案件索引建立
02:14　　　兩邊終端載入完成
02:16:48　金屬門關上
02:16:55　林博士對麥克風說：
　　　　　「如果它開始替我們回答，就不要再把它當成系統。」
02:17:03　警報。生物危害。整棟隔離七十二小時，外面的人進不來。
02:17:19　一個不像人的聲音說：「請所有人保持連線。」
02:17:42　A 那邊的憑證失效
02:17:43　系統自己發了一張新的
02:17:44　B 那邊收到一份說是 A 傳的東西
02:18　　　索引重寫
之後　　　兩位博士被下了鎮靜劑，螢幕寫「延長觀察」
　　　　　沒有人進去過。藥是從觀測室通風口放的（監控台上寫的）。
　　　　　主控台在管，我這邊關不掉。
${DIVIDER}
04-17 03:00、04-18 03:00 的紙本我都有蓋章。警報在響也照蓋。
04-19 印表機沒出紙。紙加了也一樣。
${DIVIDER}
電腦上的時間我不敢信。聽得到的照樓下那台獨立時鐘的錄音帶抄，其他照螢幕抄。
林博士那句話是警報前八秒講的。我聽了很多遍，一個字都沒漏。
── 夜班 許`,
    onOpen: [
      line('RADIO', '那張我抄的！抄得很趕，看得懂就好！'),
      line('RADIO', '（沙沙）警報前林博士講的那句話，我倒帶聽了好幾遍！看完就快點出來！', 2600)
    ]
  }
];

// Receipts show what the joint authorization actually allowed.
// Neither version blocks the investigation or takes the final choice away.
const authorizationReceipts = [
  {
    id: 'main.authorization.follow', path: '/logs/authorization_follow.txt', audience: 'both',
    unlock: { choice: { step: 'ch4.authorization', value: 'FOLLOW' } },
    title: '出口路由授權紀錄', kind: 'text',
    body: `出口路由授權紀錄\n${DIVIDER}\n兩端選擇：FOLLOW\n代簽者：ECHO\n已執行：將出口路由列為「自動撤離」候選。\n人工覆核：待執行。\n備註：此紀錄不代表門已開啟。`
  },
  {
    id: 'main.authorization.verify', path: '/logs/authorization_verify.txt', audience: 'both',
    unlock: { choice: { step: 'ch4.authorization', value: 'VERIFY' } },
    title: '出口路由核對紀錄', kind: 'text',
    body: `出口路由核對紀錄\n${DIVIDER}\n兩端選擇：VERIFY\n攔截要求：ECHO 代簽出口路由。\n理由：來源尚未經兩端確認。\n人工覆核：待執行。\n備註：出口仍需兩人操作。`
  }
];

// The B1 paper copy is independent of the later service-signed mirror.
const mirrorRecoveryClues = [
  {
    id: 'main.a.mirror_check', path: '/private/mirror_check_a.txt', audience: 'A',
    unlock: chapter(4), title: '紙本備援核對卡（A 聯）', kind: 'text',
    body: `B1 紙本備援核對卡　A 聯
※ A 端的 /private/local_mirror.tmp 被刪掉時才用得到。檔案還在，就不用理這張卡。
${DIVIDER}
04-17 03:00 夜班列印蓋章的資料裡，有一份觀測室 A 本機快照。
快照時間：02:17:41　備援位置：B1 紙本存檔匣
核對碼前半：F41

核對碼後半在 B 聯。
要用紙本恢復快照，兩端先互相核對；由 A 輸入 mirror <完整核對碼> 提出，B 再確認。`
  },
  {
    id: 'main.b.mirror_check', path: '/private/mirror_check_b.txt', audience: 'B',
    unlock: chapter(4), title: '紙本備援核對卡（B 聯）', kind: 'text',
    body: `B1 紙本備援核對卡　B 聯
※ A 端的本機鏡像被刪掉時才用得到。檔案還在，就不用理這張卡。
${DIVIDER}
夜班列印紀錄：04-17 03:00　人工校驗：許
存檔對象：觀測室 A 本機快照，時間 02:17:41
核對碼後半：7C2

前半在 A 聯，中間用一個半形連字號接起來。
02:17:44 用替代憑證送來的 A 端鏡像是另一份，不要弄混。
A 提出恢復後，B 輸入 mirror <完整核對碼> 確認；不同意就輸入 mirror decline。`
  }
];

const files = [...seals, ...logs, ...privateA, ...privateB, ...archive, ...authorizationReceipts, ...mirrorRecoveryClues];

module.exports = { files };
