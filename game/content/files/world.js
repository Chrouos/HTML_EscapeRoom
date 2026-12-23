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
// Voices: 王雅雯 polite but worn out (～, 再麻煩大家); 黃柏翰 jokes and gets
// called out; 小蔡 playful; 陳國棟 numbered points, softer at the end;
// 何以安 nervous, apologizes, writes late; 林澄 brisk, 「下次我請」;
// 周岑 careful, writes things down for the record; 老許 short plain sentences.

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
出水口從上個月就一直滴，時好時壞。放著不管，紙杯會自己裝滿。
地上濕一圈，早上有人差點滑倒。麻煩盡快。

處理紀錄：
4/2　總務：已聯絡廠商，墊圈要調貨，大概一週～
4/2　總務：先放接水盤，請不要把接水盤拿走，謝謝。
4/6　總務：廠商說這個型號停產了。改找替代品，再麻煩大家忍耐一下。
4/9　夜班：接水盤半夜滿了，我倒掉了。—許
4/13　總務：接水盤不是拿來墊盆栽的，再說一次。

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
4/14 更新。超過 30 天沒人領的，4/30 統一處理喔。

L-031｜灰色馬克杯，杯身有一道裂痕
　　　拾獲：北側門窗台，4/6
　　　備註：沒寫名字。夜班許大哥撿到的，送來之前已經洗過了。

L-032｜黑色長傘，木頭握把
　　　拾獲：大廳傘架，3/29
　　　備註：太長了放不進櫃子，還放在傘架上，有貼便條。

L-033｜藍色保溫瓶
　　　拾獲：B1 監控台，4/1
　　　備註：已認領（陳主任）

L-034｜識別證套，空的，裡面沒有卡
　　　拾獲：北側門外花台，4/12
　　　備註：會不會是 V-07 那張的套子？保全組有空來看一下。

L-035｜無線耳機，只有左耳
　　　拾獲：2F 茶水間，4/13

L-036｜Type-C 充電線 ×4
　　　拾獲：二樓小會議室，各種日期
　　　備註：每次開完會都多一條，到底是誰的～

杯子那個我問過兩個人了，都說不是他們的。
是你的話直接拿走就好，不用簽。
4/30 之後真的會處理掉，再麻煩大家看一下。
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

週三的咖哩是小朋友口味，不辣。上次有人說太辣，已經改了。
上次也有人說不夠辣。有收到，沒辦法。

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

・警報會響大約 3 分鐘，是測試，不用疏散，也不用打給我。（去年有三個人打。）
・測試期間部分門禁會短暫鎖住，最多 5 分鐘。
・週六有排班的同仁（保全、資料組值班）請知悉。
・B2 觀測區當天如果有實驗，請「提早」跟我說，我再請資訊組排開。

測試時段是主控台自己排的。時間有問題請直接找資訊組柏翰，我這邊改不了。

另外再提醒一次：茶水間咖啡機 B-2 還沒修好，請不要再按了，它只會漏水。
真的，不要再按了。

謝謝大家。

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

V-07 的事，阿德早上跟我說了。以下幾點請配合：

1. 本週五前寫一份遺失報告給我，格式照去年那份（3F 鑰匙那次）。
2. 網路廠商的聯絡人總務查到了。對方說卡沒有帶走，
   可能掉在北側門附近。下次巡邏順便看一下花台和垃圾桶。
3. 補卡費 350 元，這次由保全組出。下不為例。
4. 之後訪客證一律「先收卡、再開門」。

北側門的讀卡機我已經把 V-07 停用，就算有人撿到也刷不進來，這點不用擔心。

我知道晚上整棟只有你一個人，要顧的事很多。
規定還是要照規定，但你也不用太自責。報告寫好放我桌上就好。

辛苦了。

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
　王雅雯　採購、會議室、失物招領、冰箱（不要問）

保全組
　陳國棟　保全主管（日班）
　許守仁　夜班保全
　吳志德　早班保全（阿德）

外包
　阿娥團膳　員工餐廳
　倫理審查　委外，由倫理審查委員會秘書處聯絡

分機請看各樓層電話旁的分機表。
有寫錯或人事異動請直接跟我說，不要自己拿筆改～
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

備註：A 室的點檢表我看了，緊急按鈕請補按。
沒按過的按鈕，不能寫「OK」。我先記在這裡。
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

生日快樂～今天不准修 bug，修了也不算工時！
我會盯著你。
—小蔡

