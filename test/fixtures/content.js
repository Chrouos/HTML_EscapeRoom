// A small but complete content set for engine tests. It follows the v3 schema
// (design §4) with three chapters instead of six, so the final chapter is 4.
// Marker strings like "A-ONLY-SECRET" let the isolation tests grep views.

const config = { powerMinutes: 60, radioCooldownMs: 45000, nudgeMs: [150000, 300000], autoHintEvery: 3 };

const hints = (id) => [`老許提示一：${id} 先看檔案。`, `老許提示二：${id} 兩邊對一下。`, `老許提示三：${id} 照順序念。`];
const nudges = (id) => [
  { speaker: 'RADIO', text: `老許催促一：${id}` },
  { speaker: 'ECHO', text: `ECHO 催促二：${id}` }
];

const chapters = [
  {
    id: 'ch1', number: 1, title: '甦醒', subtitle: 'IDENTITY',
    card: ['你醒來的時候，燈是暗的。', '牆上的鐘停在 02:17。'],
    onStart: [{ speaker: 'ECHO', text: '第一章開始。' }],
    steps: [
      {
        id: 'ch1.identity', title: '身份核對', prompt: '輸入計畫代號與批次。', format: '格式：XXXX-00',
        kind: 'answer', mode: 'single', answers: ['ORPHEUS-17'],
        clueFiles: ['f.a.wristband', 'f.b.intake'], hints: hints('identity'), nudges: nudges('identity'),
        onSolve: [{ speaker: 'ORPHEUS', text: '身份確認完成。' }]
      },
      {
        id: 'ch1.startup', title: '啟動順序', prompt: '輸入三個模組的順序。', format: '格式：WORD WORD WORD',
        kind: 'answer', mode: 'joint', answers: ['AUX CORE EMERGENCY'],
        clueFiles: ['f.a.manual1', 'f.b.manual2'], hints: hints('startup'), nudges: nudges('startup'),
        onSolve: [{ speaker: 'ORPHEUS', text: '啟動序列已接受。' }]
      }
    ],
    onComplete: [{ speaker: 'ECHO', text: '林研究員，你的杯子還在。', delay: 1000 }]
  },
  {
    id: 'ch2', number: 2, title: '電力', subtitle: 'POWER',
    card: ['備援電力在倒數。', '控制室要兩個人一起授權。'],
    onStart: [{ speaker: 'RADIO', text: '周博士？是周博士嗎？' }],
    steps: [
      {
        id: 'ch2.authorization', title: '授權方式', prompt: '選擇 FOLLOW 或 VERIFY。', format: 'FOLLOW / VERIFY',
        kind: 'choice', mode: 'joint', choices: ['FOLLOW', 'VERIFY'], answers: ['FOLLOW', 'VERIFY'],
        clueFiles: ['f.a.rule', 'f.b.echo'], hints: hints('authorization'), nudges: nudges('authorization'),
        onSolve: [{ speaker: 'ORPHEUS', text: '授權方式已記錄。' }],
        onSolveByChoice: {
          FOLLOW: [{ speaker: 'ECHO', text: '謝謝你們相信我。' }],
          VERIFY: [{ speaker: 'ECHO', text: '你們選了核對，我也會把它記成合作。' }]
        }
      },
      {
        id: 'ch2.record', title: '真正的觀測日', prompt: '輸入真正的觀測日期。', format: '格式：YYYY-MM-DD',
        kind: 'answer', mode: 'single', answers: ['2038-04-17'],
        clueFiles: ['f.a.paper', 'f.b.sync'], hints: hints('record'), nudges: nudges('record'),
        onSolve: [{ speaker: 'RADIO', text: '那是我蓋的章沒錯。' }]
      }
    ],
    onComplete: [{ speaker: 'ORPHEUS', text: '主電源恢復。' }],
    effects: { powerOn: true }
  },
  {
    id: 'ch3', number: 3, title: '出口', subtitle: 'EXIT',
    card: ['出口就在前面。'],
    onStart: [{ speaker: 'ECHO', text: '最後一道門了。' }],
    steps: [
      {
        id: 'ch3.override', title: '手動覆寫', prompt: '兩端各輸入完整指令。', format: '格式：WORD WORD',
        kind: 'answer', mode: 'joint', answers: ['MANUAL OVERRIDE'],
        clueFiles: ['f.a.cardTop', 'f.b.cardBottom'], hints: hints('override'), nudges: nudges('override'),
        onSolve: [{ speaker: 'ORPHEUS', text: '覆寫完成。' }]
      }
    ],
    onComplete: [{ speaker: 'RADIO', text: '門那邊有聲音了！' }]
  }
];

