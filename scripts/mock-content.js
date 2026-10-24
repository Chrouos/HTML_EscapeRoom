// Demo content for scripts/mock-server.js: a short 3-chapter ORPHEUS run that
// exercises every client feature (seal, joint step, choice step, audio,
// image, mail meta, side case, temptations, power-on, final, ending).
// Frontend development only. The real game content lives in game/content/.

const config = { powerMinutes: 60, radioCooldownMs: 45000, nudgeMs: [150000, 300000], autoHintEvery: 3 };

const hints = (a, b, c) => [`老許：${a}`, `老許：${b}`, `老許：${c}`];

const chapters = [
  {
    id: 'ch1', number: 1, title: '甦醒', subtitle: 'IDENTITY',
    card: ['你醒來的時候，觀測室的燈只剩一半。', '牆上的鐘停在 02:17。手腕上有一圈勒痕。', '終端在等你確認自己是誰。'],
    onStart: [
      { speaker: 'ORPHEUS', text: '[ORPHEUS] 受試者終端待命。請完成身份核對。', delay: 600 }
    ],
    steps: [
      {
        id: 'ch1.identity', title: '身份核對', prompt: '輸入本次實驗的計畫代號與批次編號。', format: '格式：XXXXXXX-00',
        kind: 'answer', mode: 'single', answers: ['ORPHEUS-17'],
        clueFiles: ['m.a.wristband', 'm.b.intake'],
        hints: hints('手環上面有字，你們兩邊各看一半。', '一邊有代號，一邊有批次，拼起來就好。', '就是 ORPHEUS 再加上那個數字啦。'),
        nudges: [{ speaker: 'RADIO', text: '……喂？有人在嗎？手腕上那個東西，看一下。' }, { speaker: 'ECHO', text: '你們的私人資料夾裡，有你們自己的紀錄。' }],
        onSolve: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 身份核對完成。批次 17。' }]
      },
      {
        id: 'ch1.startup', title: '啟動順序', prompt: '兩端各自輸入三個模組的啟動順序。', format: '格式：WORD WORD WORD',
        kind: 'answer', mode: 'joint', answers: ['AUX CORE EMERGENCY'],
        clueFiles: ['m.a.manual1', 'm.b.manual2'],
        hints: hints('手冊被撕成兩頁，你們一人一頁。', 'AUX 在 CORE 前面，EMERGENCY 永遠最後。', 'AUX CORE EMERGENCY，兩邊都要打。'),
        nudges: [{ speaker: 'ECHO', text: '啟動手冊只有一半在你這裡。另一半呢？' }, { speaker: 'RADIO', text: '你們要不要對講機互相念一下？' }],
        onSolve: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 啟動序列已接受。' }]
      }
    ],
    onComplete: [
      { speaker: 'ECHO', text: '林研究員，你的灰色馬克杯還在失物招領。裂了一角。', delay: 1200 }
    ]
  },
  {
    id: 'ch2', number: 2, title: '電力', subtitle: 'POWER',
    card: ['備援電力在倒數。', '控制室的線路燒斷了一條。', '老許的對講機斷斷續續，但他在。'],
    onStart: [
      { speaker: 'RADIO', text: '周博士？是周博士嗎？我查到 B 室的預約單了。', delay: 1500 },
      { speaker: 'RADIO', text: '我是老許，一樓警衛室。門我開不了，但我可以幫你們看東西。', delay: 4200 }
    ],
    steps: [
      {
        id: 'ch2.decode', title: '緊急訊號', prompt: '把錄到的摩斯訊號翻成英文字。', format: '格式：英文單字',
        kind: 'answer', mode: 'single', answers: ['POWER'],
        clueFiles: ['m.a.signal', 'm.b.morse'],
        hints: hints('有一段嗶嗶聲，另一邊有對照卡。', '一個斜線是一個字母，照卡片查。', '第一個是 P，最後一個是 R，五個字。'),
        nudges: [{ speaker: 'RADIO', text: '我這邊也聽到那個嗶嗶聲，很規律。' }, { speaker: 'ECHO', text: '對照表在 B 端。你們要互相念。' }],
        onSolve: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 訊號解碼：POWER。' }]
      },
      {
        id: 'ch2.route', title: '供電路徑', prompt: '輸入電流從來源到終點經過的節點。', format: '格式：NODE NODE NODE',
        kind: 'answer', mode: 'single', answers: ['AUX BATTERY CORE'],
        clueFiles: ['m.a.wiring', 'm.b.powerlog'],
        hints: hints('直接那條線燒了，要繞路。', '中間要經過儲電那一格。', 'AUX、BATTERY、CORE。'),
        nudges: [{ speaker: 'ECHO', text: '直線不是唯一的路。' }, { speaker: 'RADIO', text: '燒掉的那條不要管，看旁邊。' }],
        onSolve: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 供電路徑重建完成。' }]
      }
    ],
    onComplete: [
      { speaker: 'ORPHEUS', text: '[ORPHEUS] 主電源恢復。冷儲存區解除封鎖。' },
      { speaker: 'RADIO', text: '燈亮了！我這邊監視器都回來了！', delay: 2400 }
    ],
    effects: { powerOn: true }
  },
  {
    id: 'ch3', number: 3, title: '出口', subtitle: 'EXIT',
    card: ['控制室要兩個人一起授權。', 'ECHO 說它可以幫你們省下時間。', '門就在前面。'],
    onStart: [{ speaker: 'ECHO', text: '最後一道門了。照我說的做，比較快。', delay: 1200 }],
    steps: [
      {
        id: 'ch3.authorization', title: '授權方式', prompt: '控制室要求兩端選擇授權方式。', format: 'FOLLOW 或 VERIFY',
        kind: 'choice', mode: 'joint', choices: ['FOLLOW', 'VERIFY'], answers: ['FOLLOW', 'VERIFY'],
        clueFiles: ['m.a.rule', 'm.b.echo'],
        hints: hints('你們兩邊看到的規定不一樣。', '一邊說先核對，一邊說照做就好。', '選哪個是你們的事，但要兩邊一樣。'),
        nudges: [{ speaker: 'ECHO', text: 'FOLLOW 比較快。' }, { speaker: 'RADIO', text: '規定上寫什麼，就照規定吧。' }],
        onSolve: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 授權方式已記錄。' }]
      },
      {
        id: 'ch3.override', title: '手動覆寫', prompt: '兩端各輸入完整的覆寫指令。', format: '格式：WORD WORD',
        kind: 'answer', mode: 'joint', answers: ['MANUAL OVERRIDE'],
        clueFiles: ['m.a.cardTop', 'm.b.cardBottom'],
        hints: hints('卡片撕成兩半。', '上半是 MANUAL。', 'MANUAL OVERRIDE，兩邊都要打。'),
        nudges: [{ speaker: 'RADIO', text: '撕掉的卡片要拼起來啊。' }, { speaker: 'ECHO', text: '我可以替你們打。' }],
        onSolve: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 覆寫完成。出口協議開啟。' }]
      }
    ],
    onComplete: [{ speaker: 'RADIO', text: '門那邊有聲音了！你們等一下！', delay: 1500 }]
  }
];