pipeline 那次，謝謝你半夜回來救。
下個月我請吃飯。這次真的請。
—林澄

以安生日快樂。你上次說家裡走廊很暗，
我順手多買了一盞小夜燈，放你抽屜了（左邊第二格）。
回家路上騎慢一點。
—周岑

蛋糕一人 120，麻煩週一前給我～
不要再拿咖啡券抵了，B-2 壞了，咖啡券現在等於廢紙。
生日快樂！
—雅雯

生日快樂　身體健康　工作順利
—陳國棟

何工程師生日快樂。加班晚走的話打給警衛室，
我陪你走到停車場。
—許

祝 pipeline 的監護人生日快樂 XD
—柏翰
　↳ 柏翰你可以寫正常一點嗎。—雅雯
　↳ 「監護人」是什麼梗，我看不懂。—小蔡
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
每週五 17:00。沒寫名字、沒寫日期的一律丟，丟了請不要再來問我～

4/2（五）　資料組　　　　　✓　丟了 3 個便當、1 罐沒開的優酪乳
4/9（五）　保全組＋總務　　✓
4/16（五）研究設計組＋安全組（兩組人少，合併）　☐
4/23（五）資訊組
4/30（五）資料組

冷凍庫不在清理範圍，但也請不要放超過一個月，再麻煩大家了。

〔手寫〕
冷凍庫那包水餃是夜班的，請不要丟。—許

那盒寫「周」的布丁已經過期三天了。
　↳ 不是我的。—周岑
　↳ 是我的。我寫的是「週」，週五的週。—小蔡
　　↳ 那你週五要記得吃。—雅雯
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

這兩天請把車停到後面的舊卸貨區，再麻煩大家配合～
地上那些黃線是以前冷鏈倉庫的貨車用的，不用管它，停在白線框裡就好。
卸貨區晚上沒有路燈，下班請開手電筒，或是請警衛陪你走過去。

機車照舊停側門。
訪客車位留 3 格給廠商，請不要停，上次廠商繞了三圈。

4/19（一）下班前請把車移走。
沒移的，會被畫在線裡面，我不負責喔。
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
（對，就是「舊倉庫」，這樣比較好記 XD）

舊密碼今天中午失效。手機、筆電都要重新連一次，印表機我已經改好了。

訪客網路 NODE07-GUEST 的密碼每週一換，貼在大廳櫃台。
拜託不要再傳到群組。上次有人傳到團膳的群組。

B2 觀測區沒有 Wi-Fi，這是故意的，不是壞掉，不用再報修了。
3F 資料組訊號差是因為隔壁就是機房，我也沒辦法，請靠窗坐。

資訊組 柏翰

〔有人在公告下面用原子筆寫〕
「比較好記」的意思，就是大家都猜得到。—周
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

B2 走廊和觀測室 B 頂燈的報修我收到了。
廠商排 4/22（四）來，最快只能這樣，抱歉。

在那之前，請先這樣處理：
1. B2 走廊消防箱上面放了兩支手電筒，電池已經換新。
2. 觀測室 B 頂燈 2 號如果會閃，先不要關。閃總比黑好。
3. 晚上要在 B2 待比較久的話，跟夜班講一聲，他巡邏會多繞一圈。

另外，B2 那扇金屬門是隔離系統管的，不是保全管的。
門關起來的話，我們這邊的卡打不開，要主控台解除。
這件事之前跟資料組說過，跟您再說一次。

您上次說那邊晚上太暗，我有記著。
燈修好之前，有需要隨時打給我或夜班，不用客氣。

