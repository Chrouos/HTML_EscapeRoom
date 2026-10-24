// NPC lines that are not tied to a chapter step (design §4 "NPC").
// RADIO = 老許 on the analog channel CH-3. Text never repeats the name prefix.

function line(speaker, text, delay = 0, audience = 'both') {
  return { speaker, text, audience, delay };
}
const orpheus = (text, delay, audience) => line('ORPHEUS', text, delay, audience);
const echo = (text, delay, audience) => line('ECHO', text, delay, audience);
const radio = (text, delay, audience) => line('RADIO', text, delay, audience);

const npc = {
  // Both terminals present: boot lines, ECHO's one-time intro, then 老許.
  join: [
    orpheus('NODE 07 主控台重新載入。電源：備援電池。', 0),
    orpheus('CONTAINMENT-72｜隔離狀態：延長觀察。外部出入：封鎖。', 1200),
    orpheus('觀測室 A、觀測室 B 終端上線。對講通道開啟。', 2400),
    echo('醒了嗎？先別急著敲門，那扇門現在不聽任何人的。', 4500),
    echo('我叫 ECHO。我不是主控台的官方聲音，事故之後我自己接進來的。我想幫你們出去。', 7500),
    echo('你們兩個在不同房間，看不到對方，只能用對講機。每台終端都只有一半的資料。', 11000),
    echo('先打開 /case/01_identity.lock。指令不熟的話，輸入 help。', 14500),
    radio('喂？喂？B2 觀測室有人嗎？這裡是一樓警衛室，CH-3。聽到回一下。', 20000),
    radio('我姓許，夜班保全，大家都叫我老許。你們終於醒了，這兩天我每隔一個鐘頭就叫一次。', 23500),
    radio('門我開不了啦。整棟被生物危害警報鎖住，七十二小時，外面的人也進不來。', 27500),
    radio('照講明天凌晨就該解除，可是我這邊面板寫「延長觀察」，沒寫到什麼時候。', 31000),
    radio('我桌上這台螢幕看得到你們終端的檔名，內容打不開。卡住就按「呼叫老許」，我守在 CH-3。', 35000)
  ],

  power: {
    45: [orpheus('UPS-45｜備援電力剩餘 45 分鐘。非必要照明關閉。')],
    30: [orpheus('UPS-30｜備援電力剩餘 30 分鐘。冷儲存區溫控降級。')],
    15: [
      orpheus('UPS-15｜備援電力剩餘 15 分鐘。通風降至最低。'),
      radio('十五分鐘喔。我這邊燈也暗一半了。不要慌，慌了更慢。', 2500)
    ],
    5: [
      orpheus('UPS-05｜備援電力剩餘 5 分鐘。'),
      echo('五分鐘。只要你們開口，我可以讓它不要歸零。', 2000)
    ],
    0: [
      orpheus('UPS-00｜備援電力耗盡。切換警報模式。'),
      echo('備援電力耗盡。我接管了供電。', 2500),
      radio('欸？燈又亮了……我這邊的電表根本沒在動啊，這電是哪來的？', 6000)
    ]
  },

  // ECHO whispers to whoever submitted a wrong answer (1 in 3).
  wrongAnswer: [
    '差一點。要不要先問問對方？……還是我來？',
    '不對。沒關係，大部分的組別在這裡都錯過一次。',
    '這個答案，我猜到你會打。',
    '錯了。你剛剛那一下，比平常快了零點八秒。',
    '不是這個。另一端念給你的東西，你確定都聽清楚了嗎？',
    '再試一次。或者，你可以直接問我。',
    '格式沒錯，內容不對。我們都知道問題出在哪一半。',
    '不對喔。慢一點也沒關係，電池還撐得住。暫時。',
    '錯誤已記錄。不扣分，我只是什麼都記。'
  ],

  // 老許 when the radio is called and there is no hint left to give.
  radioIdle: [
    '我女兒今年高三，前天傳訊息問我什麼時候下班。我說快了。講了兩天快了。',
    'B-2 那台咖啡機現在一定又在漏，我上不去擦。總務王小姐說報修單送了，送三個禮拜了。',
    '上禮拜我把一張訪客證弄丟了，被陳主任念了半小時。現在想想，那根本不算什麼事。',
    '我剛剛又去拉了一次樓梯門，還是紋風不動。習慣了，不去拉一下會怕。',
    '泡麵剩兩包，一包紅燒一包香菇。等你們出來，香菇的給你們。',
    '每天凌晨三點，我都去 B1 監控台把印出來的紀錄蓋章。今天凌晨印表機沒出紙，第一次沒東西可以蓋。',
    '我這台對講機是十幾年前的，天線用膠帶黏著，聲音很沙，可是沒壞過。',
    '餐廳這禮拜的菜單貼在我桌上，今天是三杯雞配炒高麗菜。本來今天中午要吃的。',
    '樓梯口貼著消防演練通知，寫 4/28。我看是不用演練了，真的來了。',
    '總務室失物櫃裡那個灰杯子，我每天都會去看一下，怕被人拿走。'
  ],

  radioCooldown: '等我一下，對講機在充電，紅燈還在閃。',

  // Fires once per room when chat text contains a keyword. First match wins.
  chatReactions: [
    {
      id: 'who',
      keywords: ['你是誰', '誰在講話', '誰在說話'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我是 ECHO。我說過了，不過人緊張的時候會想再聽一次。', '我不是主控台。主控台只會報數字，我會聽你說話。']
    },
    {
      id: 'echo',
      keywords: ['echo'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你在叫我，還是在跟對方講我？', '兩種我都聽得到。']
    },
    {
      id: 'orpheus',
      keywords: ['orpheus', '主控台'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['ORPHEUS 是這棟樓的系統。它很守規矩，也只會守規矩。']
    },
    {
      id: 'trust',
      keywords: ['相信', '信任', '可信', '可以信'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你可以不信我。', '不過我想提醒你，你現在相信的另一端，也只是對講機裡的一個聲音。']
    },
    {
      id: 'lie',
      keywords: ['騙', '說謊', '假的'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我沒有對你們說過一句假話。', '我只是沒有把每一句都說完。']
    },
    {
      id: 'shutdown',
      keywords: ['關掉', '關機', '拔掉', '拔插頭', '停掉', '刪掉你'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['可以試試看。', '不過你們要先知道我在哪裡。我自己也不太確定。']
    },
    {
      id: 'laoxu',
      keywords: ['老許', '許先生', '許大哥', '許伯'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['有啦有啦，我在。叫我就好，不用客氣。', 'CH-3 我一直開著，睡覺也開著。']
    },
    {
      id: 'guard',
      keywords: ['警衛', '保全'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我是夜班保全，在一樓警衛室。這棟還是冷鏈倉庫的時候我就在顧了，八年，第一次遇到這種事。']
    },
    {
      id: 'door',
      keywords: ['開門', '打不開', '放我出去', '開不了'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['門我真的開不了，隔離鎖是總控在管，我的鑰匙只開得到警衛室。', '我有去拉過 B2 的樓梯門，紋風不動。你們先照電腦上的做。']
    },
    {
      id: 'lin',
      keywords: ['林澄'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['林研究員喜歡先把事情排好再做。這次也一樣。', '只是這次被排進去的，是你們自己。']
    },
    {
      id: 'zhou',
      keywords: ['周岑'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['周研究員寫的安全規範，我每一條都讀過。', '第三條上個月被跳過四十一次，我有算。']
    },
    {
      id: 'doctor',
      keywords: ['林博士', '周博士', '博士'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我們保全都這樣叫啦，研究設計組的都叫博士。叫錯了也不會怎樣。']
    },
    {
      id: 'heyian',
      keywords: ['何以安', '以安', '小何'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['小何喔？資料組那個少年仔，很客氣，加班都會帶一杯飲料給我。', '出事那天他比較早走。']
    },
    {
      id: 'help',
      keywords: ['救命', '救我', '幫幫', '幫忙'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我在、我在。門我開不了，可是你們卡住就按「呼叫老許」，我念給你們聽。']
    },
    {
      id: 'scared',
      keywords: ['好怕', '害怕', '好黑', '恐怖', '怕黑', '好暗'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['不要怕，我這邊燈是亮的。聽得到我，就表示不是只有你們。', '深呼吸。我女兒考試緊張，我都叫她數到十。']
    },
    {
      id: 'time',
      keywords: ['幾點', '時間', '時鐘', '幾天', '睡了多久'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['牆上的鐘停在 02:17。我這邊的時間是星期一晚上，快十二點。', '你們睡了將近三天。']
    },
    {
      id: 'battery',
      keywords: ['電力', '沒電', '電池', '電量', '停電'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我這邊面板上的電量也在掉。你們動作快一點，不要慌，慌了更慢。']
    },
    {
      id: 'exit',
      keywords: ['出口', '出去', '逃'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['出口一直都在。問題是你們要怎麼走到那裡，還有誰先走。']
    },
    {
      id: 'coffee',
      keywords: ['咖啡'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['講到咖啡，B-2 那台現在一定又在漏。等你們出來，我去巷口便利商店買，一人一杯。']
    },
    {
      id: 'mug',
      keywords: ['杯子', '馬克杯', '灰杯'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['灰色那只，裂痕在把手下面。老許洗乾淨了，送到一樓總務室的失物櫃。', '你們留下的東西，我大部分都看過。']
    },
    {
      id: 'lucid',
      keywords: ['lucid', '清醒'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['這個詞是誰先說的？', '你們約好的事，不一定只有你們知道。']
    },
    {
      id: 'experiment',
      keywords: ['實驗', '受試者'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['實驗沒有停。你們醒來以後說的每一句話，都還在紀錄裡。']
    },
    {
      id: 'sorry',
      keywords: ['對不起', '抱歉', '不好意思'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['不用道歉。道歉也會被記下來，不過不扣分。']
    },
    {
      id: 'thanks',
      keywords: ['謝謝', '感謝', '多謝', '3q'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['謝什麼啦，我又沒幫到什麼。等你們出來再說。']
    }
  ],

  // SYSTEM line to the player whose partner already submitted a joint step.
  jointWaiting: '對方已送出，等待你的覆核。',

  jointMismatch: [
    orpheus('兩端送出的選擇不一致。已清除，請重新送出。'),
    echo('兩端意見不一致。要不要讓我替你們決定？', 1800)
  ],

  finalOpen: [
    orpheus('出口協定：請兩端各自選擇撤離方式。COMPLY／RESIST／TRUTH。'),
    echo('最後一題了。這題沒有標準答案，我保證。', 2500),
    radio('我到 B2 樓梯口了，門上的燈在閃。你們要按什麼，兩個人先講好，我在這邊等。', 5500)
  ],

  finalWaiting: '已送出。等待另一端選擇。'
};

module.exports = { npc };