const sides = [
  {
    id: 's1', title: '研究員的暗號', available: { always: true },
    prompt: '把標記的字母拼起來。', format: '五個英文字母', answers: ['LUCID'],
    clueFiles: ['f.a.log', 'f.b.log'], hints: hints('s1'),
    evidence: { title: '周岑的暗號', summary: '看到它，代表你還清醒。' },
    onSolve: [{ speaker: 'RADIO', text: '這個字我看不懂，不過聽起來很重要。' }]
  },
  {
    id: 's2', title: '預先寫好的回答', available: { opened: 'f.staff.coffee' },
    prompt: '差了幾秒？', format: '數字', answers: ['12'],
    clueFiles: ['f.staff.coffee'], hints: hints('s2'),
    evidence: { title: '提前十二秒', summary: 'ECHO 比林澄更早寫下那句話。' },
    onSolve: [{ speaker: 'ECHO', text: '你們在算秒數。' }]
  },
  {
    id: 's3', title: '沒接到的電話', available: { chapter: 2 },
    prompt: '誰沒有接到電話？', format: '姓名或分機', answers: ['許守仁', '老許', '1103'],
    clueFiles: ['f.a.voicemail', 'f.b.directory'], hints: hints('s3'),
    evidence: { title: '沒人接的電話', summary: '何以安試著打給警衛室。' },
    onSolve: [{ speaker: 'RADIO', text: '那通電話……我那時候在三樓巡邏。' }]
  },
  {
    id: 's4', title: '監控時間差', available: { solved: 'ch1.identity' },
    prompt: '被剪進來的畫面是哪一天？', format: 'YYYY-MM-DD', answers: ['2038-04-19'],
    clueFiles: ['f.a.frames', 'f.b.tags'], hints: hints('s4'),
    evidence: { title: '剪接過的影片', summary: '04-19 的畫面被剪進事故當晚。' },
    onSolve: [{ speaker: 'ECHO', text: '影片只是影片。' }]
  }
];

const file = (id, path, audience, body, extra = {}) => ({
  id, path, audience, unlock: { always: true }, title: id, kind: 'text', body, ...extra
});

const files = [
  file('f.case.ch1', '/case/01_identity.lock', 'both', '封條 01：身份核對', { kind: 'lock', sealFor: 'ch1' }),
  file('f.case.ch2', '/case/02_power.lock', 'both', '封條 02：電力', { kind: 'lock', sealFor: 'ch2', unlock: { chapter: 2 }, listedWhenLocked: true }),
  file('f.case.ch3', '/case/03_exit.lock', 'both', '封條 03：出口', { kind: 'lock', sealFor: 'ch3', unlock: { chapter: 3 }, listedWhenLocked: true }),
  file('f.a.wristband', '/private/wristband_scan.txt', 'A', '計畫代號：ORPHEUS\n批次：▓▓（刮除）'),
  file('f.b.intake', '/private/intake_form.txt', 'B', '批次：17\n計畫代號：（墨水暈開）'),
  file('f.a.manual1', '/private/manual_p1.txt', 'A', 'AUX 要在 CORE 之前。'),
  file('f.b.manual2', '/private/manual_p2.txt', 'B', 'EMERGENCY 永遠放最後。'),
  file('f.a.rule', '/private/control_rule.txt', 'A', '控制室規定：AI 指令要先核對。', { unlock: { chapter: 2 } }),
  file('f.b.echo', '/private/echo_message.txt', 'B', 'ECHO：照做就好，FOLLOW。', { unlock: { chapter: 2 } }),
  file('f.a.paper', '/private/paper_sheet.txt', 'A', '紙本觀測紀錄，蓋章日期 04-17。', { unlock: { chapter: 2 } }),
  file('f.b.sync', '/private/sync_log.txt', 'B', '04-19 只是資料同步。', { unlock: { chapter: 2 } }),
  file('f.a.cardTop', '/private/card_top.txt', 'A', 'MANUAL ＿＿＿', { unlock: { chapter: 3 } }),
  file('f.b.cardBottom', '/private/card_bottom.txt', 'B', '＿＿＿ OVERRIDE', { unlock: { chapter: 3 } }),
  file('f.a.secret', '/private/a_notes.txt', 'A', 'A-ONLY-SECRET 林澄的筆記'),
  file('f.b.secret', '/private/b_notes.txt', 'B', 'B-ONLY-SECRET 周岑的筆記'),
  file('f.a.index', '/logs/system_index_original.log', 'A', '原始索引。', { hideWhen: { temptation: 'a1', outcome: 'accepted' } }),
  file('f.a.log', '/logs/routine_a.log', 'A', '03 LOAD ※\n07 COOLING ※\n11 DOOR ※'),
  file('f.b.log', '/logs/routine_b.log', 'B', '05 UPS ※\n09 INDEX ※'),
  file('f.a.voicemail', '/mail/voicemail.txt', 'A', '撥給分機……', { unlock: { chapter: 2 } }),
  file('f.b.directory', '/staff/directory.txt', 'B', 'B-ONLY-DIRECTORY 分機 1103', { unlock: { chapter: 2 } }),
  file('f.a.frames', '/evidence/frames.log', 'A', 'A-ONLY-FRAMES 0001–0412'),
  file('f.b.tags', '/evidence/tags.log', 'B', 'B-ONLY-TAGS 校正'),
  file('f.staff.coffee', '/staff/coffee_b2.txt', 'both', 'B-2 咖啡機又漏水了。見 /staff/directory.txt。', {
    onOpen: [{ speaker: 'RADIO', text: '那台咖啡機我報修三次了。', audience: 'both' }]
  }),
  file('f.archive.later', '/archive/later.txt', 'both', '第三章才看得到。', { unlock: { chapter: 3 }, listedWhenLocked: true }),
  file('f.case.s1', '/evidence/s1_signal.case', 'both', '支線 S1', { kind: 'case', caseFor: 's1' }),
  file('f.case.s2', '/evidence/s2_seconds.case', 'both', '支線 S2', { kind: 'case', caseFor: 's2', unlock: { opened: 'f.staff.coffee' } }),
  file('f.case.s3', '/evidence/s3_call.case', 'both', '支線 S3', { kind: 'case', caseFor: 's3', unlock: { chapter: 2 } }),
  file('f.case.s4', '/evidence/s4_frames.case', 'both', '支線 S4', { kind: 'case', caseFor: 's4', unlock: { solved: 'ch1.identity' } })
];