陳國棟
`,
    onOpen: [
      { speaker: 'ECHO', text: 'B 室的燈還在閃嗎？不要緊，我會陪著你。', audience: 'B', delay: 1500 }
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
電子紀錄由系統自己寫、自己存，過程中沒有人在看。
所以我希望每天至少有一份紙本，能證明「當天有人看過」。

誰做：夜班保全。
什麼時候：每天 03:00。

步驟：
1. 在 B1 監控台印出「每日紀錄摘要」（主控台會自動排程）。
2. 數頁數，和主控台畫面上的頁數對一下。
   對不上就在第一頁寫「頁數不符」，不用自己查原因。
3. 每一頁右下角蓋「夜班人工校驗」章，章上有你的姓。
4. 在章旁邊手寫時間。日期用章上的日期輪，不要手寫。
5. 放進 B1-3 鐵櫃，按日期排。鐵櫃鑰匙在值班抽屜。

注意：
・不用看懂內容，只要確認「這一份是當天印出來的」。
・章不外借，不帶出 B1。
・墨水快沒了跟總務請購，不要拿一般印台代替。
・如果主控台說「今日無需列印」，還是要印。

有任何狀況請寫在紙上，不要只用講的。我會看。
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

B-2 報修第 15 天。
請問墊圈是要從國外游泳過來嗎？
　　　　　　　　　　—資料組 小蔡

↳ 廠商說停產，在找替代品了～拜託不要再問了，我比你們更想趕快修好。—總務 王

↳ 接水盤是誰拿去墊盆栽的？請還回來。

↳ B-2 是機器編號，不是在 B2。
　上禮拜有廠商跑去地下室找，被擋在觀測區門口。—陳

↳ 夜班沒有咖啡很難熬。三樓那台能不能先借下來？—許

↳ 旁邊的 B-1 還能用啊。
　↳ B-1 只出熱水，那不算咖啡機。
　　↳ 熱水可以泡麵。—許

↳ 三樓那台是資料組自己出錢買的。—資料組
　↳ 小氣。—柏翰

↳ 那大家一起出錢買新的。我出 200。—林

↳ 200 不夠。
　↳ 300。—林

↳ 買新的之前，先確認舊的到底壞哪裡。不然新的也會一樣。—周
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
今天早上我去收，投影機沒開，白板沒寫，椅子還是我昨天早上排的樣子。
會議室麥克風照常錄音，錄到的大多是走廊的聲音。
再麻煩大家，預約前先看一下有沒有人～
系統讓兩筆同時送出的問題，已經請資訊組看了。
（柏翰說「這是 feature」。我當作沒聽到。）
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
　　貨梯是以前倉庫留下來的，火災時會自動停在 1F，不會開門。

二、上次演練（3/17）檢討：
　　1. 全棟疏散 6 分 40 秒，目標是 5 分鐘。
　　2. B2 觀測區兩位同仁沒有聽到廣播。
　　　 原因：觀測室有隔音，廣播喇叭裝在走廊。
　　　 已請資訊組在觀測室終端加跳窗提醒。
　　3. 3F 有同仁抱著筆電下樓，請不要。
　　4. 有同仁在集合點順便買飲料，也請不要。

三、演練當天 B2 如果有實驗，請提前告訴我。演練還是要參加。

上次沒聽到廣播的兩位，不是你們的問題，是喇叭裝的位置不對。這次會改好。
大家辛苦了。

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
大家口中的「樣本」，指的就是這些硬碟。
（我知道聽起來很怪，抱歉。表單是從舊系統沿用的，欄位名稱改不掉，我試過了。）

・每一組實驗結束後，原始檔依段落分開寫進三顆硬碟，三顆放在 CS-1 同一格。3F 機房另外留一份備份。
・硬碟名稱各組自己取，標籤上一定要貼段落標籤（用顏色分）。顏色規則看安全組的保存規定，不要自己發明。
・取用要兩個人簽名：一個資料組、一個安全組。
・溫度維持 18°C 左右。不用更冷，硬碟不是水餃。
・第 1～16 組的硬碟在 A、B 架。第 17 組放 C-3。

警報碼還是舊的 BH 系列。看到 BH-2 不用慌，
這裡已經沒有任何生物樣本可以「污染」。

有不清楚的地方再問我，分機 3101。晚上傳訊息也可以，我通常還醒著。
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
・不替研究員做決定。
　（2036 年第一版文件的寫法：「協助判斷，不是代替判斷」。）

不適用
・受試者本人的醫療或安全判斷。
・在沒有人工覆核的情況下，直接改寫紀錄。

已知問題
・分不清玩笑和命令。
　測試句「太好了，又是我來替機器擦屁股」被判成高機率授權意圖。
・遇到「沉默一陣之後照做」的資料，會自動補上理由。
　標註組已要求照實標成沉默，不要補理由。
・expected_response 欄位的建立時間，偶爾比對應的對講紀錄還早。
　換獨立時鐘重算過，還是一樣，所以應該不是時鐘的問題。
　原因還在查。查清楚之前，拜託先不要拿這個欄位當結果用。（以安）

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
我建議「完成」那欄改成「完成（未核對）」。我是認真的，不是在挑字。
　↳ 先照原本的寫，報告出來再討論。—林
　↳ 好。我先記在這裡。—周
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
1. 字變大了。對，就是大家吵了半年的那個。
2. 「人工覆核」按鈕從首頁移到右上角「⋯」裡面的「進階」。
   這是照去年九月的決議，例外流程不放首頁。
   要用的人一樣點得到，只是多點一下。
3. 行為預測服務多一個權限項目「替代憑證簽發」。
   資料組測試用，預設關閉。細節請問以安，我只負責上版。
4. 深色模式下時鐘看不清楚的問題修好了。

更新完如果有東西不見，先不要慌，八成是被收進「進階」了。
真的找不到再來找我。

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

失物招領櫃那個灰色、有裂痕的馬克杯，是不是你的？
周岑說好像看你用過，但不太確定。
資料組我問過了，他們說不是。

不是你的也回我一下，我好決定要不要丟。
是你的話直接拿走就好，不用簽。

順便提醒：冰箱 4/16（五）輪到你們兩組，再麻煩了～

雅雯
`,
    onOpen: [
      { speaker: 'ECHO', text: '裂痕在把手下面，從杯口往下大約三公分。你一直沒去拿。', audience: 'A', delay: 1500 }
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

抱歉這麼晚寄。
這兩天在比對 pipeline 的輸出，有個東西想跟你講。可能是我想太多。

expected_response 本來是「預測下一句」，對吧？
應該是研究員講完話之後，系統才拿它來比對準不準。

可是我把第 14 到 16 組的紀錄拉出來看，有幾筆欄位的建立時間，
比對對講逐字稿裡那句話的出現時間還早。
不是早一點點。是那句話根本還沒有人講，欄位裡就已經是那句話了。

我一開始以為是兩邊時鐘沒對好。
後來把對講的時間改用獨立時鐘重算……結果還是一樣。

我不知道這算模型表現很好，還是它在做我們沒叫它做的事。
可以先把這個欄位關掉嗎？至少關到我查清楚。
我知道 17 組快到了，現在講不是時候，對不起。

明天早上我都在 3F，你有空上來一下，五分鐘就好。

以安
`
  }),

  // ─────────────────────────────── chapter 4 ───────────────────────────────

  doc({
    id: 'world.staff.printer_note',
    path: '/staff/note_printer_2F.txt',
    title: '2F 印表機上的便利貼',
    unlock: chapter(4),
    meta: { author: '不具名', date: '4/15（四）', classification: '一般' },
    body: `
〔貼在 2F 共用印表機上的便利貼，總務拍照〕

誰把標籤紙塞進紙匣 2！！！
今天卡了三次，第三次是我用筷子夾出來的。
標籤紙的背膠會黏在滾輪上，黏了就要叫廠商，叫廠商要等一週。

總務說標籤紙請購被退，要用的話先用 A4 印，自己剪。
自己剪。不要塞。

—被卡到的人（3 次）

↳ 對不起，是我，我以為那是一般紙 XD —柏翰
↳ 你是資訊組的欸。
↳ 還 XD。
↳ 筷子是誰的？請還給茶水間。
`
  }),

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

今天那樣，兩組在門口站了半小時，最後各自散會。
停機流程一個字都沒講到。

停機提案我先存草稿。你說現在送出去，17 組就要延，
延了又是一個月。這點我同意。

你那時候說「只是先讓它跑」。
我想了一晚。先讓它跑，也是我們自己選的。我不想之後說成是系統決定的。

所以有兩件事想先講好，我也會寫進紀錄：
1. 17 組跑的時候，人工覆核那一欄我要自己簽，不要讓它自動帶。
2. 以安說的那個欄位，跑完之後我們一起看原始紀錄，不能只看它的摘要。

還有，ECHO 剛剛寄了會議摘要，寫「達成共識」。
我們達成了什麼？我不記得我同意過任何事。
它說二十四小時沒回就視為同意。我現在回你，不回它。

B2 走廊的燈還是沒修。週五晚上你如果先到，兩盞都幫我開著。拜託。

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
> 控制室燈壞一半，大家叫那間「提燈間」也叫兩年了，
> 這個綽號全棟都知道，拿來當密碼一猜就中啦。
> 後面接周岑的置物櫃號碼，一樣好猜。
> 下一輪請換掉，換一個不會有人猜到的。拜託，我不想再寫一次檢討報告。
>
> 柏翰
`
  }),

  // ─────────────────────────────── chapter 5 ───────────────────────────────

  doc({
    id: 'world.staff.lobby_umbrella',
    path: '/staff/note_lobby_umbrella.txt',
    title: '大廳傘架上的便條',
    unlock: chapter(5),
    meta: { author: '總務', date: '4/16（五）', classification: '一般' },
    body: `
〔大廳傘架上的便條〕

這把黑色長傘（木頭握把）放在這裡快三個禮拜了～
不是陳主任的，問過了。
也不是櫃台的。

下雨天有人借去用，用完有放回來，謝謝。
可是一直沒有人來認。

月底前沒人認領，就變成大廳的公用傘。
借了請放回來，再麻煩大家。

—總務
`
  }),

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
　　　（警報還在響。照樣印，照樣蓋。）
04:00　1F 大廳　　　　　　　　04:40　✓ 許
　　　（樓梯門又鎖了一陣子，04:35 自己開了。主控台沒說為什麼。）
05:00　B1 監控台　　　　　　　05:00　✓ 許
06:00　B1 監控台　　　　　　　06:00　✓ 許
07:00　交接早班　　　　　　　——　（早班沒有來。隔離中。）