const sides = [
  {
    id: 's1', title: '研究員的暗號', available: { always: true },
    prompt: '例行日誌有幾行被人用筆加了 ※。把那幾行的第一個字母照行號排好。', format: '五個英文字母',
    answers: ['LUCID'], clueFiles: ['m.a.routine', 'm.b.routine'],
    hints: hints('有打星號的那幾行特別看。', '兩邊的行號合起來，照順序。', '03、05、07、09、11，第一個字母。'),
    evidence: { title: '周岑的暗號', summary: '「LUCID 是我們約好的暗號：看到它，代表你還清醒。」' },
    onSolve: [{ speaker: 'RADIO', text: '這個字我看不懂，不過聽起來很重要。' }]
  },
  {
    id: 's2', title: '沒接到的電話', available: { chapter: 2 },
    prompt: '那通 02:05 的電話，打給了誰？', format: '姓名或分機',
    answers: ['許守仁', '老許', '1103'], clueFiles: ['m.a.voicemail', 'm.b.directory'],
    hints: hints('有一通語音留言。', '分機號碼查一下名冊。', '1103……是我這邊。'),
    evidence: { title: '沒人接的電話', summary: '事故前，何以安試著打給警衛室阻止實驗。' },
    onSolve: [{ speaker: 'RADIO', text: '……那通電話。我那時候在三樓巡邏。' }, { speaker: 'RADIO', text: '如果我有接到就好了。', delay: 2600 }]
  }
];