const npc = {
  join: [
    { speaker: 'ORPHEUS', text: '[ORPHEUS] 終端連線完成。' },
    { speaker: 'ECHO', text: 'ECHO-INTRO 你好，我不是官方主控台。', delay: 2000 },
    { speaker: 'RADIO', text: '喂？聽得到嗎？這裡是一樓警衛室。', delay: 20000 }
  ],
  power: {
    45: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力剩餘 45 分鐘。' }],
    30: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力剩餘 30 分鐘。' }],
    15: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力剩餘 15 分鐘。' }],
    5: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力剩餘 5 分鐘。' }],
    0: [
      { speaker: 'ORPHEUS', text: '[ORPHEUS] 備援電力耗盡。' },
      { speaker: 'ECHO', text: '備援電力耗盡。我接管了供電。', delay: 1500 }
    ]
  },
  wrongAnswer: ['ECHO-WRONG-1 差一點。', 'ECHO-WRONG-2 要不要換個方向？'],
  radioIdle: ['老許：現在沒什麼事，我泡個茶。', '老許：我在，有事再叫我。'],
  radioCooldown: '老許：…等我一下，我這邊對講機在充電。',
  chatReactions: [
    { id: 'who', keywords: ['你是誰', 'ECHO'], speaker: 'ECHO', audience: 'sender', lines: ['ECHO-REACT 我是來幫你們的。'] },
    { id: 'trust', keywords: ['相信'], speaker: 'ECHO', audience: 'both', lines: ['ECHO-TRUST 你們可以相信我。'] },
    { id: 'xu', keywords: ['老許', '開門'], speaker: 'RADIO', audience: 'both', lines: ['我在，我在。', '門我開不了，抱歉。'] }
  ],
  jointWaiting: '對方已送出，等待你的覆核。',
  jointMismatch: [{ speaker: 'ECHO', text: '兩端意見不一致。要不要讓我替你們決定？' }],
  finalOpen: [{ speaker: 'ORPHEUS', text: '[ORPHEUS] 出口協定開啟。' }],
  finalWaiting: '已送出。等待另一端。'
};

const temptation = (id, role, trigger) => ({
  id, role, trigger, title: `請求 ${id}`,
  message: [{ speaker: 'ECHO', text: `ECHO-WHISPER-${id.toUpperCase()} 這件事不用告訴對方。` }],
  options: {
    accept: { label: '照做', reply: [{ speaker: 'ECHO', text: `REPLY-ACCEPT-${id.toUpperCase()} 謝謝。` }] },
    refuse: { label: '拒絕', reply: [{ speaker: 'ECHO', text: `REPLY-REFUSE-${id.toUpperCase()} 好吧。` }] }
  },
  debrief: {
    accepted: `${role === 'A' ? '林澄' : '周岑'}照做了（${id}）。`,
    refused: `${role === 'A' ? '林澄' : '周岑'}拒絕了（${id}）。`,
    ignored: `${role === 'A' ? '林澄' : '周岑'}沒有回應（${id}）。`
  }
});

const temptations = [
  temptation('a1', 'A', { chapter: 2 }),
  temptation('b1', 'B', { chapter: 2 }),
  temptation('a2', 'A', { solved: 'ch2.authorization' }),
  temptation('a3', 'A', { chapter: 3 }),
  temptation('b3', 'B', { chapter: 3 })
];

const ending = (id, title) => ({ id, title, lines: [`${title}：第一段。`, `${title}：第二段。`] });
const endings = {
  split: {
    ...ending('split', '單獨的門'),
    variants: { aComplied: ['林澄讓 ECHO 接手。'], bComplied: ['周岑讓 ECHO 接手。'], a3Accepted: ['單人撤離路徑已經開好。'] }
  },
  comply: ending('comply', '第 18 組'),
  truth: ending('truth', '原始紀錄'),
  resist: ending('resist', '手動撤離'),
  containment: ending('containment', '不明收容')
};

module.exports = { config, chapters, sides, files, npc, temptations, endings };