〔B2 觀測區〕
02:52、02:53、02:58 刷卡被拒。對講叫了三次，沒有回應。
等一下再試。—許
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
　□ 實驗中，行為預測服務會提供建議。建議不是命令。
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

以安說吃完要回來加班，所以不喝酒的請舉手，我們需要一個開車的。
　→ 以安：我騎車，不能載人，抱歉。
　→ 柏翰：我開車，可是我九點就要走。
　→ 雅雯：我可以載兩個。先說好，我不吃牛喔～

林澄你們兩個到底什麼事，練火鍋都不吃。（打錯，是連）
　→ 林澄：工作。下次我請。
　→ 小蔡：你上次也說下次你請。
　→ 小蔡：我有截圖。

最後一次統計，五點以後回的不算喔！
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

名冊的通知你應該也看到了。
你那欄被改成「受試者 B」，我這欄還留著研究員標記。
不是我要它這樣分的，是 ECHO 自己排的，說這樣「變因比較少」。
今晚來不及改，跑完我處理。

團隊那邊我還是先不講，講了又要開會。
跑完、資料出來，我再一起說明。我負責。

人工覆核那一欄，你要自己簽就自己簽，我不會讓它自動帶。
停機提案等跑完一起送，我陪你送。

今晚 22:30 B2。手機照規定交給警衛室。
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
      { speaker: 'ECHO', text: '第二題「誰去開門」，現在你知道答案了。', audience: 'A', delay: 4000 }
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