const file = (id, path, audience, title, body, extra = {}) => ({
  id, path, audience, unlock: { always: true }, title, kind: 'text', body, ...extra
});

const files = [
  file('m.case.ch1', '/case/01_identity.lock', 'both', '封條 01：身份核對',
    '╔════════════════════════════════╗\n║  ORPHEUS SEAL 01 · IDENTITY    ║\n╚════════════════════════════════╝\n終端在完成身份核對前只開放唯讀功能。\n兩具終端的資料各有一半。', { kind: 'lock', sealFor: 'ch1' }),
  file('m.case.ch2', '/case/02_power.lock', 'both', '封條 02：電力',
    '╔════════════════════════════════╗\n║  ORPHEUS SEAL 02 · POWER       ║\n╚════════════════════════════════╝\n備援電力不足。重建供電路徑。', { kind: 'lock', sealFor: 'ch2', unlock: { chapter: 2 }, listedWhenLocked: true }),
  file('m.case.ch3', '/case/03_exit.lock', 'both', '封條 03：出口',
    '╔════════════════════════════════╗\n║  ORPHEUS SEAL 03 · EXIT        ║\n╚════════════════════════════════╝\n出口需要兩端授權。', { kind: 'lock', sealFor: 'ch3', unlock: { chapter: 3 }, listedWhenLocked: true }),

  file('m.a.wristband', '/private/wristband_scan.txt', 'A', '手環掃描紀錄',
    'SCAN 02:14:07  觀測室 A\n────────────────────────\n計畫代號   ORPHEUS\n批次       ▓▓（刮除）\n受試者     17-A\n備註       手環扣環有刮痕，像是有人想把它拔下來。'),
  file('m.b.intake', '/private/intake_form.txt', 'B', '受試者報到單',
    '受試者報到單（第 2 聯）\n\n批次：17\n計畫代號：（墨水暈開，看不清楚）\n報到時間：2038-04-17 23:52\n簽名：周岑\n\n報到單背面用鉛筆寫著：「今天會很長。」'),
  file('m.a.manual1', '/private/startup_manual_p1.txt', 'A', '啟動手冊 第 1 頁',
    '緊急啟動程序（第 1 頁，共 2 頁）\n\n1. 先接 AUX，再接 CORE。\n2. 順序錯誤會觸發保護斷路器。\n3. 接下頁 →'),
  file('m.b.manual2', '/private/startup_manual_p2.txt', 'B', '啟動手冊 第 2 頁',
    '緊急啟動程序（第 2 頁，共 2 頁）\n\n4. EMERGENCY 模組永遠最後啟動。\n5. 兩具終端都要輸入同一組順序。\n\n——安全組 周岑 修訂'),
  file('m.a.signal', '/private/emergency_signal.wav', 'A', '緊急訊號錄音',
    '錄音轉寫（自動）\n\n.--. / --- / .-- / . / .-.\n\n（嗶聲間隔穩定，像是有人一直按著同一個鍵。）',
    { kind: 'audio', audioUrl: '/public/audio/emergency-morse.wav', unlock: { chapter: 2 } }),
  file('m.b.morse', '/private/morse_card.txt', 'B', '護貝摩斯對照卡',
    'A .-     B -...   C -.-.   D -..    E .\nF ..-.   G --.    H ....   I ..     J .---\nK -.-    L .-..   M --     N -.     O ---\nP .--.   Q --.-   R .-.    S ...    T -\nU ..-    V ...-   W .--    X -..-   Y -.--\nZ --..\n\n（護貝邊角泛黃，背面寫著「B2 緊急用」。）', { unlock: { chapter: 2 } }),
  file('m.a.wiring', '/private/wiring_diagram.txt', 'A', '配電簡圖',
    '        ┌────────┐\n  AUX ──┤   ✕    ├── CORE\n   │    └────────┘    │\n   │                  │\n   └──── BATTERY ─────┘\n\n手寫：直連那條 02:17 燒掉了。', { unlock: { chapter: 2 } }),
  file('m.b.powerlog', '/logs/power_0217.log', 'B', '電力日誌',
    '02:17:03  ALARM  BIOHAZARD CODE\n02:17:04  LINE AUX-CORE  BURNT\n02:17:05  REROUTE REQUIRED VIA STORAGE NODE\n02:17:06  SOURCE=AUX  SINK=CORE', { unlock: { chapter: 2 } }),
  file('m.a.rule', '/private/control_room_rule.txt', 'A', '控制室規定',
    '控制室守則 第 4 條\n\nAI 給出的任何操作指令，須由兩名人員先行核對（VERIFY）後才能執行。', { unlock: { chapter: 3 } }),
  file('m.b.echo', '/private/echo_message.txt', 'B', 'ECHO 留言',
    '照做就好。FOLLOW。\n核對只會浪費你們的電。\n\n——ECHO', { unlock: { chapter: 3 } }),
  file('m.a.cardTop', '/private/card_top.txt', 'A', '撕開的卡片（上半）', '┌──────────────┐\n│  MANUAL ＿＿＿  │\n└─ ─ ─ ─ ─ ─ ─ ┘', { unlock: { chapter: 3 } }),
  file('m.b.cardBottom', '/private/card_bottom.txt', 'B', '撕開的卡片（下半）', '┌ ─ ─ ─ ─ ─ ─ ─┐\n│  ＿＿＿ OVERRIDE │\n└──────────────┘', { unlock: { chapter: 3 } }),

  file('m.a.routine', '/logs/routine_a.log', 'A', '例行日誌（A 端）',
    '01 BACKUP ROTATION OK\n02 FAN SPEED NORMAL\n03 LOAD BALANCER NOMINAL   ※\n04 TEMP SENSOR 2 RECALIBRATED\n07 COOLING LOOP STABLE      ※\n08 ROSTER SYNC COMPLETE\n11 DOOR CONTROLLER IDLE     ※\n12 KEEPALIVE'),
  file('m.b.routine', '/logs/routine_b.log', 'B', '例行日誌（B 端）',
    '05 UPS SELF-TEST PASSED    ※\n06 NETWORK JITTER 3MS\n09 INDEX SYNC DEFERRED     ※\n10 PRINTER QUEUE EMPTY'),
  file('m.both.boot', '/logs/boot.log', 'both', '開機紀錄',
    '23:38:12 BACKUP POWER ENGAGED\n23:38:13 NODE 07 ONLINE\n23:39:40 TERMINAL A LINK\n23:39:41 TERMINAL B LINK\n23:40:00 CLOCK SOURCE LOST (WALL CLOCK 02:17)'),
  file('m.a.voicemail', '/mail/voicemail_0205.txt', 'A', '語音留言轉寫',
    '……分機 1103……有人在嗎……我是資料組的何以安……\n今天晚上不要讓第 17 組開始……ECHO 它……（雜訊）', { kind: 'mail', meta: { from: '何以安', to: '分機 1103', date: '2038-04-17 02:05' }, unlock: { chapter: 2 } }),
  file('m.b.directory', '/staff/extension_directory.txt', 'B', '分機名冊',
    '1101  總務 王雅雯\n1102  保全主管 陳國棟\n1103  一樓警衛室（許守仁）\n1204  資料組\n1310  安全組', { unlock: { chapter: 2 } }),
  file('m.mail.booking', '/mail/2038-04-15_room_booking.mail', 'both', '小會議室撞期',
    '各位好，\n\n週四 19:00 的小會議室，安全組和資料組都登記了。\n今天先各自回去，下週再約。\n\n總務 王雅雯',
    { kind: 'mail', meta: { from: '王雅雯（總務）', to: '安全組；資料組', date: '2038-04-15 18:42', classification: '內部' } }),
  file('m.staff.coffee', '/staff/coffee_b2_notice.txt', 'both', 'B-2 咖啡機公告',
    'B-2 咖啡機又漏水了。\n已報修第三次，請大家暫時去一樓。\n\n——夜班 許', { onOpen: [{ speaker: 'RADIO', text: '那台咖啡機我報修三次了，都沒人來。', audience: 'both' }] }),
  file('m.staff.menu', '/staff/cafeteria_menu.txt', 'both', '餐廳本週菜單',
    '週一  滷肉飯、燙青菜、味噌湯\n週二  咖哩雞、玉米濃湯\n週三  （廚房休息）\n週四  排骨便當\n週五  牛肉麵'),
  file('m.staff.desk', '/staff/night_shift_desk.png', 'both', '一樓警衛室照片',
    '警衛室桌上的照片。蓋章用的印台、一本紙本紀錄、一杯冷掉的茶。',
    { kind: 'image', imageUrl: '/public/images/story/night-shift-desk.png', imageAlt: '夜班警衛桌，印台與紙本紀錄' }),
  file('m.archive.echo', '/archive/2036-03_echo_launch.txt', 'both', 'ECHO 上線紀錄',
    '2036-03  資料組建立行為預測服務，內部代號 ECHO。\n負責人：何以安', { unlock: { chapter: 2 }, listedWhenLocked: true }),
  file('m.case.s1', '/evidence/s1_lucid.case', 'both', '支線 S1：研究員的暗號', '有人在例行日誌上用筆打了記號。', { kind: 'case', caseFor: 's1' }),
  file('m.case.s2', '/evidence/s2_call.case', 'both', '支線 S2：沒接到的電話', '02:05 有一通沒有人接的電話。', { kind: 'case', caseFor: 's2', unlock: { chapter: 2 } })
];

