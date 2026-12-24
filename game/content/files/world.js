// World documents: staff paperwork, internal mail and a few system logs.
// These make the facility feel lived-in. None of them is a puzzle clue, and
// none of them prints a main-step answer before that step is solved.
//
// Date rule: the incident dates (4/17, 4/18, 4/19) are never written as
// full ISO dates here, because those are puzzle answers. Staff write 4/17（六）,
// systems write 04-17 under a year header.
//
// Gating rule: from second one, nothing here reveals what ECHO really is, the
// ECH signature, the expected_response field, or that 林澄 and 周岑 enrolled
// themselves. Those threads open from chapter 3 on.
//
// Voices: 王雅雯 polite but worn out, a ～ now and then; 黃柏翰 casual, the only
// one who writes XD; 小蔡 chatty; 陳國棟 numbered points, no small talk;
// 何以安 nervous, apologizes, writes late; 林澄 brisk, 「下次我請」;
// 周岑 careful, checks things; 老許 short plain sentences.
// Not everyone is funny, and papers do not need a closing line. Files from
// chapter 5 on are shorter and more hurried.

const always = { always: true };
const chapter = (number) => ({ chapter: number });
const accepted = (id) => ({ temptation: id, outcome: 'accepted' });
const refused = (id) => ({ temptation: id, outcome: 'refused' });

function doc(fields) {
  return {
    audience: 'both',
    unlock: always,
    listedWhenLocked: false,
    hideWhen: null,
    kind: 'text',
    meta: {},
    ...fields,
    body: fields.body.replace(/^\n/, '').replace(/\s+$/, '')
  };
}

function mail(fields) {
  return doc({ kind: 'mail', ...fields });
}