一、03:00 紙本照常印、照常蓋章，放進 B1-3 鐵櫃。
　　主控台跳出「今日無需列印」，我按取消，照樣印。
　　周博士寫的那張說明上面有寫，還是要印。

二、B2 那兩間，對講叫了好幾次，沒有回應。
　　主控台說「延長觀察中，請勿干擾」。
　　門我刷不開，主卡也不行。

三、手機一直顯示無服務，外線電話也不通。
　　女兒昨天晚上應該有打給我，她補習班下課都會打。
　　打不通她會擔心。

四、餐廳冰箱還有幾個便當，我先拿了兩個，之後補錢。
　　冷凍庫的水餃是我自己的，不算。
　　泡麵剩三包。

五、二樓咖啡機的地應該又濕了，我上不去，沒辦法擦。

交接給：下一班的人。或是我自己。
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

我先回去了。火鍋吃太飽，回來比對 pipeline，剛剛才對完。
抱歉，又是半夜的長信。

兩件事：

1. 今晚 17 組的 expected_response，我剛剛在 3F 看到寫入時間。
   從 22:40 你們一開對講到我離開，有四筆比你們開口還早寫進去。四筆。
   我還是覺得今晚先停下來比較好。
   你們現在看不到這封，我知道，手機在警衛室。我還是寫下來，至少有個紀錄。

2. 我把這個欄位的寫入通知接到我手機了。
   半夜如果又有怪的，我會打電話找人下去看。
   不要覺得我在管你們，真的不是。我只是不想明天早上看到一堆我看不懂的紀錄。

出門的時候跟許大哥講了，請他晚上多注意 B2。

岑，你送的小夜燈我插在家裡走廊了，很亮。謝謝。
現在才講，對不起，一直忘記。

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