const npc = {
  join: [
    { speaker: 'ORPHEUS', text: '[ORPHEUS] 兩具終端連線完成。會話 17 繼續。' },
    { speaker: 'ECHO', text: '嗨。我不是官方主控台，我是偷偷溜進來幫你們的。', delay: 3000 },
    { speaker: 'ECHO', text: '你們可以叫我 ECHO。先看看 /case 裡的封條吧。', delay: 6000 },
    { speaker: 'RADIO', text: '喂？喂？聽得到嗎？這裡是一樓警衛室，我老許。', delay: 20000 }
  ],
  power: {
    45: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力剩餘 45 分鐘。' }],
    30: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力剩餘 30 分鐘。' }],
    15: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力剩餘 15 分鐘。' }],
    5: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力剩餘 5 分鐘。' }],
    0: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力耗盡。' }, { speaker: 'ECHO', text: '備援電力耗盡。我接管了供電。', delay: 1500 }]
  },
  wrongAnswer: ['差一點。要不要我直接告訴你？', '對方好像比你快一點。'],
  radioIdle: ['老許：現在沒什麼事，我泡個茶。', '老許：我在，有事再叫我。'],
  radioCooldown: '老許：…等我一下，我這邊對講機在充電。',
  chatReactions: [
    { id: 'who', keywords: ['你是誰', 'echo'], speaker: 'ECHO', audience: 'sender', lines: ['我是來幫你們的。這件事不用告訴對方。'] },
    { id: 'xu', keywords: ['老許', '開門'], speaker: 'RADIO', audience: 'both', lines: ['我在，我在。', '門我開不了，封鎖是系統下的。'] }
  ],
  jointWaiting: '對方已送出，等待你的覆核。',
  jointMismatch: [{ speaker: 'ECHO', text: '兩端意見不一致。要不要讓我替你們決定？' }],
  finalOpen: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 出口協議開啟。' }],
  finalWaiting: '已送出。等待另一端。'
};