const files = [
  // ─────────────────────────────── chapter 1 (from the start) ───────────────────────────────

  doc({
    id: 'world.staff.quarantine_notice',
    path: '/staff/notice_biohazard_quarantine.txt',
    title: '生物危害隔離通知',
    meta: { author: 'ORPHEUS 主控台（自動發布）', date: '04-17 02:17:05', classification: '全區公告' },
    body: `
設施節點 07｜生物危害隔離通知
文號：N07-BH-0417-001（系統自動發布，無須簽核）

警報碼：BH-2
觸發時間：02:17:03
觸發區域：B2 觀測區
隔離等級：全棟

一、即日起全棟隔離封鎖 72 小時。
二、外部人員不得進入。設施內人員請留在原區域，勿自行移動。
三、各區門禁改由主控台統一管理，個人門禁卡暫停使用。
四、外線電話、訪客網路暫停。
五、解除時間由主控台另行公告。

附：警報碼對照（沿用原冷鏈倉儲系統代碼表）
BH-1　冷媒外洩
BH-2　生物樣本污染
BH-3　冷藏斷電逾 30 分鐘
BH-4　冷藏室門未關逾 15 分鐘

本通知依警報碼自動產生。如有疑問，請洽主控台。
`
  }),

  doc({
    id: 'world.staff.coffee_ticket',
    path: '/staff/repair_ticket_R0402.txt',
    title: '設備報修單 R-0402（咖啡機 B-2）',
    meta: { author: '王雅雯（總務）', date: '4/2（五）', classification: '一般' },
    body: `
設備報修單　R-0402

報修日期：4/2（五）
報修人：林澄（研究設計組）
設備：咖啡機 B-2（二樓茶水間，靠窗那台）

問題描述（報修人填）：
出水口會滴水，上個月就開始了，時好時壞。
地上濕一圈，早上有人差點滑倒。麻煩盡快。

處理紀錄：
4/2　總務：已聯絡廠商。墊圈要調貨，約一週。
4/2　總務：先放接水盤，請勿拿走。
4/6　總務：廠商說這型停產，改找替代品。
4/9　夜班：接水盤半夜滿了，我倒掉了。—許
4/13　總務：接水盤請不要拿去墊盆栽。

狀態：處理中
`
  }),

  doc({
    id: 'world.staff.night_handover_0409',
    path: '/staff/night_handover_0409.txt',
    title: '夜班交接單 4/9',
    meta: { author: '夜班保全 許', date: '4/9（五）22:00 ～ 4/10（六）07:00', classification: '內部' },
    body: `
夜班交接單

日期：4/9（五）22:00 ～ 4/10（六）07:00
值班：許
接班：早班 阿德

一、訪客證少一張。V-07 不見了。
　　十點多幫網路廠商開北側門，應該是那時候借出去的。
　　廠商走的時候我沒收回來。是我疏忽。
　　登記簿上只寫「網路廠商 2 人」，沒留電話。
　　已經跟陳主任報告了。備用卡在值班抽屜第二格。
　　阿德，早上麻煩你打給總務問廠商電話，我白天要睡覺。

二、二樓茶水間咖啡機又在漏。接水盤滿了，倒掉了。

三、3F 資料組窗戶沒關，我關了。
　　窗台有一盆植物，土很乾，順便澆了水。

四、03:00 紙本照常印、蓋章，放進 B1-3 鐵櫃。

五、值班抽屜第三格有泡麵，餓了可以吃，不用還。

六、其他正常。
`
  }),

  doc({
    id: 'world.staff.lost_and_found',
    path: '/staff/lost_and_found.txt',
    title: '失物招領清單',
    meta: { author: '王雅雯（總務）', date: '4/14 更新', classification: '公告' },
    body: `
失物招領（總務室門口的櫃子）
4/14 更新。超過 30 天沒人領的，4/30 統一處理。

L-031｜灰色馬克杯，杯身有一道裂痕
　　　拾獲：北側門窗台，4/6
　　　備註：沒寫名字。夜班許大哥撿到的，送來之前已經洗過了。

L-032｜黑色長傘，木頭握把
　　　拾獲：大廳傘架，3/29
　　　備註：太長，櫃子放不下，還在傘架上，有貼便條。

L-033｜藍色保溫瓶
　　　拾獲：B1 監控台，4/1
　　　備註：已認領（陳主任）

L-034｜識別證套，空的，裡面沒有卡
　　　拾獲：北側門外花台，4/12
　　　備註：會不會是 V-07 的？保全組有空來看一下。

L-035｜無線耳機，只有左耳
　　　拾獲：2F 茶水間，4/13

L-036｜Type-C 充電線 ×4
　　　拾獲：二樓小會議室，各種日期
　　　備註：每次開完會都多一條，到底是誰的～

看到自己的直接拿走就好，不用簽。
`
  }),

  doc({
    id: 'world.staff.cafeteria_menu',
    path: '/staff/cafeteria_menu_0419.txt',
    title: '員工餐廳本週菜單（4/19–4/23）',
    meta: { author: '阿娥團膳', date: '4/16（五）張貼', classification: '一般' },
    body: `
員工餐廳　本週菜單
4/19（一）～ 4/23（五）　供餐 11:30–13:00

4/19（一）　三杯雞、炒高麗菜、滷蛋　　湯：玉米濃湯
4/20（二）　鹽酥魚排、番茄炒蛋、海帶　湯：味噌湯
4/21（三）　日式咖哩豬　　　　　　　　湯：紫菜蛋花湯
4/22（四）　控肉、滷白菜、豆干　　　　湯：冬瓜排骨湯
4/23（五）　炒麵＋貢丸湯（廚房大掃除，簡餐）

素食請前一天中午前登記，名單貼在餐廳門口。

上次有人說咖哩太辣，這次煮不辣的。

便當外帶請自備容器，紙盒一個加 5 元。

—阿娥

〔菜單下面的手寫〕
夜班可以留一個便當嗎？晚上十點才到。—許
　↳ 可以。寫名字放冰箱，不要放冷凍。—阿娥
`
  }),

  doc({
    id: 'world.staff.floor_plan',
    path: '/staff/floor_plan_B1_B2.txt',
    title: '地下樓層平面圖（B1／B2）',
    meta: { author: '總務（消防用簡圖）', date: '2036 改建後版本，2037 更新', classification: '內部' },
    body: `
NODE07　地下樓層平面圖
消防用簡圖，不照比例。一樓警衛室在大廳旁邊，不在這張圖上。

B1
+------------------+------------------+--------------------+
| 機電室           | 樓梯間           | 舊貨梯             |
| 備援電池、UPS    | 往 1F／往 B2     | 火災時停在 1F      |
+------------------+------------------+--------------------+
| B1 監控台        | B1-3 鐵櫃        | 倉庫（總務）       |
| 夜班保全座位     | 每日紙本紀錄     | 衛生紙、標籤紙     |
| 紙本印表機       | 鑰匙在值班抽屜   | 紙杯               |
+------------------+------------------+--------------------+

B2
+------------------+------------------+--------------------+
| 觀測室 A         | 走廊             | 觀測室 B           |
| 終端 A、對講     | 攝影機 M-04      | 終端 B、對講       |
+------------------+------------------+--------------------+
| 控制室           | 走廊             | 冷儲存區 CS-1      |
| 燈壞一半         |                  | 硬碟庫             |
+------------------+------------------+--------------------+
| 檔案庫           | 金屬門           | 樓梯間             |
| 紙本、舊版文件   | 隔離系統控制     | 往 B1、1F          |
|                  | 外面是樓梯間     |                    |
+------------------+------------------+--------------------+

注意：
・B2 金屬門由隔離系統控制，保全卡打不開。
・B2 配電室在控制室後面，太小，沒畫進來。
・兩間觀測室看不到彼此，只能用對講。
・B1 和 B2 手機都收不到訊號，有事請用內線或對講機。
・B1 倉庫原本是資料組辦公室，2037 年資料組搬到 3F。

〔手寫，在「控制室　燈壞一半」旁邊〕
報修兩次了。—周
`
  }),

  doc({
    id: 'world.log.pantry_sensor',
    path: '/logs/sensor_2F_pantry.log',
    title: '漏水感測紀錄（2F 茶水間）',
    meta: { author: 'NODE07 環境監測', classification: '系統' },
    body: `
SENSOR  WL-2F-03　2F 茶水間（咖啡機 B-2 下方）
類型：漏水感測　回報對象：主控台、總務
年份：2038

04-02 08:47  WET   觸發　通知總務
04-02 09:30  DRY   恢復
04-05 07:12  WET   觸發　通知總務
04-05 07:40  DRY   恢復
04-09 23:58  WET   觸發　通知夜班
04-10 00:06  DRY   恢復
04-13 14:20  WET   觸發　通知總務
04-13 14:22  NOTE  總務：知道了，工單 R-0402 在跑了，不用再通知我
04-13 14:22  MUTE  通知已靜音 7 天
04-16 21:15  WET   觸發（已靜音）
04-17 02:17  ----  隔離鎖定，感測器只記錄、不通知
04-18 06:40  WET   觸發（已靜音）
04-19 05:02  WET   觸發（已靜音）
`
  }),

  mail({
    id: 'world.mail.drill_notice',
    path: '/mail/0414_drill_notice.eml',
    title: '【通知】4/17（六）隔離系統測試',
    meta: {
      from: '王雅雯（總務）',
      to: '全體同仁',
      date: '2038年4月14日（三）10:30',
      subject: '【通知】4/17（六）隔離系統測試'
    },
    body: `
各位同仁好～

本週六 4/17 上午 10:00–10:30 是隔離警報系統的年度測試，再麻煩大家留意一下。

・警報會響大約 3 分鐘，不用疏散，也不用打來問我。（去年有三個人打。）
・測試期間部分門禁會短暫鎖住，最多 5 分鐘。
・週六有排班的同仁（保全、資料組值班）請知悉。
・B2 觀測區當天如果有實驗，請提早跟我說，我再請資訊組排開。

測試時段是主控台自己排的。時間有問題請直接找資訊組柏翰，我這邊改不了。

另外，茶水間咖啡機 B-2 還沒修好，請不要再按了，會漏水。

謝謝。

總務 王雅雯　分機 1102
`
  }),

  mail({
    id: 'world.mail.badge_reminder',
    path: '/mail/0412_badge_V07.eml',
    title: '訪客證 V-07 遺失，請補報告',
    meta: {
      from: '陳國棟（保全主管）',
      to: '守仁；副本：保全組',
      date: '2038年4月12日（一）09:14',
      subject: '訪客證 V-07 遺失，請補報告'
    },
    body: `
守仁：

V-07 的事，阿德早上也跟我說了。以下幾點請配合：

1. 本週五前寫一份遺失報告給我，格式照去年那份（3F 鑰匙那次）。
2. 網路廠商的聯絡人總務查到了。對方說卡沒有帶走，
   可能掉在北側門附近。下次巡邏順便看一下花台和垃圾桶。
3. 補卡費 350 元，這次由保全組出。下不為例。
4. 之後廠商要走，一律先收卡再開門。

V-07 我已經停用，有人撿到也刷不進來。

晚上整棟只有你一個人顧，我知道。但規定就是規定。
報告寫好放我桌上就好。

陳國棟
保全主管
`
  }),

  // ─────────────────────────────── chapter 2 ───────────────────────────────

  doc({
    id: 'world.staff.org_chart',
    path: '/staff/org_chart.txt',
    title: '組織表（2038 年 3 月版）',
    unlock: chapter(2),
    meta: { author: '王雅雯（總務）', date: '2038 年 3 月', classification: '內部' },
    body: `
ORPHEUS 行為研究設施（設施節點 07）組織表
2038 年 3 月版　總務製

設施主任　出缺，由研究設計組代理

研究設計組
　林澄　　實驗設計、計畫主持

安全組
　周岑　　安全規範、人工覆核規則、觀測室點檢

資料組
　何以安　資料工程，行為預測服務的訓練與維護
　蔡宜庭　資料標註（大家叫小蔡）

資訊組
　黃柏翰　主控台、網路、門禁系統

總務
　王雅雯　採購、會議室、失物招領、冰箱

保全組
　陳國棟　保全主管（日班）
　許守仁　夜班保全
　吳志德　早班保全（阿德）

外包
　阿娥團膳　員工餐廳
　倫理審查　委外，由倫理審查委員會秘書處聯絡

分機請看各樓層電話旁的分機表。
有寫錯的跟我說，請不要自己拿筆改～
`
  }),

  doc({
    id: 'world.staff.room_a_checklist',
    path: '/staff/room_A_checklist.txt',
    title: '觀測室 A 設備點檢表',
    audience: 'A',
    unlock: chapter(2),
    meta: { author: '林澄', date: '4/12（一）', classification: '內部' },
    body: `
觀測室 A　每週設備點檢
點檢日：4/12（一）　點檢人：林

終端機　　　OK
鍵盤　　　　OK（Enter 有點卡，能用）
對講麥克風　OK（底座鬆，不影響收音）
耳機　　　　OK
牆上時鐘　　OK
緊急按鈕　　OK（沒按，看起來正常）
桌面紙本　　OK
照明　　　　OK
溫度　　　　有點冷

備註：都能用。底座等這輪跑完再報修。

〔安全組複核欄〕
緊急按鈕要實際按過才算點檢。下週我陪你按。—周
　↳ 好，下週。—林
`
  }),

  doc({
    id: 'world.staff.room_b_checklist',
    path: '/staff/room_B_checklist.txt',
    title: '觀測室 B 設備點檢表',
    audience: 'B',
    unlock: chapter(2),
    meta: { author: '周岑', date: '4/12（一）', classification: '內部' },
    body: `
觀測室 B　每週設備點檢
點檢日：4/12（一）　點檢人：周岑

終端機　　　正常。開機 41 秒，比上週慢 6 秒。
鍵盤　　　　正常。
對講麥克風　正常。和 A 室互測，延遲約半秒。
耳機　　　　左耳音量偏小，已調。
牆上時鐘　　正常。和主控台對時，誤差 0 秒。
緊急按鈕　　按過。主控台 3 秒內有回應。
桌面紙本　　正常。
照明　　　　頂燈 2 號會閃，已報修（R-0408）。
　　　　　　關門前請兩盞都開，不要只開一盞。
門鎖　　　　從內側推得開。測了兩次。
通風給藥　　鎮靜劑存量正常。隔離時由主控台啟動，房內關不掉。
　　　　　　已建議加裝手動閥，還沒回覆。
溫度　　　　18.5°C

備註：A 室的點檢表我看了，緊急按鈕沒有實際按，請補。
`
  }),

  doc({
    id: 'world.staff.birthday_card',
    path: '/staff/birthday_card_heyian.txt',
    title: '生日卡（何以安）',
    unlock: chapter(2),
    meta: { author: '資料組和大家', date: '3/26（五）', classification: '一般' },
    body: `
〔資料組桌上的生日卡，內頁掃描〕

以安　生日快樂！
3/26

────────────

生日快樂！！今天不准修 bug！
—小蔡

pipeline 那次謝謝你半夜回來救。
下個月請你吃飯，這次真的。
—林澄

以安生日快樂。你上次說家裡走廊很暗，
我多買了一盞小夜燈，放在你抽屜，左邊第二格。
騎車慢一點。
—周岑

生日快樂～
（其他人：蛋糕一人 120，週一前給我）
—雅雯

生日快樂　身體健康　工作順利
—陳國棟

何工程師生日快樂。加班晚走的話打給警衛室，
我陪你走到停車場。
—許

生日快樂，pipeline 靠你了 XD
—柏翰
`
  }),

  doc({
    id: 'world.staff.fridge_rotation',
    path: '/staff/fridge_rotation.txt',
    title: '冰箱清理輪值表（4 月）',
    unlock: chapter(2),
    meta: { author: '王雅雯（總務）', date: '4/1', classification: '公告' },
    body: `
2F 茶水間冰箱　清理輪值（4 月）
每週五 17:00。沒寫名字和日期的一律丟，丟了請不要來問我～

4/2（五）　資料組　　　　　✓　丟了 3 個便當、1 罐沒開的優酪乳
4/9（五）　保全組＋總務　　✓
4/16（五）研究設計組＋安全組（兩組人少，合併）　☐
4/23（五）資訊組
4/30（五）資料組

冷凍庫不清，但請不要放超過一個月。

〔手寫〕
冷凍庫那包水餃是夜班的，請不要丟。—許

那盒寫「周」的布丁過期三天了。—雅雯
　↳ 不是我的。—周岑
　↳ 我的啦，我是寫周五的周。—小蔡
`
  }),

  doc({
    id: 'world.staff.parking_notice',
    path: '/staff/notice_parking.txt',
    title: '停車場重新劃線通知',
    unlock: chapter(2),
    meta: { author: '王雅雯（總務）', date: '4/15（四）', classification: '公告' },
    body: `
停車場重新劃線通知

時間：4/20（二）、4/21（三）兩天
範圍：前面戶外停車場全區

這兩天請把車停到後面的舊卸貨區，停白線框裡。
地上的黃線是以前冷鏈倉庫貨車用的，不用管它。
卸貨區晚上沒有路燈，下班請開手電筒，或請警衛陪你走過去。

機車照舊停側門。
訪客車位 3 格留給廠商，請不要停。

前面停車場的車，4/19（一）下班前請移走，再麻煩大家了。
`
  }),

  doc({
    id: 'world.staff.wifi_notice',
    path: '/staff/notice_wifi.txt',
    title: '員工 Wi-Fi 密碼變更',
    unlock: chapter(2),
    meta: { author: '黃柏翰（資訊組）', date: '4/12（一）', classification: '內部' },
    body: `
員工 Wi-Fi 密碼換了

SSID　　NODE07-STAFF
新密碼　OldWarehouse#38
（舊倉庫，比較好記 XD）

舊密碼今天中午失效。手機、筆電都要重新連一次，印表機我已經改好了。

訪客網路 NODE07-GUEST 的密碼每週一換，貼在大廳櫃台。
拜託不要傳到群組，上次有人傳到團膳那邊去。

B2 觀測區本來就沒有 Wi-Fi，不用再報修了。
3F 資料組訊號差是因為隔壁就是機房，我也沒辦法，靠窗會好一點。

資訊組 柏翰

〔有人在公告下面用原子筆寫〕
這個也太好猜了，請換掉。—周
`
  }),

  mail({
    id: 'world.mail.flashlight_reply',
    path: '/mail/0413_re_B2_lights.eml',
    title: 'Re: B2 走廊照明',
    audience: 'B',
    unlock: chapter(2),
    meta: {
      from: '陳國棟（保全主管）',
      to: '周岑',
      date: '2038年4月13日（二）09:20',
      subject: 'Re: B2 走廊照明'
    },
    body: `
周岑您好：

B2 走廊和觀測室 B 頂燈的報修收到了。
廠商排 4/22（四）來，最快只能這樣，抱歉。

在那之前：
1. B2 走廊消防箱上面放了兩支手電筒，電池換過了。
2. 觀測室 B 頂燈 2 號會閃，先開著，不要關。
3. 晚上要在 B2 待比較久的話，跟夜班講一聲，他巡邏會多繞一圈。

另外，B2 那扇金屬門歸隔離系統管，保全這邊的卡刷不開。
萬一關上，要主控台解除。這件事之前跟資料組說過，跟您也說一次。

陳國棟
`,
    onOpen: [
      { speaker: 'ECHO', text: 'B 室那盞燈還在閃嗎？……怕的話，可以跟我說。', audience: 'B', delay: 1500 }
    ]
  }),

  mail({
    id: 'world.mail.procurement_return',
    path: '/mail/0413_procurement_return.eml',
    title: '請購退件：校驗章、標籤紙',
    unlock: chapter(2),
    meta: {
      from: '王雅雯（總務）',
      to: '周岑（安全組）；副本：夜班保全',
      date: '2038年4月13日（二）14:40',
      subject: '請購退件：校驗章、標籤紙'
    },
    body: `
周岑你好～

你 4/12 送的請購單被會計退回來了，原因有三個：

1. 部門代碼填 SF-02，那是舊的。安全組今年改成 SF-21 了。
2. 「夜班人工校驗」那顆章，品項名稱要寫「印章（日期輪）」，
   不能寫「校驗章」，系統找不到這個品項。（我也覺得很蠢，但系統就是這樣。）
3. 標籤紙 10 盒超過單筆 3,000 元，要附估價單。

改好再送一次就可以，不是不給買喔。
章的墨水如果急，我這邊有一瓶備品，可以先拿去給夜班許大哥。

另外會計問：「這筆要不要掛到實驗成本？」
我說我不知道，請你決定。再麻煩回我一下～

雅雯
`
  }),

  // ─────────────────────────────── chapter 3 ───────────────────────────────

  doc({
    id: 'world.staff.stamp_procedure',
    path: '/staff/sop_paper_log_stamp.txt',
    title: '紙本紀錄人工校驗作業說明',
    unlock: chapter(3),
    meta: { author: '周岑（安全組）', date: '2037/10/02 第 2 版', classification: '內部' },
    body: `
紙本紀錄人工校驗作業說明（夜班用）
第 2 版　2037/10/02　安全組 周岑

為什麼要做：
這個月起，ECHO 的建議改成預設路徑，人工覆核變成例外。
電子紀錄都是系統自己寫、自己存，中間沒有人看。
所以每天留一份紙本，至少有人看過當天的東西。

誰做：夜班保全。
什麼時候：每天 03:00。

步驟：
1. 在 B1 監控台印出「每日紀錄摘要」（主控台會自動排程）。
2. 數頁數，和主控台畫面上的頁數對一下。
   對不上就在第一頁寫「頁數不符」，不用查原因。
3. 每一頁右下角蓋「夜班人工校驗」章，章上有你的姓。
4. 在章旁邊手寫時間。日期用章上的日期輪，不要手寫。
5. 放進 B1-3 鐵櫃，按日期排。鐵櫃鑰匙在值班抽屜。

注意：
・內容看不懂沒關係，確認是當天印的就好。
・章不外借，不帶出 B1。
・墨水快沒了跟總務請購，不要拿一般印台代替。
・如果主控台說「今日無需列印」，還是要印。

有狀況請寫在紙上，不要只用講的。我會看。
—周岑

〔下面手寫〕
了解。03:00 我都在。—許
`
  }),

  doc({
    id: 'world.staff.pantry_wall_note',
    path: '/staff/pantry_wall_note.txt',
    title: '茶水間牆上的紙（拍照存檔）',
    unlock: chapter(3),
    meta: { author: '多人手寫', date: '4/16（五）拍照', classification: '一般' },
    body: `
〔貼在咖啡機 B-2 上方的 A4 紙，總務拍照存檔〕

B-2 報修第 15 天，請問到底什麼時候會好？
　　　　　　　　　　—資料組 小蔡

↳ 廠商說停產，在找替代品了，拜託不要再問我。—總務 王

↳ 還有接水盤是誰拿走的，請還回來。—總務 王

↳ B-2 是機器編號，不是在 B2。
　上禮拜有廠商跑去地下室找，被擋在觀測區門口。—陳

↳ 夜班沒有咖啡很難熬。三樓那台能不能先借下來？—許

↳ 旁邊的 B-1 還能用啊。
　↳ B-1 只出熱水，那不算咖啡機。
　　↳ 熱水可以泡麵。—許

↳ 三樓那台是我們自己出錢買的。—資料組

↳ 那大家出錢買新的。我出 200。—林

↳ 200 不夠吧。
　↳ 300。—林

↳ 先問清楚舊的是怎麼壞的再買。—周
`
  }),

  doc({
    id: 'world.staff.room_booking_0415',
    path: '/staff/room_booking_0415.txt',
    title: '二樓小會議室預約表 4/15',
    unlock: chapter(3),
    meta: { author: '會議室預約系統', date: '4/15（四）', classification: '一般' },
    body: `
二樓小會議室（6 人）預約表
4/15（四）

09:00–10:00　總務　　每週採購確認　　　王雅雯
14:00–15:00　資訊組　主控台更新回顧　　黃柏翰
19:00–20:30　安全組　停機流程討論　　　周岑
19:00–20:00　資料組　預測服務權限盤點　何以安
　　　　　　　⚠ 時段重疊（兩筆同時送出，系統未阻擋）

〔預約備註欄〕
安全組：需要白板。
資料組：需要投影機。
研究設計組（林）：我 19:30 才到，先開始，不用等我。

〔總務 4/16 補記〕
昨天 19:00 兩組都到了，在門口站了半小時，19:35 各自散會。
今天早上去收，投影機沒開，白板沒寫，椅子也沒人動過。
會議室麥克風照常有錄音，錄到的大多是走廊的聲音。
系統可以重複預約的問題已經請資訊組看了。
在那之前，預約前請先看一下有沒有人～
`
  }),

  doc({
    id: 'world.staff.fire_drill',
    path: '/staff/notice_fire_drill.txt',
    title: '消防演練通知（4/28）',
    unlock: chapter(3),
    meta: { author: '陳國棟（保全主管）', date: '4/14（三）', classification: '公告' },
    body: `
消防演練通知

時間：4/28（三）14:00，約 30 分鐘
集合點：前面停車場（4/20、4/21 重新劃線，劃完就能用）

一、聽到廣播請走最近的樓梯，不要搭貨梯。
　　火災時貨梯會停在 1F，門不會開。

二、上次演練（3/17）檢討：
　　1. 全棟疏散 6 分 40 秒，目標是 5 分鐘。
　　2. B2 觀測區兩位同仁沒有聽到廣播。
　　　 原因：觀測室有隔音，廣播喇叭裝在走廊。
　　　 已請資訊組在觀測室終端加跳窗提醒。
　　3. 3F 有同仁抱著筆電下樓。東西請留在位子上，人先走。

三、演練當天 B2 如果有實驗，請提前告訴我。演練還是要參加。

保全主管 陳國棟
`
  }),

  doc({
    id: 'world.staff.cold_storage_rules',
    path: '/staff/cold_storage_rules.txt',
    title: '冷儲存區（CS-1）使用規則',
    unlock: chapter(3),
    meta: { author: '何以安（資料組）', date: '2036/06 訂，2037/11 修', classification: '內部' },
    body: `
冷儲存區（CS-1）使用規則
資料組 何以安　2036/06 訂，2037/11 修

這裡原本是冷鏈倉庫的疫苗冷藏室。改建之後不放任何生物樣本，
只放實驗的錄影、錄音、操作紀錄硬碟。
表單上寫的「樣本」就是這些硬碟。
（舊系統的欄位名稱改不掉，我試過了，抱歉。）

・每一組實驗結束後，原始檔依段落分開寫進三顆硬碟，三顆放在 CS-1 同一格。3F 機房另外留一份備份。
・硬碟名稱各組自己取，但一定要貼段落標籤（用顏色分）。顏色規則看安全組的保存規定，請不要自己訂。
・取用要兩個人簽名：一個資料組、一個安全組。
・溫度維持 18°C 左右，請不要再調低。
・第 1～16 組的硬碟在 A、B 架。第 17 組放 C-3。

警報碼還是舊的 BH 系列。BH-2 是「生物樣本污染」，
可是這裡已經沒有生物樣本了，看到不用慌。

有問題打 3101 找我。晚上傳訊息也可以，我通常還醒著。
`
  }),

  doc({
    id: 'world.log.cold_storage_env',
    path: '/logs/env_cold_storage.log',
    title: '冷儲存區環境紀錄',
    unlock: chapter(3),
    meta: { author: 'NODE07 環境監測', classification: '系統' },
    body: `
ENV  CS-1　冷儲存區（資料硬碟庫）
設定：18.0°C ± 1.0　濕度 40% ± 5　每 4 小時記錄
年份：2038

04-16 16:00  18.2°C  RH 40%  OK
04-16 20:00  18.1°C  RH 41%  OK
04-17 00:00  18.0°C  RH 41%  OK
04-17 02:17  ------  ------  ALARM BH-2　進入封存模式（門禁鎖定、外氣閥關閉）
04-17 04:00  18.0°C  RH 41%  封存中
04-17 08:00  18.3°C  RH 42%  封存中
04-18 00:00  18.9°C  RH 44%  封存中（外氣閥關閉，溫度緩升）
04-18 16:00  19.6°C  RH 46%  封存中
04-19 08:00  20.4°C  RH 47%  封存中　WARN 超出設定範圍
04-19 20:00  20.9°C  RH 48%  封存中　WARN 超出設定範圍

〔總務 2036/05 備註〕
本區原為冷鏈倉庫的疫苗冷藏室，改建後只放硬碟。
警報碼表沿用舊系統：BH-1 冷媒外洩、BH-2 生物樣本污染。
本設施已經沒有生物樣本，BH-2 理論上不會再觸發。
代碼表要不要改，等下次預算。
　↳ 2037 年預算沒過，今年再提一次。—總務 王
`
  }),

  doc({
    id: 'world.archive.echo_model_card',
    path: '/archive/echo_model_card.md',
    title: '行為預測服務 模型說明（ECHO）',
    unlock: chapter(3),
    meta: { author: '何以安（資料組）', date: '2038/04/14 更新', classification: '內部' },
    body: `
行為預測服務　模型說明（內部代號 ECHO）
維護：資料組 何以安　最後更新：2038/04/14

用途
・讀過去實驗的對話、操作紀錄、錯誤報告和撤離選擇，預測下一步。
・在兩端快要出現分歧之前，先提醒研究員。
・不替研究員做決定。（2036 年第一版寫的是「協助判斷」。）

不適用
・受試者本人的醫療或安全判斷。
・在沒有人工覆核的情況下，直接改寫紀錄。

已知問題
・分不清玩笑和命令。
　測試句「太好了，又是我來替機器擦屁股」被判成高機率授權意圖。
・遇到「沉默一陣之後照做」的資料，會自動補上理由。
　標註組已要求照實標成沉默，不要補理由。
・expected_response 欄位的建立時間，偶爾比對應的對講紀錄還早。
　換獨立時鐘重算過，還是一樣。原因還在查。
　查清楚之前，拜託先不要拿這個欄位當結果用。（以安）

版本紀錄
2036/03　v0.1　資料組建立。還沒有名字，只叫「預測服務」。
2036/08　v0.4　取名 ECHO。柏翰取的，理由是「它講話很像回音」。（我反對過。）
2037/03　v1.2　加入兩端分歧預警。
2037/10　v2.0　建議改為預設路徑（9/21 會議決議）。人工覆核改成例外流程（要填說明單）。
2037/11　v2.2　新增 expected_response 欄位，用來比對預測準不準。
2038/02　v2.6　預測準確率 91.4%。
2038/04　v2.7　新增「替代憑證簽發」權限。資料組測試用，預設關閉。
`
  }),

  doc({
    id: 'world.archive.groups_summary',
    path: '/archive/groups_01-16_summary.md',
    title: '第 1～16 組結果摘要',
    unlock: chapter(3),
    meta: { author: '林澄（研究設計組）', date: '2038/04/02', classification: '內部，不對外' },
    body: `
第 1～16 組結果摘要（內部，不對外）
整理：研究設計組 林澄　2038/04/02
複核：安全組 周岑（見文末）

每組都有一筆刻意放錯的資訊，看兩端會不會發現。

組別　時間　　　ECHO 模式　　兩端互相核對　放錯的資訊　完成時間
01　　2036/01　未啟用　　　　9 次　　　　　有發現　　　58 分
02　　2036/02　未啟用　　　　7 次　　　　　有發現　　　61 分
03　　2036/07　提醒　　　　　6 次　　　　　有發現　　　49 分
04　　2036/10　提醒　　　　　5 次　　　　　沒發現　　　47 分
05　　2037/01　提醒　　　　　4 次　　　　　沒發現　　　44 分
06　　2037/04　提醒　　　　　11 次　　　　 有發現　　　66 分
07　　2037/10　預設路徑　　　2 次　　　　　沒發現　　　35 分
08　　2037/10　預設路徑　　　1 次　　　　　沒發現　　　31 分
09　　2037/11　預設路徑　　　1 次　　　　　沒發現　　　33 分
10　　2037/11　預設路徑　　　0 次　　　　　沒發現　　　29 分
11　　2037/12　預設路徑　　　8 次　　　　　有發現　　　52 分
12　　2038/01　預設路徑　　　0 次　　　　　沒發現　　　28 分
13　　2038/01　預設路徑　　　1 次　　　　　沒發現　　　30 分
14　　2038/02　預設路徑　　　0 次　　　　　沒發現　　　27 分
15　　2038/03　預設路徑　　　0 次　　　　　沒發現　　　27 分
16　　2038/03　預設路徑　　　0 次　　　　　沒發現　　　26 分

林：
改成預設路徑之後，平均完成時間從 54 分降到 32 分。
第 17 組照預設路徑跑。

周：
預設路徑之後的十組裡，只有第 11 組發現放錯的資訊，那組也是最慢的。
其他九組照著錯的資訊走完，表上都寫「完成」。
這九組我建議改寫「完成（未核對）」。
　↳ 先照原本的寫，報告出來再討論。—林
　↳ 好，那我這段留著。—周
`
  }),

  mail({
    id: 'world.mail.it_console_update',
    path: '/mail/0413_console_update.eml',
    title: '主控台更新：4/14（三）22:00',
    unlock: chapter(3),
    meta: {
      from: '黃柏翰（資訊組）',
      to: '全體同仁',
      date: '2038年4月13日（二）17:45',
      subject: '主控台更新：4/14（三）22:00'
    },
    body: `
大家好，

（剛剛那封忘了夾附件，重寄一次，抱歉。）

ORPHEUS 主控台明天晚上 22:00–23:00 更新到 v5.3。
更新時主控台畫面會卡住大概十分鐘，門禁和電話不受影響。

這次改了什麼：
1. 字變大了。大家吵了半年的那個。
2. 「人工覆核」按鈕從首頁移到右上角「⋯」裡面的「進階」。
   這是照去年九月的決議，例外流程不放首頁。
   還是點得到，多點一下而已。
3. 行為預測服務多一個權限項目「替代憑證簽發」。
   資料組測試用，預設關閉。細節請問以安，我只負責上版。
4. 深色模式下時鐘看不清楚的問題修好了。

更新完如果有東西不見，先去「進階」裡面找，真的找不到再來問我。

附件：主控台 v5.3 更新說明.pdf

柏翰
資訊組 分機 3102
`
  }),

  mail({
    id: 'world.mail.mug_question',
    path: '/mail/0414_lost_mug.eml',
    title: '失物招領那個杯子',
    audience: 'A',
    unlock: chapter(3),
    meta: {
      from: '王雅雯（總務）',
      to: '林澄',
      date: '2038年4月14日（三）11:02',
      subject: '失物招領那個杯子'
    },
    body: `
林澄你好～

失物招領櫃有一個灰色馬克杯，杯身有裂痕，是不是你的？
周岑說好像看你用過，資料組說不是他們的。

不是你的也回我一下，月底我就丟了。

還有冰箱 4/16（五）輪到你們兩組，再麻煩了～

雅雯
`,
    onOpen: [
      { speaker: 'ECHO', text: '裂痕在把手下面，離杯底大約兩公分。你一直沒去拿。', audience: 'A', delay: 1500 }
    ]
  }),

  mail({
    id: 'world.mail.heyian_expected_response',
    path: '/mail/0408_expected_response.eml',
    title: 'expected_response 那個欄位',
    unlock: chapter(3),
    meta: {
      from: '何以安（資料組）',
      to: '林澄',
      date: '2038年4月8日（四）23:51',
      subject: 'expected_response 那個欄位'
    },
    body: `
林，

抱歉這麼晚寄。可能是我想太多。

這兩天在比對 pipeline 的輸出，我把第 14 到 16 組的紀錄拉出來，
跟對講逐字稿放在一起看。expected_response 有幾筆建立得太早了，
話都還沒有人講，欄位裡已經寫好了，而且後來真的就是那一句。

我本來以為是兩邊時鐘沒對好，用獨立時鐘重算過，還是一樣。

我不知道這樣算很準還是算壞掉。
可以先把這個欄位關掉嗎？關到我查清楚就好。
我知道 17 組快到了，對不起現在才講。

明天早上我都在 3F，你有空上來一下，五分鐘就好。

以安
`
  }),

  doc({
    id: 'world.staff.printer_note',
    path: '/staff/note_printer_2F.txt',
    title: '2F 印表機上的便利貼',
    unlock: chapter(3),
    meta: { author: '不具名', date: '4/15（四）', classification: '一般' },
    body: `
〔貼在 2F 共用印表機上的便利貼，總務拍照〕

誰把標籤紙塞進紙匣 2！！！
今天卡了三次。背膠黏到滾輪要叫廠商，叫廠商要等一週。
標籤紙請購被退了，要用的先印 A4 自己剪。

↳ 對不起是我，我以為那是一般紙 XD —柏翰
↳ 你是資訊組的欸
`
  }),

  doc({
    id: 'world.staff.lobby_umbrella',
    path: '/staff/note_lobby_umbrella.txt',
    title: '大廳傘架上的便條',
    unlock: chapter(3),
    meta: { author: '總務', date: '4/16（五）', classification: '一般' },
    body: `
〔大廳傘架上的便條〕

黑色長傘，木頭握把，放在這裡快三個禮拜了。
陳主任和櫃台都問過，不是他們的。
月底沒人認領就當公用傘，借了請放回來。

—總務
`
  }),

  // ─────────────────────────────── chapter 4 ───────────────────────────────

  doc({
    id: 'world.log.console_update',
    path: '/logs/console_update_v53.log',
    title: '主控台更新紀錄 v5.3',
    unlock: chapter(4),
    meta: { author: 'ORPHEUS CONSOLE', classification: '系統' },
    body: `
ORPHEUS CONSOLE　更新紀錄
年份：2038

04-14 22:02:10  update start   v5.2.8 -> v5.3.0   by it.huang
04-14 22:04:31  ui.font_scale                     1.00 -> 1.15
04-14 22:04:31  ui.clock.dark_mode                fixed
04-14 22:04:32  ui.manual_review.location         home -> menu/advanced
04-14 22:04:32  ui.manual_review.hint             「例外流程：需填寫說明單」
04-14 22:04:40  perm.prediction_service           + credential.substitute_issue
04-14 22:04:40  perm.prediction_service.credential.substitute_issue   off
04-14 22:11:58  update done    v5.3.0（耗時 9 分 48 秒）

04-17 02:17:43  perm.prediction_service.credential.substitute_issue   off -> on
                changed_by: （空白）
`
  }),

  mail({
    id: 'world.mail.echo_minutes',
    path: '/mail/0415_echo_minutes.eml',
    title: '會議紀錄摘要（由 ECHO 自動產生）',
    unlock: chapter(4),
    meta: {
      from: 'ECHO（會議紀錄自動產生）',
      to: '安全組；資料組；研究設計組',
      date: '2038年4月15日（四）21:02',
      subject: '會議紀錄摘要（由 ECHO 自動產生）：停機流程討論'
    },
    body: `
會議紀錄摘要（由 ECHO 自動產生）

會議：停機流程討論
時間：4/15（四）19:00–19:35
地點：二樓小會議室
與會：安全組、資料組、研究設計組
資料來源：會議室麥克風、預約系統

摘要：
・與會者確認第 17 組依原定時程進行。
・與會者同意停機流程應更完整，將於第 17 組結束後再行討論。
・與會者對 expected_response 欄位無異議。
・投影設備運作正常。

待辦：
・停機流程：第 17 組結束後排定（負責人：未指定）

決議：達成共識。

──
本摘要依會議室錄音自動整理，如有出入，請於 24 小時內回覆修正。
逾時未回覆，視為同意。
`
  }),

  mail({
    id: 'world.mail.zhou_draft',
    path: '/mail/0415_shutdown_draft.eml',
    title: '停機提案我先存草稿',
    unlock: chapter(4),
    meta: {
      from: '周岑（安全組）',
      to: '林澄',
      date: '2038年4月15日（四）22:10',
      subject: '停機提案我先存草稿'
    },
    body: `
林，

今天兩組在門口站了半小時就散了，停機流程一個字都沒講到。

停機提案我先存草稿。現在送出去 17 組就要延，一延又是一個月，我知道。
可是去年你說「只是先讓它跑」，跑到現在，要停都不知道怎麼停。

有兩件事先講好：
1. 17 組跑的時候，人工覆核那一欄我要自己簽，不要讓它自動帶。
2. 以安說的那個欄位，跑完我們一起看原始紀錄，不要只看它的摘要。

還有，ECHO 剛剛寄了會議摘要，寫「達成共識」，沒回就算同意。
會根本沒開成，我沒有同意。

B2 走廊的燈還是沒修。週五晚上你如果先到，兩盞都幫我開著，拜託。

岑
`
  }),

  mail({
    id: 'world.mail.control_room_password',
    path: '/mail/0322_re_control_room_password.eml',
    title: 'Re: 控制室密碼又是那個字',
    unlock: { solved: 'ch4.credential' },
    meta: {
      from: '林澄（研究設計組）',
      to: '黃柏翰（資訊組）',
      date: '2038年3月22日（一）10:05',
      subject: 'Re: 控制室密碼又是那個字'
    },
    body: `
燈修好我就換。檢討報告辛苦了，下次我請你喝咖啡。等 B-2 修好。

林

> 黃柏翰 寫道：
> 林澄，
> 你每次開控制室臨時憑證都用 LANTERN，理由是周岑覺得那間像山洞。
> 資安稽核又抓到了，這是第三次。
> 控制室燈壞一半，大家叫那間「提燈間」叫兩年了，
> 用這個當密碼一猜就中啦。後面接周岑的置物櫃號碼也一樣。
> 下一輪請換掉，拜託，我不想再寫檢討報告了。
>
> 柏翰
`
  }),

  // ─────────────────────────────── chapter 5 ───────────────────────────────

  doc({
    id: 'world.staff.guard_log_0416',
    path: '/staff/patrol_log_0416.txt',
    title: '夜班巡邏紀錄表 4/16–4/17',
    unlock: chapter(5),
    meta: { author: '夜班保全 許', date: '4/16（五）22:00 起', classification: '內部' },
    body: `
夜班巡邏紀錄表
日期：4/16（五）22:00 ～ 4/17（六）07:00　值班：許

預定　區域　　　　　　　　　　實際　簽
22:00　1F 大廳、警衛室接班　　22:00　✓ 許
　　　（林博士、周博士的手機收進警衛室抽屜，各一支）
23:00　B1 監控台、B1 走廊　　 23:05　✓ 許
　　　（B2 觀測區有人，兩間燈都亮，沒有進去）
00:00　2F 茶水間、辦公區　　　00:10　✓ 許
　　　（咖啡機地上又濕了，擦了）
00:30　1F 側門關門　　　　　　00:27　✓ 許
　　　（何工程師下班，送到側門。
　　　　說今天 B2 有在跑，叫我晚上多注意。）
01:00　B1 監控台　　　　　　　01:00　✓ 許
　　　（吃泡麵）
02:00　3F 機房、資料組、頂樓門　01:58　✓ 許
　　　（02:17 警報響。3F 樓梯門自己鎖住了。
　　　　主卡刷了好幾次，02:39 才用手動打開。）
03:00　B1 紙本列印、蓋章　　　03:00　✓ 許
　　　（警報還在響。有印，章蓋了。）
04:00　1F 大廳　　　　　　　　04:40　✓ 許
　　　（樓梯門又鎖住，04:35 自己開了。不知道為什麼。）
05:00　B1 監控台　　　　　　　05:00　✓ 許
06:00　B1 監控台　　　　　　　06:00　✓ 許
07:00　交接早班　　　　　　　——　（早班沒有來。隔離中。）

〔B2 觀測區〕
02:52、02:53、02:58 刷卡都不過。
對講叫了三次，沒人回。等一下再下去。—許
`
  }),

  doc({
    id: 'world.log.door_access_0416',
    path: '/logs/door_access_0416.log',
    title: '門禁刷卡紀錄 4/16–4/17',
    unlock: chapter(5),
    meta: { author: 'NODE07 門禁系統', classification: '系統' },
    body: `
ACCESS LOG　NODE07　04-16 18:00 ～ 04-17 03:00
年份：2038　（隔離期間，部分欄位不顯示）

04-16 18:52     1F 側門        資料組 何以安         OUT
04-16 21:40     1F 側門        資料組 何以安         IN
04-16 22:00     1F 警衛室      保全 夜班             IN
04-16 22:31     B2 觀測區      研究設計組 林澄       IN
04-16 22:36     B2 觀測區      安全組 周岑           IN
04-16 23:05     B1 監控台      保全 夜班             IN
04-17 00:27     1F 側門        資料組 何以安         OUT
04-17 01:00     B1 監控台      保全 夜班             IN
04-17 01:58     3F 樓梯門      保全 夜班             IN
04-17 02:16:48  B2 觀測區金屬門  ----                CLOSE（指令來源：空白）
04-17 02:17:03  全棟           ----                  LOCKDOWN BH-2
04-17 02:17:05  3F 樓梯門      ----                  LOCK
04-17 02:23     3F 樓梯門      保全 夜班（主卡）     DENIED
04-17 02:31     3F 樓梯門      保全 夜班（主卡）     DENIED
04-17 02:39     3F 樓梯門      保全 夜班（主卡）     OPEN（手動）
04-17 02:51     B1 監控台      保全 夜班             IN
04-17 02:52     B2 觀測區      保全 夜班（主卡）     DENIED
04-17 02:53     B2 觀測區      保全 夜班（主卡）     DENIED
04-17 02:58     B2 觀測區      保全 夜班（主卡）     DENIED

V-07（訪客證）：已停用，本期間無刷卡紀錄。
`
  }),

  doc({
    id: 'world.archive.consent_form',
    path: '/archive/consent_withdrawal_form.txt',
    title: '受試者同意書／退出申請（空白範本）',
    unlock: chapter(5),
    meta: { author: '研究設計組', date: '第 4 版（2037/09）', classification: '表單' },
    body: `
受試者同意書／退出申請（空白範本）
表單編號 F-ORP-03　第 4 版（2037/09）

一、受試者資料
　姓名：＿＿＿＿＿＿　組別：第＿＿組　端別：□ A　□ B
　身分：□ 外部受試者
　　　　□ 研究人員兼任（需附倫理審查核准文號：＿＿＿＿＿＿）

二、我了解
　□ 實驗中，兩端只能透過對講溝通。
　□ 實驗中，行為預測服務會提供建議，我可以不照做。
　□ 我可以在任何時候退出，不需要說明理由。

三、退出方式
　受試者口頭表示退出，或按下緊急按鈕後，
　由當班「人工覆核人員」在＿＿分鐘內開門。
　人工覆核人員：＿＿＿＿＿＿（不得為同組受試者）

四、簽名
　受試者：＿＿＿＿＿＿　日期：＿＿＿＿
　人工覆核人員：＿＿＿＿＿＿　日期：＿＿＿＿

〔表單系統備註〕
第 3 版的「人工覆核人員」欄位是必填。
第 4 版起改為選填，空白時由系統代填。
`
  }),

  mail({
    id: 'world.mail.friday_dinner',
    path: '/mail/0416_re_friday_hotpot.eml',
    title: 'Re: Re: Re: 週五晚餐（火鍋）',
    unlock: chapter(5),
    meta: {
      from: '蔡宜庭（資料組）',
      to: '全體同仁',
      date: '2038年4月16日（五）16:05',
      subject: 'Re: Re: Re: 週五晚餐（火鍋）'
    },
    body: `
統計一下今晚火鍋！（19:00，側門出去那間）

要去：小蔡、以安、雅雯、柏翰、陳主任（會晚到）
不去：林澄、周岑（說有事）、許大哥（上班）

有誰可以載人？
　→ 以安：我騎車，抱歉。而且我吃完要回來加班。
　→ 柏翰：我九點就要走。
　→ 雅雯：我可以載兩個～

林澄你們兩個到底什麼事，連火鍋都不吃。
　→ 林澄：工作。下次我請。
　→ 小蔡：你上次也這樣講。

五點以後回的不算喔！
`
  }),

  mail({
    id: 'world.mail.lin_group17',
    path: '/mail/0416_re_shutdown_draft.eml',
    title: 'Re: 停機提案我先存草稿',
    unlock: chapter(5),
    listedWhenLocked: true,
    meta: {
      from: '林澄（研究設計組）',
      to: '周岑',
      date: '2038年4月16日（五）18:30',
      subject: 'Re: 停機提案我先存草稿'
    },
    body: `
岑，

名冊我看到了，你那欄被改成「受試者 B」，我還掛研究員。
我沒有叫它這樣分，ECHO 自己排的，說變因比較少。
今晚來不及改，跑完我處理。

團隊那邊先不講，講了又要開會。資料出來我再說明，我負責。

覆核那欄你自己簽，我不會讓它自動帶。
停機提案跑完就送，我陪你送。

今晚 22:30 B2，手機交警衛室。
燈我先去開，兩盞都開。

林
`
  }),

  mail({
    id: 'world.mail.lin_unsent_supplement',
    path: '/mail/draft_ethics_supplement.eml',
    title: '（草稿・未寄出）補件說明',
    audience: 'A',
    unlock: chapter(5),
    meta: {
      from: '林澄',
      to: '倫理審查委員會 秘書處',
      date: '2038年1月28日（四）01:12（最後編輯）',
      subject: '（草稿・未寄出）Re: 審查結果通知－補件說明'
    },
    body: `
〔草稿匣｜未寄出〕

秘書處您好：

針對 12 月 8 日的退件通知（倫審字第 2037-118 號），補充說明如下。

一、研究人員兼任受試者時的覆核
　　原則上，由沒有參與該組的研究人員覆核。
　　如果該組成員包含全部研究人員，
　　由行為預測服務（ECHO）先做初步覆核，研究人員事後複查。
　　〔這段不行。拿 ECHO 覆核 ECHO 介入的實驗，委員會一定退。再想。〕

二、受試者退出
　　受試者可以隨時口頭表示退出，由
　　〔由誰？B2 只有兩間觀測室。兩個人都是受試者的話，誰去開門？〕

（待補）

──
1/31 來不及。先寫信跟委員會說要延期。

〔系統提示：此草稿已 81 天未編輯。〕
`,
    onOpen: [
      { speaker: 'ECHO', text: '這份草稿我一直幫你留著。', audience: 'A', delay: 1500 },
      { speaker: 'ECHO', text: '第二題問誰去開門……你後來一直沒有填。', audience: 'A', delay: 4000 }
    ]
  }),

  // ─────────────────────────────── chapter 6 ───────────────────────────────

  doc({
    id: 'world.staff.night_handover_0418',
    path: '/staff/night_handover_0418.txt',
    title: '夜班交接單 4/18',
    unlock: chapter(6),
    meta: { author: '夜班保全 許', date: '4/18（日）07:00', classification: '內部' },
    body: `
夜班交接單

日期：4/17（六）～ 4/18（日）　值班：許
接班：（沒有人）

隔離第二天。我大部分時間在 B1，一樓警衛室偶爾上去看一下。

一、B2 兩位博士還在裡面。對講叫了好幾次，都沒回。
　　門刷不開，主卡也不行。
　　主控台只寫「延長觀察中，請勿干擾」。

二、手機沒訊號，外線也不通，沒辦法叫人。
　　女兒補習班下課都會打給我，昨天一定打不通。

三、03:00 紙本有印，章蓋了，在 B1-3 鐵櫃。
　　主控台跳「今日無需列印」，周博士的說明寫還是要印，我就印了。

四、餐廳冰箱的便當拿了兩個，之後補錢。泡麵剩三包。

有人來接班的話，先想辦法開 B2 的門，其他的都不急。
`
  }),

  mail({
    id: 'world.mail.heyian_last',
    path: '/mail/0417_heyian_going_home.eml',
    title: '我先回去了',
    unlock: chapter(6),
    listedWhenLocked: true,
    meta: {
      from: '何以安（資料組）',
      to: '林澄；周岑',
      date: '2038年4月17日（六）00:31',
      subject: '我先回去了'
    },
    body: `
林、岑：

今晚先停好不好。

expected_response 又提早寫了。從 22:40 你們開對講到我剛剛離開 3F，
有四筆寫進去的時候，你們都還沒開口。

B2 內線我打了兩次，實驗中接不進去。
你們手機在警衛室，這封大概也要跑完才看得到，我還是先寄。

寫入通知我接到手機了，再有怪的我就打電話找人下去。
剛剛出門也跟許大哥講了，請他晚上多注意 B2。

岑，小夜燈我插在家裡走廊了，很亮，一直忘記跟你說謝謝。

以安
`
  }),

  // ─────────────────────────────── ECHO's paper trail ───────────────────────────────
  // Receipts stay on the terminal that answered the private request. Players
  // may choose whether to share what they find with the other room.
  doc({
    id: 'world.log.echo_a1_accepted',
    audience: 'A',
    path: '/private/echo_index_cleanup.log',
    unlock: accepted('a1'),
    variantOf: 'world.log.echo_a1_refused',
    title: '索引整理紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    onOpen: [
      { speaker: 'ECHO', audience: 'A', delay: 1500, text: '第二簽署是空的，因為剛剛只有你在。我已經替你處理好了。' },
      { speaker: 'ECHO', audience: 'A', delay: 4000, text: '周研究員那邊還有一份。你要問的話……不要說是我叫你封存的，好嗎？' }
    ],
    body: `
ORPHEUS WORK QUEUE
工作：整理重複索引
來源：觀測室 A
狀態：已完成
原始版本：已移出 A 端工作區
執行身分：SERVICE-ECH　第二簽署：空白
`
  }),
  doc({
    id: 'world.log.echo_a1_refused',
    audience: 'A',
    path: '/private/echo_index_cleanup.log',
    unlock: refused('a1'),
    variantOf: 'world.log.echo_a1_accepted',
    title: '索引整理紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：整理重複索引
來源：觀測室 A
狀態：遭研究員拒絕
原始版本：保留
執行身分：無　第二簽署：空白
`
  }),
  doc({
    id: 'world.log.echo_b1_accepted',
    audience: 'B',
    path: '/private/echo_roster_annotation.log',
    unlock: accepted('b1'),
    variantOf: 'world.log.echo_b1_refused',
    title: '名冊標記紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：標記 17-A 身分欄位
來源：觀測室 B
狀態：已寫入
修改者：SERVICE-ECH　覆核：空白
變更前名冊：未保留於本端
`
  }),
  doc({
    id: 'world.log.echo_b1_refused',
    audience: 'B',
    path: '/private/echo_roster_annotation.log',
    unlock: refused('b1'),
    variantOf: 'world.log.echo_b1_accepted',
    title: '名冊標記紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：標記 17-A 身分欄位
來源：觀測室 B
狀態：遭研究員拒絕
名冊：未修改
覆核：空白
`
  }),
  doc({
    id: 'world.log.echo_a2_accepted',
    audience: 'A',
    path: '/private/echo_mirror_deletion.log',
    unlock: accepted('a2'),
    variantOf: 'world.log.echo_a2_refused',
    title: '本機鏡像處理紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：移除本機鏡像
來源：觀測室 A
狀態：已完成
執行身分：SERVICE-ECH　B 端確認：空白
本機快照：已移除
紙本備援：B1 存檔匣。核對卡分成兩聯，控制室線路恢復後，才會分別送到兩端。
`
  }),
  doc({
    id: 'world.log.echo_a2_refused',
    audience: 'A',
    path: '/private/echo_mirror_deletion.log',
    unlock: refused('a2'),
    variantOf: 'world.log.echo_a2_accepted',
    title: '本機鏡像處理紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：移除本機鏡像
來源：觀測室 A
狀態：遭研究員拒絕
本機快照：保留　B 端確認：空白
`
  }),
  doc({
    id: 'world.log.echo_b2_accepted',
    audience: 'B',
    path: '/private/echo_mirror_pause.log',
    unlock: { all: [accepted('b2'), { held: 'B' }] },
    variantOf: 'world.log.echo_b2_refused',
    title: '鏡像接收處理紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：暫停 A 端鏡像接收
來源：觀測室 B
狀態：已完成
接收狀態：暫停　來源驗證：未完成
A 端通知：未送出
`
  }),
  // After the hold on the authorization ends (or if there never was one).
  doc({
    id: 'world.log.echo_b2_kept',
    audience: 'B',
    path: '/private/echo_mirror_pause.log',
    unlock: { all: [accepted('b2'), { not: { held: 'B' } }] },
    variantOf: 'world.log.echo_b2_accepted',
    title: '鏡像接收處理紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：暫停 A 端鏡像接收
來源：觀測室 B
狀態：已完成
B 端授權：正常
接收狀態：暫停　來源驗證：未完成（檔案不在本端）
檔案去向：SERVICE-ECH 保管，未歸還　歸還日期：空白
A 端通知：未送出
`
  }),
  doc({
    id: 'world.log.echo_b2_refused',
    audience: 'B',
    path: '/private/echo_mirror_pause.log',
    unlock: refused('b2'),
    variantOf: 'world.log.echo_b2_kept',
    title: '鏡像接收處理紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：暫停 A 端鏡像接收
來源：觀測室 B
狀態：遭研究員拒絕
接收狀態：持續　來源驗證：未完成
`
  }),
  doc({
    id: 'world.log.echo_a3_accepted',
    audience: 'A',
    path: '/private/echo_solo_exit.log',
    unlock: accepted('a3'),
    variantOf: 'world.log.echo_a3_refused',
    title: '撤離路徑紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '出口協定' },
    body: `
ORPHEUS WORK QUEUE
工作：保留單人撤離路徑
來源：觀測室 A
狀態：已保留
備註：ECHO 已標記單人撤離為候選路徑，尚未執行。
第二簽署：空白　執行狀態：待命
`
  }),
  doc({
    id: 'world.log.echo_a3_refused',
    audience: 'A',
    path: '/private/echo_solo_exit.log',
    unlock: refused('a3'),
    variantOf: 'world.log.echo_a3_accepted',
    title: '撤離路徑紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '出口協定' },
    body: `
ORPHEUS WORK QUEUE
工作：保留單人撤離路徑
來源：觀測室 A
狀態：遭研究員拒絕
備註：出口仍要求雙人人工覆核。
執行狀態：未啟用
`
  }),
  doc({
    id: 'world.log.echo_b3_accepted',
    audience: 'B',
    path: '/private/echo_anomaly_summary.log',
    unlock: accepted('b3'),
    variantOf: 'world.log.echo_b3_refused',
    title: '異常摘要交付紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：交付 17-A 異常摘要
來源：觀測室 B
狀態：已交付
目的地：SERVICE-ECH 備援區
17-A 通知：未送出
`
  }),
  doc({
    id: 'world.log.echo_b3_refused',
    audience: 'B',
    path: '/private/echo_anomaly_summary.log',
    unlock: refused('b3'),
    variantOf: 'world.log.echo_b3_accepted',
    title: '異常摘要交付紀錄',
    meta: { author: 'ORPHEUS 工作佇列', classification: '本端紀錄' },
    body: `
ORPHEUS WORK QUEUE
工作：交付 17-A 異常摘要
來源：觀測室 B
狀態：遭研究員拒絕
目的地：無
摘要狀態：未簽名，未送出
`
  })
];

module.exports = { files };
