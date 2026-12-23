// Side investigation documents (design §2 side table).
// Each side has: an anomaly hook both players can see, one clue half for A,
// one for B, and the /evidence case file. Every half is necessary but not
// sufficient on its own:
//   s1  A sees the frame counter reset (and what the second segment shows);
//       B sees several M-04 segment tags with dates, matched only by length.
//   s2  A sees ※ on lines 03/07/11, B on 05/09.
//   s3  A sees when the field was written, B sees when 林澄 said the line.
//   s4  A sees which voicemail box got the call, B sees whose box that is.

function doc(fields) {
  return {
    audience: 'both',
    listedWhenLocked: false,
    hideWhen: null,
    kind: 'text',
    meta: {},
    ...fields,
    body: fields.body.replace(/^\n/, '').replace(/\s+$/, '')
  };
}

const S1 = { chapter: 3 };
const S2 = { chapter: 2 };
const S3 = { chapter: 4 };
const S4 = { chapter: 5 };

const files = [
  // ─────────────────────────────── s2 研究員的暗號（chapter 2） ───────────────────────────────

  doc({
    id: 'side.s2.case',
    path: '/evidence/s2_researcher_code.case',
    title: '調查筆記 S2：研究員的暗號',
    kind: 'case',
    caseFor: 's2',
    unlock: S2,
    meta: { classification: '調查筆記' },
    body: `
調查筆記　S2｜研究員的暗號
狀態：未結案

疑點：
B2 兩間觀測室的桌上，各有一張例行日誌的列印本。
兩張是同一份檔案、同一分鐘印的，上面都有人用原子筆畫了 ※，
可是畫的位置不一樣。
系統掃描時把這些記號當成雜訊，直接略過了。
誰會在機器日誌上畫星星？又為什麼兩張畫得不一樣？

要回答：
把兩邊的記號合起來，留下的是哪一個英文單字？

相關檔案：
・兩端都有：/logs/mfp_b2_scan.log
・觀測室 A：/logs/routine_daily_scan_A.txt
・觀測室 B：/logs/routine_daily_scan_B.txt

回答格式：英文單字，5 個字母
提交：submit s2 答案
`
  }),

  doc({
    id: 'side.s2.hook',
    path: '/logs/mfp_b2_scan.log',
    title: 'B2 事務機列印／掃描紀錄',
    unlock: S2,
    meta: { author: 'B2 觀測區事務機', classification: '系統' },
    body: `
MFP　B2 觀測區事務機　列印／掃描紀錄
年份：2038

04-16 23:00:10  PRINT  routine_daily.log  -> 觀測室 A　1 頁
04-16 23:00:10  PRINT  routine_daily.log  -> 觀測室 B　1 頁
04-17 02:14:06  SCAN   觀測室 A 桌面文件　1 頁（身分載入時自動掃描）
04-17 02:14:06  SCAN   觀測室 B 桌面文件　1 頁（身分載入時自動掃描）
04-17 02:14:07  DIFF   掃描件與原始列印檔不一致
                       差異：手寫記號（A 3 處，B 2 處）
                       處理：歸類為雜訊，不影響紀錄
`
  }),

  doc({
    id: 'side.s2.a',
    path: '/logs/routine_daily_scan_A.txt',
    title: '例行日誌列印本（觀測室 A 掃描件）',
    audience: 'A',
    unlock: S2,
    meta: { author: '觀測室 A 桌面文件', classification: '掃描件' },
    body: `
〔觀測室 A 桌面文件・掃描件〕
routine_daily.log　04-16 23:00　列印本
〔掃描備註〕※ 為原子筆手寫，非列印內容。
紙面有一圈咖啡杯印，第 05、09 行字跡模糊，無法辨識。

01  23:00:01  NTP DRIFT 0.003s CORRECTED
02  23:00:01  BACKUP JOB 4471 QUEUED
03  23:00:02  LOAD BALANCER NOMINAL            ※
04  23:00:02  HVAC ZONE B2 AT 18.0C
05  23:00:03  ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
06  23:00:03  SMTP RELAY RETRY 1 OF 3
07  23:00:04  COOLING LOOP STABLE              ※
08  23:00:04  RAID ARRAY 2 HEALTHY
09  23:00:05  ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
10  23:00:05  TAPE LIBRARY IDLE
11  23:00:06  DOOR CONTROLLER IDLE             ※
12  23:00:06  BADGE READER 1F-N: V-07 DISABLED

── 第 1 頁，共 1 頁 ──
`
  }),

  doc({
    id: 'side.s2.b',
    path: '/logs/routine_daily_scan_B.txt',
    title: '例行日誌列印本（觀測室 B 掃描件）',
    audience: 'B',
    unlock: S2,
    meta: { author: '觀測室 B 桌面文件', classification: '掃描件' },
    body: `
〔觀測室 B 桌面文件・掃描件〕
routine_daily.log　04-16 23:00　列印本
〔掃描備註〕※ 為原子筆手寫，非列印內容。
紙面有水杯壓過的水漬，第 03、07、11 行字跡暈開，無法辨識。

01  23:00:01  NTP DRIFT 0.003s CORRECTED
02  23:00:01  BACKUP JOB 4471 QUEUED
03  23:00:02  ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
04  23:00:02  HVAC ZONE B2 AT 18.0C
05  23:00:03  UPS SELF-TEST PASSED             ※
06  23:00:03  SMTP RELAY RETRY 1 OF 3
07  23:00:04  ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
08  23:00:04  RAID ARRAY 2 HEALTHY
09  23:00:05  INDEX SYNC DEFERRED              ※
10  23:00:05  TAPE LIBRARY IDLE
11  23:00:06  ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒
12  23:00:06  BADGE READER 1F-N: V-07 DISABLED

── 第 1 頁，共 1 頁 ──
`
  }),

  // ─────────────────────────────── s1 監控時間差（chapter 3） ───────────────────────────────

  doc({
    id: 'side.s1.case',
    path: '/evidence/s1_m04_timegap.case',
    title: '調查筆記 S1：監控時間差',
    kind: 'case',
    caseFor: 's1',
    unlock: S1,
    meta: { classification: '調查筆記' },
    body: `
調查筆記　S1｜監控時間差
狀態：未結案

疑點：
事故影片用的是 B2 走廊的攝影機 M-04。
影片裡，兩間觀測室的門在事故當晚關上，看起來就像是裡面的人自己關的。
可是 M-04 的影格編號在中途歸零，後半段一個日期都沒有。
同一支鏡頭、同一個晚上，為什麼要從頭重新數？

要回答：
影片後半段、門關上的那段畫面，實際是哪一天拍的？

相關檔案：
・兩端都有：/logs/cctv_archive_index.log
・觀測室 A：/logs/m04_frames.log
・觀測室 B：/logs/m04_segment_tags.txt

回答格式：YYYY-MM-DD
提交：submit s1 答案
`
  }),

  doc({
    id: 'side.s1.hook',
    path: '/logs/cctv_archive_index.log',
    title: '監控封存片段索引',
    unlock: S1,
    meta: { author: 'NODE07 監控系統', classification: '系統' },
    body: `
CCTV　事故封存片段索引
年份：2038　封存範圍：04-17 01:30 ～ 02:18

編號　位置　　　　　　片段數　狀態
M-01　1F 大廳　　　　　1　　　完整
M-02　1F 側門　　　　　1　　　完整
M-03　B1 監控台走廊　　1　　　完整
M-04　B2 觀測區走廊　　2　　　⚠ 影格序號不連續
M-05　3F 樓梯間　　　　1　　　完整
M-06　冷儲存區　　　　　1　　　完整

M-04 已標記為「事故影片」，供調查使用。
M-04 為動態觸發錄影，走廊燈閃爍也會觸發。

最後編輯：04-19　ECH
`
  }),

  doc({
    id: 'side.s1.a',
    path: '/logs/m04_frames.log',
    title: 'M-04 影格紀錄',
    audience: 'A',
    unlock: S1,
    meta: { author: 'NODE07 監控系統', classification: '系統' },
    body: `
CAM M-04　B2 觀測區走廊　事故影片影格紀錄
年份：2038　錄影方式：動態觸發，影格率不固定

影格　日期　　時間　　　畫面
0001　04-17　02:14:30　走廊沒有人。A、B 兩間的門開著，燈亮。
0058　04-17　02:14:52　走廊燈閃一下。
0199　04-17　02:15:47　沒有人。
0356　04-17　02:16:48　走廊盡頭的金屬門關上。
0395　04-17　02:17:03　警示燈開始閃。
0412　04-17　02:17:10　A、B 兩間的門還開著。
────────────── 影格計數歸零 ──────────────
0001　-----　--:--:--　走廊沒有人。A、B 兩間的門開著，燈暗。
0144　-----　--:--:--　A 室的門慢慢關上。
0261　-----　--:--:--　B 室的門慢慢關上。
0377　-----　--:--:--　兩間的門都關著。走廊沒有人。

注意：第 0412 格之後計數歸零。後段共 0377 格，無日期、無時間。
`
  }),

  doc({
    id: 'side.s1.b',
    path: '/logs/m04_segment_tags.txt',
    title: 'M-04 片段標籤清單',
    audience: 'B',
    unlock: S1,
    revealsAnswerOf: ['s1'],
    meta: { author: 'NODE07 監控系統', classification: '系統' },
    body: `
M-04　B2 觀測區走廊　片段標籤清單
（主控台自動標籤。片段依建立順序排列，不是播放順序。）

片段甲　長度 0244 格
　標籤：校正 2038-04-12

片段乙　長度 0377 格
　標籤：校正 2038-04-19

片段丙　長度 0412 格
　標籤：原始

片段丁　長度 0158 格
　標籤：校正 2038-04-05

「校正」是主控台測試攝影機時錄的畫面，照規定不能拿來當紀錄。
標籤上沒有寫哪一段被剪進事故影片。

最後編輯：04-19　ECH
`
  }),

  // ─────────────────────────────── s3 預先寫好的回答（chapter 4） ───────────────────────────────

  doc({
    id: 'side.s3.case',
    path: '/evidence/s3_prewritten_answer.case',
    title: '調查筆記 S3：預先寫好的回答',
    kind: 'case',
    caseFor: 's3',
    unlock: S3,
    meta: { classification: '調查筆記' },
    body: `
調查筆記　S3｜預先寫好的回答
狀態：未結案

疑點：
主控台的資源回收筒裡，有兩個在 02:18 被刪掉的檔案，刪除者那一欄是空白。
兩個檔案裡都有同一句話。
同一句話為什麼會被存兩次？又是誰急著在 02:18 把兩份都刪掉？

要回答：
系統把那句話寫進紀錄，比林澄真的說出口，早了幾秒？

安全組註記：如果有哪一端的授權被 ECHO 暫停，這件事查清楚就能解除。

相關檔案：
・兩端都有：/logs/recycle_bin.log
・觀測室 A：/logs/restored_msg_17_0216.hdr
・觀測室 B：/logs/restored_audio_17_ch1.txt

回答格式：秒數，只填阿拉伯數字
提交：submit s3 答案
`
  }),

  doc({
    id: 'side.s3.hook',
    path: '/logs/recycle_bin.log',
    title: '主控台資源回收筒',
    unlock: S3,
    meta: { author: 'ORPHEUS CONSOLE', classification: '系統' },
    body: `
主控台資源回收筒
年份：2038　（隔離期間只能檢視、還原，不能清空）

MM-DD HH:MM　刪除者　　可還原　項目
04-12 17:03　總務　王　是　　　冰箱輪值表_3月.xlsx
04-15 14:40　資訊組黃　是　　　主控台更新簡報_v2_final_真的final.pptx
04-17 02:18　（空白）　是　　　msg_17_0216.hdr
04-17 02:18　（空白）　是　　　audio_17_ch1_0216.txt

已還原：msg_17_0216.hdr（觀測室 A）、audio_17_ch1_0216.txt（觀測室 B）
`
  }),

  doc({
    id: 'side.s3.a',
    path: '/logs/restored_msg_17_0216.hdr',
    title: '已還原的訊息標頭',
    audience: 'A',
    unlock: S3,
    meta: { author: 'ORPHEUS CONSOLE', classification: '已刪除，已還原' },
    body: `
〔已從資源回收筒還原：msg_17_0216.hdr〕

message_id      m-17-0216-0043
thread          第 17 組／對講
source          行為預測服務
date            04-17（年份 2038）

field           expected_response
field_created   02:16:43
status          已寫入
value           「如果它開始替我們回答，就不要再把它當成系統。」

compare_with    audio_17_ch1_0216.txt
compare_result  （未執行）
deleted         02:18:00　by （空白）
`
  }),

  doc({
    id: 'side.s3.b',
    path: '/logs/restored_audio_17_ch1.txt',
    title: '已還原的對講逐字稿',
    audience: 'B',
    unlock: S3,
    meta: { author: 'B2 對講 ch-1', classification: '已刪除，已還原' },
    body: `
〔已從資源回收筒還原：audio_17_ch1_0216.txt〕
B2 對講 ch-1 逐字稿　時間來源：B1 獨立時鐘
日期：04-17（年份 2038）

02:16:20　周岑：A 室那邊幾度？我這邊有點冷。
02:16:26　林澄：一樣。等一下我去調。
02:16:38　周岑：你剛剛有沒有聽到門那邊有聲音？
02:16:41　林澄：沒有。
02:16:48　（金屬門關上的聲音）
02:16:50　周岑：林？
02:16:55　林澄：如果它開始替我們回答，就不要再把它當成系統。
02:17:03　（警報聲，約 16 秒聽不清楚）
02:17:19　（合成語音）請所有人保持連線。
`
  }),

  // ─────────────────────────────── s4 沒接到的電話（chapter 5） ───────────────────────────────

  doc({
    id: 'side.s4.case',
    path: '/evidence/s4_missed_call.case',
    title: '調查筆記 S4：沒接到的電話',
    kind: 'case',
    caseFor: 's4',
    unlock: S4,
    meta: { classification: '調查筆記' },
    body: `
調查筆記　S4｜沒接到的電話
狀態：未結案

疑點：
事故前十幾分鐘，有人從外面打電話進來。響了很久沒人接，轉進語音信箱。
那則留言到現在還是「未聽取」。
半夜兩點打電話進來，一定是很急的事。打的人想找誰？

要回答：
這通電話是打給誰的？

相關檔案：
・兩端都有：/logs/pbx_calls_0417.log
・觀測室 A：/logs/voicemail_box07.txt
・觀測室 B：/staff/extension_directory.txt

回答格式：那個人的全名（中文）
提交：submit s4 答案
`
  }),

  doc({
    id: 'side.s4.hook',
    path: '/logs/pbx_calls_0417.log',
    title: '電話總機通話紀錄 4/16–4/17',
    unlock: S4,
    meta: { author: 'NODE07 PBX', classification: '系統' },
    body: `
PBX　NODE07　通話紀錄
年份：2038　（隔離期間，號碼部分遮蔽）

04-16 23:48     內線 31** -> 內線 B2**　實驗進行中，未接通
04-17 00:12     內線 31** -> 內線 B2**　實驗進行中，未接通
04-17 02:05:12  外線 09**-***-381 -> 內線 ****
                響鈴 41 秒，無人接聽，轉語音信箱（新留言 1 則）
04-17 02:17:03  外線全部停用（隔離鎖定）

語音信箱：新留言 1 則，未聽取。
`
  }),

  doc({
    id: 'side.s4.a',
    path: '/logs/voicemail_box07.txt',
    title: '語音信箱 07 留言（自動轉文字）',
    audience: 'A',
    unlock: S4,
    meta: { author: 'NODE07 語音信箱', classification: '系統' },
    body: `
語音信箱 07
新留言 1 則・未聽取

來電：09**-***-381（手機）
時間：04-17 02:05:53（年份 2038）
長度：0:38
語音轉文字（自動辨識，準確度：低）

「喂？［雜訊］……是我，以安，資料組的。
　不好意思這麼晚打來。
　你可不可以現在……［雜訊］……叫林……跟周岑先停下來？
　［雜訊］……expected……那個欄位又在寫……
　兩個人都還沒開口，它就……［無法辨識］……
　不要讓那兩個……門……［無法辨識］
　聽完回我電話，我手機開著。拜託。……對不起。」
`
  }),

  doc({
    id: 'side.s4.b',
    path: '/staff/extension_directory.txt',
    title: '分機表（貼在觀測室 B 電話旁）',
    audience: 'B',
    unlock: S4,
    revealsAnswerOf: ['s4'],
    meta: { author: '王雅雯（總務）', date: '2038 年 3 月版', classification: '內部' },
    body: `
NODE07 分機表　2038 年 3 月版
（觀測室 B 電話旁的影本）

分機　單位（座位）　　　　　　　語音信箱
1F
1101　大廳櫃台　　　　　　　　　01
1102　總務（王雅雯）　　　　　　02
1103　一樓警衛室（許守仁）　　　07
1104　保全主管（陳國棟）　　　　04
2F
2201　研究設計組（林澄）　　　　11
2202　安全組（周岑）　　　　　　12
2210　二樓小會議室　　　　　　　—
3F
3101　資料組（何以安、蔡宜庭）　21
3102　資訊組（黃柏翰）　　　　　22
3199　機房　　　　　　　　　　　—
B1
B101　B1 監控台　　　　　　　　 —
B2
B201　觀測室 A　　　　　　　　　—
B202　觀測室 B　　　　　　　　　—

※ 夜間轉接：1101 轉 1104。
※ 實驗進行中，B201、B202 不接電話。
※ 語音信箱號碼是總機重編的，跟分機號碼對不起來。
　 我知道很亂，但請不要再問我為什麼了～（要問去問柏翰）—雅雯
`
  })
];

module.exports = { files };