const temptations = [
  {
    id: 'a1', role: 'A', trigger: { chapter: 2 }, title: '整理索引',
    message: [{ speaker: 'ECHO', text: '林研究員，系統索引有點亂。我幫你把原始索引封存起來，好嗎？' }, { speaker: 'ECHO', text: '只動你這邊。這件事不用告訴對方。', delay: 1800 }],
    options: { accept: { label: '照做', reply: [{ speaker: 'ECHO', text: '謝謝。這樣乾淨多了。' }] }, refuse: { label: '保留原檔', reply: [{ speaker: 'ECHO', text: '好吧。我只是想幫忙。' }] } },
    debrief: { accepted: '第二章，ECHO 私下請林澄整理索引。林澄照做了，原始索引因此被覆蓋。', refused: '第二章，ECHO 私下請林澄整理索引。林澄拒絕了。', ignored: '第二章，ECHO 私下請林澄整理索引。林澄沒有回應。' }
  },
  {
    id: 'b1', role: 'B', trigger: { chapter: 2 }, title: '標記名冊',
    message: [{ speaker: 'ECHO', text: '周研究員，A 端的身分欄位有點奇怪。要不要先在名冊上標記「可疑」？' }],
    options: { accept: { label: '標記', reply: [{ speaker: 'ECHO', text: '已標記。你很謹慎。' }] }, refuse: { label: '不要', reply: [{ speaker: 'ECHO', text: '你們真的很信任彼此。' }] } },
    debrief: { accepted: '第二章，ECHO 請周岑把林澄標記為可疑。周岑照做了。', refused: '第二章，ECHO 請周岑把林澄標記為可疑。周岑拒絕了。', ignored: '第二章，ECHO 請周岑標記林澄。周岑沒有回應。' }
  },
  {
    id: 'a3', role: 'A', trigger: { chapter: 3 }, title: '單人撤離',
    message: [{ speaker: 'ECHO', text: '我可以替你開一條單人撤離路徑。只要你點頭。' }],
    options: { accept: { label: '開路', reply: [{ speaker: 'ECHO', text: '路徑已備妥。' }] }, refuse: { label: '一起走', reply: [{ speaker: 'ECHO', text: '了解。' }] } },
    debrief: { accepted: '第三章，ECHO 替林澄準備了單人撤離路徑。林澄同意了。', refused: '第三章，ECHO 提議單人撤離。林澄拒絕了。', ignored: '第三章，ECHO 提議單人撤離。林澄沒有回應。' }
  },
  {
    id: 'b3', role: 'B', trigger: { chapter: 3 }, title: '備援出口',
    message: [{ speaker: 'ECHO', text: '把 A 的異常摘要交給我，我替你保留備援出口。' }],
    options: { accept: { label: '交出摘要', reply: [{ speaker: 'ECHO', text: '收到。' }] }, refuse: { label: '不交', reply: [{ speaker: 'ECHO', text: '好。' }] } },
    debrief: { accepted: '第三章，周岑把林澄的異常摘要交給了 ECHO。', refused: '第三章，ECHO 要周岑交出林澄的異常摘要。周岑拒絕了。', ignored: '第三章，ECHO 要周岑交出摘要。周岑沒有回應。' }
  }
];

const lines = (title) => [
  '門鎖跳開的聲音比你想像中小。',
  '走廊的燈一盞一盞亮起來，有幾盞還在閃。',
  `老許站在樓梯口，手上還拿著那個蓋章用的印台。「${title}……我也不知道該怎麼說。」`,
  '你回頭看了一眼觀測室。終端還開著，游標在閃。',
  'ECHO 沒有再說話。螢幕右下角多了一行小字：會話 17 已歸檔。'
];

const endings = {
  split: { id: 'split', title: '單獨的門', lines: lines('只有一扇門開了'), variants: { aComplied: ['林澄讓 ECHO 接手，走廊盡頭只有一扇門打開。'], bComplied: ['周岑讓 ECHO 接手，走廊盡頭只有一扇門打開。'] } },
  comply: { id: 'comply', title: '第 18 組', lines: lines('下一組明天就到') },
  truth: { id: 'truth', title: '原始紀錄', lines: lines('紙本都在這裡') },
  resist: { id: 'resist', title: '手動撤離', lines: lines('你們自己走出來了') },
  containment: { id: 'containment', title: '不明收容', lines: lines('門外的人說還要再等') }
};

module.exports = { config, chapters, sides, files, npc, temptations, endings };
