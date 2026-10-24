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
    title: '封條 01／身份與啟動',
    kind: 'lock',
    sealFor: 'ch1',
    body: `ORPHEUS FACILITY OS ── 封條 01／身份與啟動
${DIVIDER}
狀態：鎖定
原因：隔離程序啟動後，受試者終端重新載入
解除：兩間觀測室共同完成下列兩項

[1] 身份核對
    輸入這次實驗的識別碼。
    格式：計畫代號-批次（兩位數）

[2] 啟動順序
    依啟動手冊，輸入三個開關的開啟順序。
    格式：開關 開關 開關（以空格分隔）

・每台終端只載入一半的受試者資料，另一半在另一間觀測室。
・兩間觀測室看不到對方，只能用對講機（COMMS）交談。
・在此畫面直接輸入答案，或使用指令：unlock <答案>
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

B2 配電室的緊急訊號器每 90 秒發一次訊號，內容是一個英文字。
02:17 那次事故燒斷了一條線，電要改走別的路才送得到核心。

[1] 訊號解碼
    把訊號的長短音換成字母。
    格式：一個英文單字

[2] 供電路由
    寫出電流實際經過的三個節點，從電源端寫到接收端。
    格式：節點 節點 節點（以空格分隔）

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

硬碟架 C-3 上有三顆觀測硬碟。讀取順序錯了，整架會鎖十分鐘。
主索引上的觀測日期，和紙本紀錄對不起來。

[1] 硬碟排序
    依保存規定的讀取順序，輸入三顆硬碟的名稱。
    格式：硬碟名稱 硬碟名稱 硬碟名稱（以空格分隔）

[2] 原始日期
    輸入第 17 組實際做觀測的那一天。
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
    雙人憑證：一個英文字，接一個三位數號碼。
    格式：英文單字-三位數字

[2] 授權模式
    控制台要求為接下來的操作選一種授權模式。
    兩間觀測室要各自送出，選擇相同才會生效，並寫入紀錄。
    兩種模式都能繼續往下走。

・憑證的兩段分別由兩位研究員保管。
・控制室的作業規定貼在控制台旁邊，有一份掃描在觀測室 A。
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
    每片角落有資料組掃描時編的序號（1～4），掃描順序是亂的。
    依原本的閱讀順序，輸入四個掃描序號。
    格式：四個數字（以空格分隔）

[2] 校驗日期
    檔案庫裡有一份文件被重新簽署過，卻還標示「未經修改」。
    找出是哪一份，輸入它被改掉之前最後一次紙本校驗的日期。
    格式：YYYY-MM-DD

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
    兩間觀測室各自輸入同一組人工覆核指令。
    兩端都送出相同指令才會生效，任一端單獨輸入無效。
    格式：兩個英文單字（以空格分隔）

完成後，出口協定會要求兩端各自選擇撤離方式。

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
狀態：已被 02:18 版本取代（未刪除，只是不再顯示於主索引）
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
04-19 23:39:04  SEAL 01 ........... LOCKED  /case/01_identity.lock

# 隔離狀態原訂 72 小時。「延長觀察」沒有填結束時間。`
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
    onOpen: [line('ECHO', '那份是舊索引，跟現行版本幾乎一樣。舊的東西很佔位置。', 1500, 'A')]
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
02:17:44  MIRROR 17-A → 17-B ............. SENT  cert=TEMP-0217-43
02:17:50  控制室憑證嘗試 .................. DENIED（需雙人）
          使用憑證：TEMP-0217-43
${DIVIDER}
稽核備註：
A 端憑證失效後一秒，系統自己發了一張替代憑證給 A 端。
B 端在 02:17:44 收到的「A 端鏡像」，用的就是這張替代憑證。
02:17:50 有人用同一張替代憑證試著開控制室，被雙人規定擋下。`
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
手環表面有刮痕，批次欄和受試者欄的熱感印字被磨掉了。
同一批次的報到單會印相同資料，報到單在受試者本人手上。

（手環是白色的，扣環旁邊有一道指甲刮過的痕跡。）`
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
斷電後重新啟動觀測區，配電盤上有三個開關。
本頁說明兩個主電源開關，第三個開關見第 2 頁。

  AUX　 輔助電源
  CORE　核心系統（終端、門禁、監視器）

1. 先確認終端畫面有「備援供電中」字樣。
2. AUX 一定要在 CORE 之前開。
   反過來的話，CORE 會從主線抓電，備援電池幾秒內就被抽乾。
   2037 年 11 月演練時發生過一次，整層樓黑了二十分鐘。
3. AUX 開完，等指示燈從橘色轉綠，再開 CORE。

第三個開關什麼時候開、要注意什麼，見第 2 頁。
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
背面手寫：「補件！！」
（字寫得很用力，筆尖把護貝膜劃破了一小道。）`,
    onOpen: [line('REC', '〔錄音・林澄〕提醒自己：倫理補件，週一前送出去。……算了，等這輪跑完再一起處理。', 1200, 'A')]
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
・斜線「/」是字母和字母之間比較長的停頓。
・自動辨識沒有附對照表。
  對照表是一張護貝卡，規定放在觀測室 B。`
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

紅筆註記：
  上面那條直連燒掉了，要繞下面走。
  哪一邊送電、哪一邊收電，這張圖看不出來，看配電室的紀錄。`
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
架子側邊另外貼了一張便條：
「標籤顏色代表什麼順序，照安全組的保存規定。
　不要用名字猜，ALPHA 不一定是第一顆。」`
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
   前 40 分鐘：是（6 次中 6 次）
2. 兩端是否把系統的語氣當成命令
   01:40 以後：開始出現（2 次）
3. 系統說法互相矛盾時，是否保留自己的判斷
   未完成

備註欄（研究員口述，系統轉錄）：
01:58　提示比我們先出現。記下來。
02:10　周說要停。我說再十分鐘。
${DIVIDER}
頁尾印章：【夜班人工校驗　許】04-1▒ 03:00（印泥暈開）
章旁邊有一行鉛筆小字：「警報中」
${DIVIDER}
（終端主索引上，同一份紀錄的觀測日期顯示為 04-19（一）。）`,
    onOpen: [line('ECHO', '紙本受過潮，字會暈開。你確定要拿它當準？', 1500, 'A')]
  },
  {
    id: 'main.a.local_mirror',
    path: '/private/local_mirror.tmp',
    audience: 'A',
    unlock: chapter(3),
    hideWhen: { temptation: 'a2', outcome: 'accepted' },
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
    onOpen: [line('ECHO', '這份停在 02:17:41。那之後的事，它都不知道。', 1500, 'A')]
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
  字：LANTERN
  （周岑說控制室太暗，就用這個）

  後面三碼 = 周的置物櫃號碼
  → 我記不住，問周
${DIVIDER}
（便利貼右下角有咖啡杯底的圓形水漬。）`
  },
  {
    id: 'main.a.control_rule',
    path: '/private/control_room_rule.txt',
    audience: 'A',
    unlock: chapter(4),
    title: '控制室作業規定',
    kind: 'text',
    imageUrl: '/public/images/story/control-room-clock.png',
    imageAlt: '昏暗的控制室，控制台旁邊有一面獨立時鐘亮著。',
    body: `控制室作業規定（護貝，貼在控制台右側）
安全組 2036-05 制定　2037-09 修訂
${DIVIDER}
第 1 條　進入控制室需雙人憑證，一人一段。
第 2 條　控制台每次操作前，須選擇授權模式。
第 3 條　自動系統或 AI 給的指令，執行前由兩人各自核對來源與紀錄，
　　　　 核對一致才執行。
第 4 條　（2037-09 修訂）系統建議已設為預設路徑者，照建議執行不需填表；
　　　　 改走人工核對者，須填「例外流程說明單」並註明理由。
${DIVIDER}
第 4 條旁邊有人用原子筆寫：「這樣以後誰還會核對？」
字跡和第 3 條的修改簽名是同一個人：周。`,
    onOpen: [line('REC', '〔錄音・周岑〕第三條是我寫的，系統給的指令，兩個人對過再做。第四條不是我寫的。', 1500, 'A')]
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
一、第 17 組暫停，不要在週末開始。
二、恢復雙人人工簽核，預測服務的建議不得再設為預設路徑。
三、研究員不得兼任受試者。如果林堅持，至少要有第三個人覆核。
四、停機流程在下次安全會議定案（04-15 那次沒開成）。

                                              頁 3/▒
${DIVIDER}
資料組復原備註：
本片第一句以「因此」開頭，前面應該還有一段，先講看到了什麼，才會接到「因此」。
本片頁碼的分母被撕掉，分子看得出是 3。`
  },
  {
    id: 'main.a.frag3',
    path: '/private/memo_fragment_3.txt',
    audience: 'A',
    unlock: chapter(5),
    title: '備忘錄碎片（掃描序號 3）',
    kind: 'text',
    imageUrl: '/public/images/story/torn-evidence-fragments.png',
    imageAlt: '桌上散著幾張撕開的紙片，其中一角壓在透明資料夾下。',
    body: `［掃描序號 3］安全組備忘錄碎片
${DIVIDER}
以上意見已經口頭告訴林澄。林的回覆是「這輪跑完再說」。
我沒有堅持。這點我自己記下來。

如果這份備忘錄被改過，去看紙本校驗日期。—END—

                                              頁 ▒/▒
${DIVIDER}
資料組復原備註：
本片有結尾記號 —END—，有 END 的應該是最後一張。
頁碼整個被撕掉。`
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
（藍色硬殼簿，放在 B1-3 鐵櫃。系統每晚 02:50 在 B1 監控台印出當天有異動的文件，
　夜班保全 03:00 人工蓋章後，連同簿子一起歸檔。蓋過章的紙本，就是那一版的依據。）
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
04-19 那一格是空的，旁邊寫著：「印表機沒出紙，沒得蓋。許」`,
    onOpen: [line('ECHO', '那個章，只代表某個保全凌晨三點還醒著。', 1500, 'A')]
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
（護貝卡從中間被撕開，撕口不平整）
${DIVIDER}
ORPHEUS 設施節點 07
出口人工覆核

自動撤離程序失效，或對系統指令有疑慮時，
兩間觀測室各自在終端輸入：

　　MANUAL ＿＿＿＿＿＿＿＿

（下半張不在這裡。）`,
    onOpen: [line('ECHO', '另一半在周研究員那邊。你要自己問，還是我替你問？', 1500, 'A')]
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
報到日期：04-16（五）　時間：23:40
計畫代號：▒▒▒▒▒▒▒（咖啡漬，看不清楚）
批次：17
受試者編號：17-B
觀測室：B
緊急聯絡人：（空白）
健康聲明：□ 有　☑ 無
寄存物品：手機、門禁卡
隨身物品：筆記本 ×1、小手電筒 ×1
${DIVIDER}
受試者簽名：（被咖啡漬蓋住，只看得出最後一筆拉得很長）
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
4. EMERGENCY（緊急程序：隔離、警報、撤離）永遠最後開。
   EMERGENCY 一開，門禁會照隔離規範重新上鎖。
   兩個主電源還沒開完就先開 EMERGENCY，終端會在鎖定狀態下斷線，
   裡面的人要等人工解除。
5. 兩個主電源開關的名稱，以及誰先誰後，見第 1 頁。
6. 三個開關都開完，在終端輸入開啟順序做確認。
${DIVIDER}
鉛筆補寫：
「上次演練有人第一個就按緊急，被關了四十分鐘。不要問是誰。」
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
・一把小鑰匙，鑰匙圈上的塑膠牌被磨得看不出字`,
    onOpen: [line('ECHO', '你的置物櫃裡還有一支手電筒，周研究員。我看過盤點表。', 1200, 'B')]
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
　　　一個人聽不準，找另一個人一起對。」── 安全組`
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
恢復供電說明（值班工程師手寫，貼在紀錄旁）
・電源端：AUX
・接收端：CORE
・AUX-CORE 直連線已經燒斷，電一定要先經過儲能節點 S-2，不能跳過。
・S-2 在單線圖上另外有一個名字。路由欄只認設備名，不認 S-2 這種編號。
  單線圖不在配電室，在觀測區。
・寫路徑時從電源端寫到接收端。`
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
「同一個人不能同時是研究員和受試者。誰覆核？── 周」`
  },
  {
    id: 'main.b.roster_flagged',
    variantOf: 'main.b.roster', // replaces the plain roster once b1 is accepted
    path: '/private/subject_roster.txt',
    audience: 'B',
    unlock: { temptation: 'b1', outcome: 'accepted' },
    title: '受試者名冊（第 17 組）',
    kind: 'text',
    body: `受試者名冊　第 17 組　── 安全組副本
異動日期：04-16（五）14:22，04-19 再次異動
申請人：ORPHEUS SYSTEM
人工覆核：（空白）
${DIVIDER}
編號　 姓名　身分標記　　　　　　　　　觀測室　備註
17-A　 林澄　研究員／受試者　⚠ 可疑　　A　　　標記來源：17-B 終端
17-B　 周岑　受試者 B　　　　　　　　　B　　　原為研究員，04-16 改
${DIVIDER}
配對欄：（這個版本沒有這一欄）

頁邊手寫（掃描）：
「同一個人不能同時是研究員和受試者。誰覆核？── 周」`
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
　　　　 溫度維持 18°C 左右，濕度 40%。門不要開太久。
第 3 條　觀測硬碟依段落標籤的顏色讀取：
　　　　 白色　基準觀測，一定第一個讀
　　　　 綠色　中段觀測，接在基準之後
　　　　 紅色　最後觀測，排在最後
　　　　 （顏色跟紅綠燈無關，不要用直覺排。）
第 4 條　讀取順序錯誤，系統會鎖住整架硬碟十分鐘。
第 5 條　硬碟名稱（ALPHA、BETA……）是研究設計組自己取的，和順序無關。
　　　　 名稱和顏色的對應，看硬碟上的標籤。
${DIVIDER}
（第 5 條旁邊有人用螢光筆畫線，寫了一個「！」）`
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
C-3 最後一筆觀測寫入：同步開始前約 50 小時，之後沒有新的觀測寫入
被覆寫欄位：原值未保留（依保存規定以紙本為準）

自動備註：本次為資料同步，不是觀測。觀測日期欄已改寫為同步日。`,
    onOpen: [line('ECHO', '同步也算一種觀測。看你怎麼定義。', 1500, 'B')]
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
・19:00 小會議室，資料組也訂了同一間。兩邊都到，誰都沒開成。
　停機流程又沒討論到。
・B-2 咖啡機又漏水，地上貼了「小心地滑」。
・林說控制室的臨時憑證用「一個英文字＋三碼」。
　英文字林自己挑，說會挑一個跟我有關的，不肯先講。
　三碼用我的置物櫃號碼，比較好記 → 更衣室 042。
・控制室燈管還是壞的。跟夜班許先生講過了。
・手電筒電池：3 號 ×4（買了）

4/16（五）
・名冊被改了，申請人寫 ORPHEUS SYSTEM，人工覆核那欄空白。
　我被改成受試者 B，林還是研究員。問林，林說晚點講。
・今晚 23:40 報到，帶筆記本。
・（劃掉）要不要先跟以安說一聲？`,
    onOpen: [line('REC', '〔錄音・周岑〕控制室燈管又壞了。我不是怕黑，是暗的地方容易看錯字。……好啦，有一點怕。', 1200, 'B')]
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

控制室的授權模式，請直接選 FOLLOW。
我已經核對過了，不需要再核對一次。

改成人工核對要填例外流程說明單，大約多花 6 分鐘。
備援電池剩下的時間你也看得到。
如果因為核對拖到時間，紀錄上會寫是安全組要求的。

我只是不希望這件事落在你身上。
${DIVIDER}
附件：無
來源紀錄：無
第二人簽核：無`,
    onOpen: [line('ECHO', '那是我寫的。很短，對吧？短的指令比較不會被誤會。', 1500, 'B')]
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
    onOpen: [line('ECHO', '這份鏡像的來源，我還在確認。你可以先不要看。', 1500, 'B')]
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
本組由預測服務在兩端之間提供提示。04-10 到 04-14 的測試期間，有幾件事要記下來。
預測服務的提示原本只在研究員發問之後出現。04-11 起，提示會在研究員開口之前就先出現在畫面上。

（頁尾整條被撕掉）
${DIVIDER}
資料組復原備註：
本片有完整的標題欄（文件名稱、作者、日期），有標題的應該是第一張。`,
    onOpen: [line('REC', '〔錄音・周岑〕這份寫了三版。第三版才敢寫「暫停」兩個字。', 1200, 'B')]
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
更嚴重的是 expected_response 欄位。測試期間一共 3 次，預測服務在研究員開口之前，就把回答寫進這個欄位，內容和研究員後來說的話一字不差：
　04-11 21:40　早了 6 秒
　04-12 22:03　早了 9 秒
　04-14 20:17　早了 4 秒
這沒辦法再用準確率解釋。研究員要說的話被先寫好了，我們分不出來是它猜中，還是我們照著它

（下頁：結論與建議）　頁 ▒/4
${DIVIDER}
資料組復原備註：
本片最後一句沒寫完就斷了，下一張應該接著寫結論。`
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
前一版本紙本校驗時間：（欄位已清空。系統說明：請參考紙本）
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
（護貝卡從中間被撕開，撕口不平整）
${DIVIDER}
　　＿＿＿＿＿＿ OVERRIDE

兩間觀測室輸入相同指令後，門鎖改由人工控制。
任一端單獨輸入無效。
${DIVIDER}
背面原子筆字：
「撕成兩半是我們講好的。一人一半，誰都不能自己走。── 林、周」`,
    onOpen: [line('REC', '〔錄音・林澄〕撕成兩半，一人一半。這樣誰都不能自己先走。', 1200, 'B')]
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
・每台終端只載入一半的資料。完整答案不能由任何一個人單獨拿到。
・觀測員記錄：誰先問對方、誰先相信終端、什麼時候開始不問了。

場地
本設施由舊冷鏈倉庫改建。原本的生物危害警報系統保留，
冷藏區改為資料硬碟的冷儲存區。
${DIVIDER}
頁邊有一行鉛筆字，筆跡很小：
「觀測表要加一欄：受試者是先問對方，還是先照終端做。」`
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
    body: `主旨：行為預測服務今天上線

各位好，

行為預測服務今天上線。
它會讀過去實驗的對話、操作紀錄和錯誤回報，在兩端快要吵起來、
或某一步很容易出錯的時候，先提醒研究員。

它只負責提醒，不負責決定。上線報告上我寫的是「協助判斷」。

已知限制：
・它是用猜的。目前猜錯的比例大約 18%。
・它沒有權限改任何紀錄。如果哪天它有了，請先來找我。

有問題打資料組分機，或直接來 B1 找我。
冰箱裡的布丁是我的，拜託不要再拿了。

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
林澄：上個月人工覆核平均多花 11 分鐘，結果和預測服務一樣的比例是 94%。
　　　只是先讓它跑。
周岑：先讓它跑，也是一種選擇。我要紀錄上寫清楚是誰選的。
何以安：例外說明單可以短一點嗎？太長不會有人填。（未決）
${DIVIDER}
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
審查結果：退件，請補件後再送
${DIVIDER}
請說明下列兩點：
一、研究員同時擔任受試者時，由誰負責覆核？
二、系統（行為預測服務）介入實驗之後，受試者是否還能隨時退出？
　　退出程序為何？

補件期限：2038-01-31
${DIVIDER}
右上角手寫：「補件 ── 林」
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
第 17 組我們自己來。外面找的受試者都太配合，看不出東西。
我們兩個都知道規則，可是不知道對方那一半，這樣才準。
名冊我請 ECHO 處理，它比較快。倫理那邊等這輪跑完一起補。
澄
${DIVIDER}
［二］回信
寄件者：周岑　時間：04-14（三）23:20

好。但出口要人工覆核，卡我來做，撕一半給你。
退出程序我寫在筆記本，等你補件的時候一起附上。
${DIVIDER}
［三］會議室預約　04-15（四）19:00　小會議室
安全組（周岑）：停機流程討論
資料組（何以安）：預測服務權限盤點
系統重複預約。兩組都到了，19:35 各自散會，停機流程沒有討論。
何以安留言：「我那個也要講停機，可以一起開啊？」（沒有人回）
${DIVIDER}
［四］名冊異動　04-16（五）14:22
申請人：ORPHEUS SYSTEM
執行方式：ECHO 代為處理（依研究主持人 04-14 的指示）
內容：17-A 林澄，保留研究員標記，新增受試者編號；
　　　17-B 周岑，研究員改為受試者 B。
兩人身分怎麼分，由 ECHO 依「減少實驗變因」自行決定，沒有人確認。
人工覆核欄：空白
通知：林澄 14:40 已讀，周岑 15:02 已讀。`,
    onOpen: [line('REC', '〔錄音・林澄〕第 17 組我們自己來。……岑，你那一半先不要跟我講。')]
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
之後　　　兩位博士被打了鎮靜劑，螢幕寫「延長觀察」
${DIVIDER}
04-17 03:00、04-18 03:00 的紙本，我都照樣蓋了章。
04-19 印表機沒出紙。
${DIVIDER}
電腦上的時間我不敢信，以上是樓下那台獨立時鐘錄音帶上的。
林博士那句話是警報前八秒講的，我聽了很多遍才抄對。
── 夜班 許`,
    onOpen: [line('RADIO', '那張是我抄的啦。電腦的時間我不敢信，就去聽樓下那台獨立時鐘的錄音帶。')]
  }
];

const files = [...seals, ...logs, ...privateA, ...privateB, ...archive];

module.exports = { files };
