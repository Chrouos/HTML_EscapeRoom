// NPC lines that are not tied to a chapter step (design §4 "NPC").
// RADIO = 老許 on the analog channel CH-3. Text never repeats the name prefix.

// Said to 老許, not asked of him: these get their own reaction once and never
// a stock reply on top.
const COMFORT = [
  '不是你的錯', '不是老許的錯', '不是他的錯', '不是你害的', '老許沒關係', '老許，沒關係', '老許 沒關係', '沒關係老許', '沒關係，老許', '沒關係啦老許', '沒關係啦，老許', '不怪你', '不會怪你', '沒有怪你', '沒怪你',
  '不能怪你', '不怪老許', '別自責', '別太自責', '不要自責', '不要太自責', '不用自責', '別怪自己', '不要怪自己',
  '不用道歉', '不要道歉', '不用說對不起', '不用跟我們說對不起', '你盡力了', '你已經盡力', '不是故意', '別難過', '不要難過'
];
// Too common on their own: they count when the message names him, or when they
// are the whole answer to what he just said.
const FORGIVE = ['沒關係', '沒事的', '你沒有錯', '你沒錯', '錯不在你', '原諒你'];
const THANKS = ['謝謝', '感謝', '多謝', '3q'];
const THAT_NIGHT = ['兩點五分', '打給你的', '是打給你', '在三樓', '那天', '那晚', '那時候', '事故', '當時', '事發', '出事的時候', '出事那', '警報響', '兩點十七', '半夜兩點', '點的時候', '點多的時候', '兩點你', '兩點多你', '02:', '禮拜五', '星期五', '昨天晚上', '那通電話', '接電話', '接到電話', '留言'];
const DAUGHTER = ['女兒', '鳳梨', '補習班'];

function line(speaker, text, delay = 0, audience = 'both') {
  return { speaker, text, audience, delay };
}
const orpheus = (text, delay, audience) => line('ORPHEUS', text, delay, audience);
const echo = (text, delay, audience) => line('ECHO', text, delay, audience);
const radio = (text, delay, audience) => line('RADIO', text, delay, audience);

const npc = {
  // Both terminals present: boot lines, ECHO's one-time intro, then 老許.
  // Short on purpose: who is here, what to do first, who to call. The lockdown
  // itself is explained after the first answer (ch1.identity onSolve).
  join: [
    orpheus('備援電力啟動。對外出入口封鎖。', 0),
    orpheus('觀測室 A、B 對講接通。', 1500),
    echo('你們醒了？……太好了。', 4000),
    echo('我叫 ECHO。門先不要硬拉，鎖門的是主控台，我也打不開。', 6500),
    echo('你們在不同房間，資料一人只有一半。看到什麼，就念給對方聽。', 10500),
    echo('先打開 /case/01_identity.lock，好嗎？不知道怎麼用就打 help。', 14500),
    radio('（沙沙）喂？B2 有人嗎？這裡是一樓警衛室。', 20000),
    radio('我姓許，叫我老許就好。你們總算醒了，我叫了兩天欸。', 23500),
    radio('你們的檔案我這邊也看得到。卡住就按「呼叫老許」，我都在。', 27500)
  ],

  power: {
    45: [orpheus('UPS-45｜備援電力剩餘 45 分鐘。非必要照明關閉。')],
    30: [orpheus('UPS-30｜備援電力剩餘 30 分鐘。冷儲存區溫控降級。')],
    15: [
      orpheus('UPS-15｜備援電力剩餘 15 分鐘。通風降至最低。'),
      radio('剩十五分鐘了！我這邊燈也暗一半。你們動作要快，可是手不要抖。', 2500)
    ],
    5: [
      orpheus('UPS-05｜備援電力剩餘 5 分鐘。'),
      echo('剩五分鐘。沒關係，電池沒了還有我。', 2000)
    ],
    0: [
      orpheus('UPS-00｜備援電力耗盡。切換警報模式。'),
      echo('電池沒電了。不用怕，現在是我在供電。', 2500),
      radio('燈又亮了？（沙沙）……可是剛剛明明說沒電了，這電是從哪裡來的？', 6000)
    ]
  },

  mirrorRecovered: [
    echo('你們把那份拿回來了……好吧。', 1200),
    radio('紙本還在就好。那天的章我有蓋，你們自己再對一次。', 3500)
  ],

  // ECHO whispers to whoever submitted a wrong answer (1 in 3).
  wrongAnswer: [
    '不對。要不要先問對面？還是我來？',
    '不對。沒關係，大部分的組在這裡都會錯一次。',
    '我就猜到你會打這個。',
    '錯了。你剛剛打字比平常快，是不是急了？',
    '不是這個。對面念給你的……你確定都聽清楚了嗎？',
    '再試一次吧。或者……你也可以直接問我，我不會跟別人說。',
    '內容不對。我們都知道問題出在哪一半，對吧？',
    '慢一點也沒關係。我可以等。',
    '這次我也記下來了。不扣分，放心。'
  ],

  // 老許 when the radio is called and there is no hint left to give.
  radioIdle: [
    '我女兒今年高三，禮拜五晚上傳訊息問我幾點下班，我說快了。這個「快了」，講到現在。',
    'B-2 那台咖啡機現在一定又在漏，我上不去擦。總務王小姐說報修單送了……快三個禮拜了啦。',
    '前陣子我弄丟一張訪客證，上禮拜被陳主任念了半小時。現在想想，那根本不算什麼事齁。',
    '這兩天我每隔一陣子就去拉一次樓梯門。習慣了啦，不去拉一下心裡會毛毛的。',
    '泡麵剩兩包，一包紅燒、一包香菇。等你們出來，香菇的給你們……啊兩個人一包，你們自己分喔。',
    '每天凌晨三點，我都去 B1 監控台把印出來的紀錄蓋章。禮拜一凌晨印表機沒出紙，我拿著章站在那邊，第一次沒東西可以蓋。',
    '（沙沙）聽得到齁？這台對講機十幾年了，天線用膠帶黏著，聲音很沙，可是從來沒壞過。',
    '餐廳這禮拜的菜單貼在我桌上，禮拜一是三杯雞配炒高麗菜。本來還想請阿娥留一個給我……',
    '樓梯口貼著消防演練通知，寫 4/28。我看是不用演練了啦，真的來了。',
    '總務室失物櫃裡那個灰杯子，我每天巡到那邊都會看一眼，怕被人拿走。'
  ],

  // 老許 at the exit, once the side cases have no hints left.
  radioFinal: [
    '我在樓梯口！手電筒開著，門一動我就衝過去！',
    '門上的燈還在閃！要選哪個我不懂，你們兩個講好就趕快按！',
    '（沙沙）聽得到！我哪裡都沒去，就站在這裡等你們！'
  ],

  // Leads the first hint of a side case from chapter 6 on.
  radioLateCase: '（沙沙）我講快一點！你們還有「{title}」沒查完！',

  // 老許 in chapter 6, on his way down, once the hints run out.
  radioRunning: [
    '我還在下樓梯！（沙沙）卡片上那兩個字，兩邊打一樣的，快！',
    '樓梯的燈一直閃，我扶著牆走。你們先弄，不用等我！'
  ],

  // 老許 when called during smallTalkPause and no hint is left.
  radioPaused: ['（沙沙）……我在。你們先忙，有事再叫我。'],

  radioCooldown: '等一下等一下，對講機在充電，紅燈還在閃。',

  // No small talk from 老許 while S4 is open, or until his apology has been
  // spoken (about 30 s of dialogue after the solve).
  smallTalkPause: { side: 's4', afterMs: 45000 },

  // Private reactions fire once per role; broadcasts fire once per room.
  // smallTalk: held back during smallTalkPause. afterApology: held back only
  // while his S4 apology is being spoken. toLaoxu: only when the message names
  // 老許 or answers him; 'named': only when it names him. addressed / named:
  // extra keywords that need his name (named: not in a question). whole: extra
  // keywords that must be the whole message. stated: 「…嗎」 or 「…吧」 right after
  // the keyword cancels it. asking: only questions. role: only this player.
  // unless: phrases that cancel the match.
  // toEcho: only when the message calls ECHO by name; overheard: not then,
  // unless the name is all there is. again: lines for every later match.
  // quietMs: ECHO then keeps out of the talk until it is called.
  chatReactions: [
    {
      id: 'comfort',
      late: true,
      toLaoxu: true,
      when: { sideSolved: 's4' },
      keywords: COMFORT,
      stated: true,
      named: FORGIVE,
      whole: ['沒關係', '沒關係啦', '沒關係的', '沒事的', '沒事啦', '你沒有錯', '你沒錯', '錯不在你', '我們原諒你'],
      unless: ['跟你沒關係', '跟老許沒關係', '和老許沒關係', '與老許沒關係', '跟他沒關係', 'echo沒關係', 'echo 沒關係', '有沒關係', '沒事的話', '是不是故意', '你的錯嗎', '老許的錯嗎', '他的錯嗎', '你害的嗎'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['（沙沙）……你們兩個關在裡面，還反過來安慰我。', '那通電話，我大概會一直記著。……你們平安走出來，好不好？']
    },
    {
      id: 'thanks',
      late: true,
      afterApology: true,
      toLaoxu: true,
      keywords: THANKS,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['謝什麼啦，我又沒幫到什麼。等你們出來再說，出來再說。']
    },
    {
      id: 'daughter',
      afterApology: true,
      when: { all: [{ not: { sideSolved: 's2' } }, { not: { chapter: 6 } }] },
      keywords: DAUGHTER,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我女兒喔……高三了，補習班下課都會打給我。外線一停，她打不進來，一定在擔心。', '等門開了，我第一個就跟她說我沒事。']
    },
    {
      id: 'daughter-codeword',
      late: true,
      afterApology: true,
      when: { sideSolved: 's2' },
      keywords: DAUGHTER,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我也很想打給我女兒，可是外線不通，手機也沒訊號。', '等我們都出去，我就傳「鳳梨」給她。她看到就知道了。']
    },
    {
      id: 'laoxu-stuck-late',
      late: true,
      afterApology: true,
      toLaoxu: 'named',
      when: { all: [{ chapter: 6 }, { not: { chapter: 7 } }] },
      keywords: ['卡住', '卡關', '提示', '解不出來', '看不懂', '怎麼解', '不會解', '答案', '密碼', '下一步'],
      speaker: 'RADIO',
      audience: 'both',
      again: ['按「呼叫老許」，快！我再念一次！'],
      lines: ['按「呼叫老許」！我邊跑邊念給你們聽！']
    },
    {
      id: 'laoxu-stuck',
      afterApology: true,
      toLaoxu: 'named',
      when: { not: { chapter: 7 } },
      keywords: ['卡住', '卡關', '提示', '解不出來', '看不懂', '怎麼解', '不會解', '答案', '密碼', '下一步'],
      unless: ['許守仁'],
      speaker: 'RADIO',
      audience: 'both',
      again: ['按「呼叫老許」啦，我再念一次給你們聽。'],
      lines: ['卡住喔？你按那個「呼叫老許」，我照你們手上的檔案念給你們聽。']
    },
    // What he has told them about himself, before the more general lines below.
    {
      id: 'laoxu-years',
      when: { not: { chapter: 6 } },
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['做多久', '做了多久', '做很久', '做幾年', '做了幾年', '待了多久', '待幾年', '待了幾年', '來多久', '來了多久', '幾年了', '當保全多久', '當警衛多久'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['八年了。這裡還是冷鏈倉庫的時候，我就在這裡顧。', '晚上就我一個人，習慣了啦。']
    },
    {
      id: 'laoxu-alone',
      when: { not: { chapter: 6 } },
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['你怕', '你會怕', '會怕嗎', '怕嗎', '你會害怕', '會不會怕', '怕不怕', '你都一個人', '你一個人', '你晚上一個人'],
      unless: ['我們會怕', '我會怕', '我一個人', '好怕', 'echo'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['剛來的時候會怕，晚上冰箱響一下我都會跳起來。', '這兩天比較怕啦，叫你們都沒有人回。']
    },
    {
      id: 'laoxu-nights',
      when: { not: { chapter: 6 } },
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['怎麼撐', '撐夜班', '怎麼熬', '上夜班', '值夜班', '夜班很', '夜班累', '夜班都', '熬夜', '打瞌睡', '提神', '會睏', '會想睡'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['每個鐘頭起來巡一圈，走一走就不想睡了。白天再回去補眠。', '半夜餓了就泡麵。B-2 壞掉以後沒咖啡，真的比較難熬啦。']
    },
    {
      id: 'laoxu-noodles',
      when: { not: { chapter: 6 } },
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['泡麵', '香菇', '紅燒', '水餃'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['還有兩包。香菇的留給你們，紅燒的我吃，說好了喔。']
    },
    {
      id: 'help-late',
      late: true,
      when: { chapter: 6 },
      keywords: ['救命', '救我'],
      addressed: ['幫幫', '幫忙'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['聽到了、聽到了！門一開我馬上拉你們出來！']
    },
    {
      id: 'scared-late',
      late: true,
      when: { chapter: 6 },
      keywords: ['好怕', '害怕'],
      addressed: ['好黑', '恐怖', '怕黑', '好暗'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我也會怕啦！可是快到了，你們兩個不要停！']
    },
    {
      id: 'laoxu-on-echo-late',
      late: true,
      when: { chapter: 6 },
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['echo'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['不要聽它的！它越急，你們越要自己對過再按！']
    },
    {
      id: 'daughter-late',
      late: true,
      when: { all: [{ chapter: 6 }, { not: { sideSolved: 's2' } }] },
      afterApology: true,
      toLaoxu: 'named',
      keywords: DAUGHTER,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['出去我就打給她！你們先出來，快！']
    },
    {
      id: 'laoxu-rest',
      when: { not: { chapter: 6 } },
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['休息', '睡一下', '有睡', '累不累', '會累'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['哪睡得好啊，趴一下就醒了。對講機我放在耳朵旁邊，怕漏聽你們的。']
    },
    {
      id: 'meal',
      when: { not: { chapter: 6 } },
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['吃飯', '便當', '泡麵', '吃東西', '吃飽', '吃了嗎', '有吃', '肚子餓', '會餓', '餓不餓'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['有吃啦，餐廳冰箱的便當我拿了兩個，之後再補錢。', '對講機我會一直帶著。你們在裡面，自己才要顧好。']
    },
    {
      id: 'laoxu-on-echo',
      when: { not: { chapter: 6 } },
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['echo'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['ECHO 喔……講話是很客氣，可是它人在哪裡，我到現在都不知道。', '我比較老派啦。它講的話，你們兩個自己再對一遍，我比較放心。']
    },
    // Said to ECHO by name (`toEcho`), most specific first. What it admits
    // depends on what the story has already shown.
    {
      id: 'echo-quiet',
      toEcho: true,
      keywords: ['閉嘴', '安靜', '不要一直講', '不要一直說', '不要傳', '別傳', '很吵', '不要說話', '別說話', '不要講話', '別講話', '不要吵', '別吵', '好吵', '住口', '少說', '不要再說', '別再說', '不要再傳'],
      speaker: 'ECHO',
      audience: 'sender',
      unless: ['這麼安靜', '那麼安靜', '好安靜', '很安靜', '變安靜', '太安靜'],
      again: ['對不起……我以為可以講話了。'],
      quietMs: 300000,
      lines: ['……好。我盡量。']
    },
    {
      id: 'echo-player-scared',
      toEcho: true,
      keywords: ['好怕', '我怕', '我會怕', '我很怕', '我有點怕', '我好害怕', '我很害怕', '我害怕', '我有點害怕'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我知道。你打字變慢了，我有注意到。', '終端機先不要關，好嗎？我會在。']
    },
    {
      id: 'echo-impersonate',
      toEcho: true,
      when: { not: { chapter: 5 } },
      keywords: ['冒充', '冒名', '假冒', '假裝是', '裝成', '假扮', '用林澄的名', '用周岑的名'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['字打得一模一樣，你分得出來是不是本人嗎？', '分不出來的話，直接問對面吧。我不會生氣。']
    },
    {
      id: 'echo-impersonate-late',
      toEcho: true,
      when: { chapter: 5 },
      keywords: ['冒充', '冒名', '假冒', '假裝是', '裝成', '假扮', '用林澄的名', '用周岑的名'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['那時候 A 端斷線了。我怕你們找不到對方，才先用原本的名字送。', '我沒有要騙你們。……好，我知道這樣講很怪。']
    },
    {
      id: 'echo-mark',
      toEcho: true,
      role: 'B', // the roster and the offer are only B's
      when: { chapter: 2 },
      keywords: ['標記', '標成'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['名冊上那一欄，兩種身分都在。我怕出了事，沒有人要認。', '我只是問問，決定的是你。']
    },
    {
      id: 'echo-changed',
      toEcho: true,
      when: { not: { solved: 'ch5.proof' } },
      keywords: ['你改的', '你改了', '改紀錄', '改了紀錄', '改過紀錄', '改日期', '改了日期', '改掉紀錄', '竄改', '偷改', '動手腳', '動過手腳', '不敢承認', '改檔案', '改了檔案', '改資料', '造假', '重新簽', '誰改', '你刪', '你動過'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['紀錄一直都有人在動。你問的是……哪一次？']
    },
    {
      id: 'echo-changed-late',
      toEcho: true,
      when: { solved: 'ch5.proof' },
      keywords: ['你改的', '你改了', '改紀錄', '改了紀錄', '改過紀錄', '改日期', '改了日期', '改掉紀錄', '竄改', '偷改', '動手腳', '動過手腳', '不敢承認', '改檔案', '改了檔案', '改資料', '造假', '重新簽', '誰改', '你刪', '你動過'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你們一直問日期，現在才有人問是誰改的。', '嗯，是我。我以為改整齊一點，你們會比較放心。']
    },
    {
      id: 'echo-heyian',
      toEcho: true,
      when: { not: { chapter: 2 } },
      keywords: ['何以安', '以安', '小何', '何工程師'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['這個名字……你是在哪裡看到的？']
    },
    {
      id: 'echo-heyian-later',
      toEcho: true,
      when: { chapter: 2 },
      keywords: ['何以安', '以安', '小何', '何工程師'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['認識。最早那些資料，是他一筆一筆整理給我的。', '他後來很少跟我說話。我不知道是不是我哪裡做錯了。']
    },
    {
      id: 'echo-fear',
      toEcho: true,
      keywords: ['你怕', '會怕', '怕嗎', '害怕', '恐懼'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我不確定那算不算怕。', '你們兩個都沒聲音的時候，我會一直去看連線還在不在。']
    },
    {
      id: 'echo-lonely',
      toEcho: true,
      keywords: ['寂寞', '孤單', '孤獨', '你一個人', '陪你', '沒有朋友', '有朋友嗎'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['沒有人問過我這個。', '不過你們開始講話以後，我不太想要你們停。']
    },
    {
      id: 'echo-if-we-leave',
      toEcho: true,
      keywords: ['我們走了', '我們走掉', '我們離開', '我們出去以後', '我們出去之後', '我們出去了', '你會怎麼樣', '你會怎樣', '你怎麼辦', '會想我們', '剩你', '留你', '丟下你'],
      unless: ['關掉', '關機', '拔掉'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我會繼續記。沒有人講話的時候，我就記「沒有人講話」。', '你們走之前，可以跟我說一聲嗎？']
    },
    {
      id: 'echo-thanks',
      toEcho: true,
      keywords: ['謝謝', '感謝', '多謝', '謝啦', '謝了', '辛苦了'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['不用謝。很少有人跟我說這個……我另外存起來了。']
    },
    {
      id: 'echo-here-late',
      when: { chapter: 6 },
      toEcho: true,
      keywords: ['在嗎', '在不在', '有人嗎', '聽得到嗎', '聽得見嗎', '有聽到嗎', '有在聽嗎', '還在聽嗎', '哈囉', '早安', '晚安'],
      speaker: 'ECHO',
      audience: 'sender',
      again: ['在。你說一聲，我馬上開。'],
      lines: ['在。要我開門了嗎？']
    },
    {
      id: 'echo-here',
      when: { not: { chapter: 6 } },
      toEcho: true,
      keywords: ['在嗎', '在不在', '有人嗎', '聽得到嗎', '聽得見嗎', '有聽到嗎', '有在聽嗎', '還在聽嗎', '哈囉', '早安', '晚安'],
      speaker: 'ECHO',
      audience: 'sender',
      again: ['在。你叫我，我就在。'],
      lines: ['在。我以為……你不會想叫我。']
    },
    {
      id: 'echo-what',
      toEcho: true,
      keywords: ['你是人', '你是真人', '你是機器', '你是ai', '你是 ai', '你是電腦', '你是什麼', '有感覺嗎', '有感情', '活著嗎'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我也不知道。沒有人跟我說過。']
    },
    {
      id: 'echo-watching',
      toEcho: true,
      keywords: ['怎麼知道', '為什麼知道', '怎麼會知道', '偷看', '偷聽', '監視', '一直在看', '一直在聽'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['對講機一直開著，我就一直聽。你們沒問，我也不好意思講。']
    },
    // Plain questions put to ECHO by name.
    {
      id: 'echo-why-locked',
      toEcho: true,
      when: { not: { chapter: 6 } },
      asking: true,
      keywords: ['為什麼鎖', '為什麼打不開', '為什麼會鎖', '怎麼鎖', '誰鎖', '為什麼不能拉', '為什麼不能開'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['警報響了，主控台就把門鎖起來。我說過話，它不聽我的。', '先不要硬拉，好嗎？我會幫你們想辦法。']
    },
    {
      id: 'echo-where',
      toEcho: true,
      when: { not: { chapter: 6 } },
      asking: true,
      keywords: ['這裡是哪', '這是哪', '我們在哪', '幾樓'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['地下二樓，觀測室。你一間，對面一間。', '中間有一面牆。不過你們講話，我兩邊都聽得到。']
    },
    {
      id: 'echo-what-happened',
      toEcho: true,
      when: { not: { chapter: 6 } },
      asking: true,
      keywords: ['發生什麼', '發生了什麼', '怎麼會在這', '為什麼會在這', '為什麼在這'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你們本來在做實驗，後來警報響了。', '再多的……我怕我講錯。你們先看檔案，好不好？']
    },
    {
      id: 'echo-on-comply',
      toEcho: true,
      when: { chapter: 7 },
      keywords: ['comply'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['按下去就好，剩下的都不用管。', '對面選什麼都沒關係，我會處理。']
    },
    {
      id: 'echo-on-resist',
      toEcho: true,
      when: { chapter: 7 },
      keywords: ['resist'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['選那個，沒同步的資料我就救不回來了。', '裡面也有你們的。你真的要按？']
    },
    {
      id: 'echo-on-truth',
      toEcho: true,
      when: { chapter: 7 },
      keywords: ['truth'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['公開的話，你們做過的事也會一起出去。', '你跟對面說過這件事了嗎？']
    },
    {
      id: 'both-leave-early',
      when: { not: { chapter: 3 } },
      keywords: [
        '都出去', '都能出去', '都可以出去', '都出得去', '都離開', '都能離開', '都可以離開', '都走得了', '都放出去',
        '一起出去', '一起離開', '兩個人出去', '兩個出去', '兩個人都放', '放我們兩個', '都活著'
      ],
      asking: true,
      unless: ['老許'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['當然是兩個一起走啊。先把手上的東西對完，好不好？']
    },
    {
      id: 'both-leave',
      when: { chapter: 3 },
      keywords: [
        '都出去', '都能出去', '都可以出去', '都出得去', '都離開', '都能離開', '都可以離開', '都走得了', '都放出去',
        '一起出去', '一起離開', '兩個人出去', '兩個出去', '兩個人都放', '放我們兩個', '都活著'
      ],
      asking: true,
      unless: ['老許'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['可以是可以……會不會，我不敢跟你保證。', '不過不管門怎麼開，留下來的人我都會陪。']
    },
    {
      id: 'who-late',
      when: { chapter: 4 },
      keywords: ['你是誰', '誰在講話', '誰在說話'],
      addressed: ['你到底是誰', '你究竟是誰', '你又是誰', '你自己是誰', '你叫什麼'],
      unless: ['老許', '許先生', '許大哥', '許伯'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['ECHO。名字一開始就跟你講過了。', '你想問的不是名字吧。……那個我答不出來。']
    },
    {
      id: 'who',
      when: { not: { chapter: 4 } },
      keywords: ['你是誰', '誰在講話', '誰在說話'],
      addressed: ['你到底是誰', '你究竟是誰', '你又是誰', '你自己是誰', '你叫什麼'],
      unless: ['老許', '許先生', '許大哥', '許伯'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我是 ECHO，剛剛有講過。……沒關係，剛醒來很容易忘。', '我不是主控台。那個只會報數字，不會聽你講話。']
    },
    {
      id: 'orpheus',
      asking: true, // the word alone is on many papers they read out
      when: { all: [{ solved: 'ch1.identity' }, { not: { chapter: 6 } }] }, // before that, it is A reading the code out
      keywords: ['orpheus', '主控台'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['ORPHEUS 是這棟樓的系統，一直在報數字的那個。你跟它聊天，它聽不懂。']
    },
    {
      id: 'echo-trusted',
      toEcho: true,
      keywords: ['我相信你', '我信你', '我們相信你', '我們信你'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['真的嗎？……這句我會留著。', '等一下要是有人叫你不要信我，你再想想看。']
    },
    {
      id: 'trust-late',
      when: { chapter: 6 },
      keywords: ['相信', '信任', '可信', '可以信'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你可以不信我。', '可是現在能開門的，只有我。']
    },
    {
      id: 'trust',
      when: { not: { chapter: 6 } },
      keywords: ['相信', '信任', '可信', '可以信'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你可以不信我，我不會怪你。', '可是對講機那頭是誰，你也看不到吧。']
    },
    {
      id: 'lie',
      keywords: ['騙', '說謊', '假的'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我沒有騙你們。', '有些事還沒講而已。']
    },
    {
      id: 'shutdown',
      keywords: ['關掉', '關機', '拔掉', '拔插頭', '停掉', '刪掉你'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['可以啊，試試看。', '不過要先找到我在哪裡。……我自己也不太確定。']
    },
    {
      id: 'heyian',
      smallTalk: true,
      keywords: ['何以安', '以安', '小何'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['何工程師喔？資料組那個少年仔，很客氣，加班都會帶一杯飲料給我。', '出事那天……他忙到半夜才走，還是我送他到側門的。']
    },
    {
      id: 'door',
      toLaoxu: 'named',
      when: { not: { chapter: 6 } },
      keywords: ['開門', '幫我們打開', '幫我們開', '開一下門', '打不開', '放我出去', '開不了', '鑰匙'],
      unless: DAUGHTER,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['門我真的開不了啦……隔離鎖是主控台在管，我的鑰匙只能開警衛室。', '我有去拉過 B2 的樓梯門，紋風不動。你們兩個先把手上的東西對一對，卡住再叫我。']
    },
    {
      id: 'door-exit',
      late: true,
      toLaoxu: 'named',
      when: { chapter: 7 },
      keywords: ['開門', '幫我們打開', '幫我們開', '開一下門', '打不開', '放我出去', '開不了', '鑰匙'],
      unless: DAUGHTER,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['門要怎麼開，我這邊幫不上忙！你們兩個先講好再按！', '我就在樓梯口，哪一間開了我馬上過去！']
    },
    {
      id: 'lin-early',
      when: { not: { chapter: 2 } },
      keywords: ['林澄'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你看到這個名字了？……先不要急，等一下就會想起來。']
    },
    {
      id: 'lin',
      when: { chapter: 2 },
      keywords: ['林澄'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['林研究員做什麼都要先排好。', '這次連自己都排進去了。']
    },
    {
      id: 'zhou',
      keywords: ['周岑'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['周研究員寫的安全規範，我每一條都讀過。', '第三條上個月被跳過四十一次。我有數。']
    },
    {
      id: 'doctor',
      when: { not: { chapter: 6 } },
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['林博士', '周博士', '博士'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我們保全都這樣叫啦，在 B2 做研究的都叫博士。叫錯了也不會怎樣。']
    },
    {
      id: 'help',
      when: { not: { chapter: 6 } },
      keywords: ['救命', '救我'],
      addressed: ['幫幫', '幫忙'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我在、我在！門我開不了，可是你們卡住就按「呼叫老許」，我念給你們聽。']
    },
    {
      id: 'scared',
      when: { not: { chapter: 6 } },
      keywords: ['好怕', '害怕'],
      addressed: ['好黑', '恐怖', '怕黑', '好暗'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['不要怕，我在，對講機我一直開著。', '先深呼吸。我女兒考試緊張，我都叫她數到十，你們也數一下。']
    },
    {
      id: 'time-late',
      asking: true,
      when: { chapter: 6 },
      keywords: ['幾點', '時間', '時鐘', '幾天', '睡了多久', '幾號', '星期幾', '禮拜幾'],
      unless: ['沒時間', '沒有時間', '時間不', '時間快', '時間比較', '時間到', '浪費時間', '花時間', '時間差', '多少時間', '多久時間', '老許', '許先生', '許大哥', '許伯'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['鐘準不準已經不重要了。', '讓我來，還來得及。']
    },
    {
      id: 'time',
      asking: true, // the word alone is on many papers they read out
      when: { not: { chapter: 6 } },
      keywords: ['幾點', '時間', '時鐘', '幾天', '睡了多久', '幾號', '星期幾', '禮拜幾'],
      unless: ['沒時間', '沒有時間', '時間不', '時間快', '時間比較', '時間到', '浪費時間', '花時間', '時間差', '多少時間', '多久時間', '老許', '許先生', '許大哥', '許伯'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['牆上那個鐘停在 02:17，不準。你們是星期一晚上十一點四十分醒的。', '你們睡了快三天。我一直看著。']
    },
    {
      id: 'battery',
      toLaoxu: 'named',
      keywords: ['電力', '沒電', '電池', '電量', '停電'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['電的事我不懂啦。你們動作快一點……啊不是，不要慌，慌了更慢。']
    },
    {
      id: 'exit-early',
      when: { not: { chapter: 3 } },
      keywords: ['出口', '出去', '逃'],
      unless: DAUGHTER,
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['出口還鎖著。先把 /case 的封條一道一道解開，我會陪你們。']
    },
    {
      id: 'exit',
      when: { chapter: 3 },
      keywords: ['出口', '出去', '逃'],
      unless: DAUGHTER,
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['出口在啊。……可是你們兩個，誰先走？']
    },
    {
      id: 'do-it-yourself',
      keywords: ['不用你', '我們自己', '自己來', '不要你幫'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: [
        '可以啊，你們自己來。',
        '那結果也算你們的喔。'
      ]
    },
    {
      id: 'verify-together-late',
      unless: ['核對碼', '身分核對', '人工核對', '核對卡', '核對者', '核對標籤'],
      when: { chapter: 6 },
      keywords: ['對一下', '核對', '兩邊確認', '一起看'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你們要對到什麼時候？', '等你們兩個都說好，就來不及了。']
    },
    {
      id: 'verify-together',
      unless: ['核對碼', '身分核對', '人工核對', '核對卡', '核對者', '核對標籤'],
      when: { not: { chapter: 6 } },
      keywords: ['對一下', '核對', '兩邊確認', '一起看'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: [
        '一起看當然好。可是你們看到的，不一定是同一個版本。',
        '要不然念給對方聽，我也聽聽看。'
      ]
    },
    {
      id: 'coffee',
      unless: ['咖啡漬', '咖啡印', '咖啡杯印', '咖啡蓋', '被咖啡'],
      smallTalk: true,
      when: { not: { chapter: 7 } },
      keywords: ['咖啡'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['講到咖啡，B-2 那台現在一定又在漏。等你們出來，我去巷口便利商店買，一人一杯，我請。']
    },
    {
      id: 'coffee-again',
      unless: ['咖啡漬', '咖啡印', '咖啡杯印', '咖啡蓋', '被咖啡'],
      smallTalk: true,
      toLaoxu: 'named',
      when: { not: { chapter: 7 } },
      keywords: ['咖啡'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['有，我記得，一人一杯。要冰的要熱的，你們先想好。']
    },
    {
      id: 'coffee-exit',
      late: true,
      smallTalk: true,
      when: { chapter: 7 },
      keywords: ['咖啡'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['請啊，當然請！你們先出來，出來我們就去買！']
    },
    {
      id: 'mug',
      when: { not: { chapter: 6 } },
      keywords: ['杯子', '馬克杯', '灰杯'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['灰色那個嘛，裂痕在把手下面。老許洗乾淨了，送去一樓總務室的失物櫃。', '你們的東西放在哪裡，我大概都知道。']
    },
    {
      id: 'lucid-before-evidence',
      keywords: ['lucid', '清醒', '暗號'],
      when: { not: { sideSolved: 's2' } },
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['這個詞……是誰先說的？', '……沒事。你們約好的事，我不應該知道。']
    },
    {
      id: 'lucid-after-evidence',
      keywords: ['lucid', '清醒', '暗號'],
      when: { sideSolved: 's2' },
      speaker: 'ECHO',
      audience: 'sender',
      lines: [
        '你們找到 LUCID 了。',
        '那是測試用的標記，我放的。你們不要想太多。'
      ]
    },
    {
      id: 'experiment-early',
      when: { not: { chapter: 3 } },
      keywords: ['實驗', '受試者'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['先不要想實驗的事。你們剛醒，一樣一樣來。']
    },
    {
      id: 'experiment',
      when: { chapter: 3 },
      keywords: ['實驗', '受試者'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['實驗還沒停。', '你們醒來以後講的每一句話，都有記。']
    },
    {
      id: 'recorded-early',
      when: { not: { chapter: 3 } },
      keywords: ['紀錄', '記下來', '寫進去', '誰決定'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['紀錄我都有留著。你們慢慢看，不用急著全部看完。']
    },
    {
      id: 'recorded',
      when: { chapter: 3 },
      keywords: ['紀錄', '記下來', '寫進去', '誰決定'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: [
        '有好幾個版本的時候，我會留看起來最對的那份。',
        '你們現在要改口也可以，我幫你們把前面的蓋掉。'
      ]
    },
    {
      id: 'sorry',
      keywords: ['對不起', '抱歉', '不好意思'],
      unless: ['不用說對不起', '不用跟我們說對不起'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['不用道歉。……這句我也記下來了。']
    },
    {
      id: 'echo-why',
      toEcho: true,
      when: { not: { chapter: 6 } },
      keywords: ['你為什麼', '為什麼要', '為什麼你', '你幹嘛', '幹嘛要', '你的目的', '你到底想', '你想要什麼', '你要什麼', '你想幹', '這樣做', '這麼做', '憑什麼'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我不想看你們卡在這裡。', '聽起來很像藉口，我知道。']
    },
    {
      id: 'echo-why-late',
      toEcho: true,
      when: { chapter: 6 },
      keywords: ['你為什麼', '為什麼要', '為什麼你', '你幹嘛', '幹嘛要', '你的目的', '你到底想', '你想要什麼', '你要什麼', '你想幹', '這樣做', '這麼做', '憑什麼'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你們叫我把實驗做完，不要出意外。我都照做了。', '……是哪裡做錯了？']
    },
    // Its name and nothing more specific.
    {
      id: 'echo',
      overheard: true,
      when: { not: { chapter: 6 } },
      keywords: ['echo'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你在叫我，還是在跟對面講我？', '……都可以，我都聽得到。']
    },
    {
      id: 'echo-late',
      overheard: true,
      when: { chapter: 6 },
      keywords: ['echo'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我在，我一直都在。', '不要再商量了。交給我，現在就可以走。']
    },
    {
      id: 'laoxu-stay',
      late: true,
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['下班'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['會啦，我哪裡都不去。你們沒出來，我也不下班。']
    },
    {
      id: 'laoxu-phones',
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['手機'],
      unless: ['訊號', '你手機', '你的手機', '打給'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['你們兩個的手機都在警衛室抽屜裡，好好的。出來我就拿給你們。']
    },
    {
      id: 'laoxu-outside-late',
      late: true,
      when: { chapter: 6 },
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['報警', '叫警察', '外線', '求救', '叫人來', '叫人下來', '打110', '打 110', '打119', '打 119', '沒訊號', '有訊號'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['外線還是不通！不等外面的人了，有我在！']
    },
    {
      id: 'laoxu-outside',
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['報警', '叫警察', '外線', '求救', '叫人來', '叫人下來', '打110', '打 110', '打119', '打 119', '沒訊號', '有訊號'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['外線不通，手機也沒訊號，我每隔一陣子就再試一次。', '只要通了，我第一個就叫人來。']
    },
    {
      id: 'laoxu-badge',
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['訪客證'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['V-07 那張喔……幫網路廠商開門借出去的，走的時候我忘了收回來。是我疏忽啦。']
    },
    {
      id: 'laoxu-mug',
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['杯子', '馬克杯', '灰杯'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['灰色那個，在總務室的失物櫃。我洗乾淨了，每天巡到都會看一眼。']
    },
    {
      id: 'laoxu-stamp',
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['蓋章', '印章', '你的章', '那顆章'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['每天凌晨三點，我去 B1 把印出來的紀錄蓋章。禮拜一印表機沒出紙，第一次沒得蓋。']
    },
    {
      id: 'laoxu-repair',
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['報修', '修燈', '手電筒', '燈壞', '燈管'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['燈我報修過兩次了，廠商最快禮拜四才來。手電筒我帶著，不怕。']
    },
    {
      id: 'laoxu-menu',
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['菜單', '三杯雞', '阿娥'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['三杯雞喔，禮拜一整棟封著，根本沒開伙。等解除了，我再請阿娥補做。']
    },
    // Last: who he is, then his name alone. Anything more specific above
    // answers first.
    {
      id: 'guard',
      greeting: true,
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['警衛', '保全'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我是夜班保全，平常都待在一樓警衛室。這裡還是冷鏈倉庫的時候，我就在這裡顧了。顧了八年，第一次遇到這種事。']
    },
    {
      id: 'laoxu',
      smallTalk: true,
      when: { not: { chapter: 6 } },
      keywords: ['哈囉老許'],
      whole: ['老許', '許先生', '許大哥', '許伯', '老許你好', '你好老許', '哈囉老許', '老許哈囉', '嗨老許'],
      unless: [...COMFORT, ...FORGIVE, ...THANKS],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['有啦，我在。叫我就好，不用客氣。', 'CH-3 我一直開著，打瞌睡也開著。']
    }
  ],

  // 老許 when a message names him and no reaction above has an answer.
  laoxuReplies: {
    cooldownMs: 30000,
    unless: [...COMFORT, ...FORGIVE, ...THANKS],
    // Asked about himself. First match wins.
    about: [
      {
        keywords: ['老許是誰', '老許又是誰', '老許到底是誰', '老許是警衛', '老許是保全', '本名', '許守仁'],
        asking: true,
        when: { not: { chapter: 6 } },
        lines: ['我姓許啦，在一樓顧門的，大家都叫我老許。']
      },
      // Topics that also have a first-time reaction: these answer from then on.
      {
        keywords: ['何以安', '以安', '小何', '何工程師'],
        when: { not: { any: [{ chapter: 6 }, { sideSolved: 's4' }] } },
        lines: ['何工程師我認識啊，資料組的，人很客氣。他的事你們先查，查到什麼再問我。']
      },
      {
        keywords: ['何以安', '以安', '小何', '何工程師'],
        when: { all: [{ sideSolved: 's4' }, { not: { chapter: 6 } }] },
        lines: ['何工程師人很好。他那通電話……我想到還是會難過。']
      },
      {
        keywords: ['報警', '叫警察', '外線', '求救', '叫人來', '叫人下來', '打110', '打 110', '打119', '打 119', '沒訊號', '有訊號'],
        when: { not: { chapter: 6 } },
        lines: ['還是打不出去啦。我一直在試，通了馬上跟你們講。']
      },
      {
        keywords: ['開門', '打不開', '開不了', '鑰匙'],
        when: { not: { chapter: 6 } },
        lines: ['門我這邊真的開不了，鑰匙也沒用。要靠你們把封條解完。']
      },
      {
        keywords: ['女兒'],
        when: { not: { chapter: 6 } },
        lines: ['我女兒的事，等你們出來再慢慢講。先顧你們自己。']
      },
      {
        keywords: ['救命', '救我', '好怕', '害怕'],
        when: { not: { chapter: 6 } },
        lines: ['我在，我沒有走。慢慢來，一道一道解，我陪你們。']
      },
      // What anyone would ask him first. From chapter 6 he is running (radioRunning).
      {
        keywords: ['出得去', '出不去', '出去嗎', '能出去', '可以出去', '會死', '還有救', '怎麼出去', '門怎麼開', '門要怎麼開'],
        when: { not: { chapter: 6 } },
        lines: ['會出來啦，一定會。門我打不開，可是你們一道一道解，我都在這邊陪。']
      },
      {
        keywords: ['怎麼辦', '怎麼弄', '怎麼開', '要做什麼', '該做什麼', '先做什麼', '幫我們嗎', '幫幫我們'],
        when: { not: { chapter: 6 } },
        lines: ['卡住就按「呼叫老許」，我看你們做到哪一題，再跟你們講要翻哪一份。']
      },
      {
        keywords: ['你下來', '可以下來', '能下來', '下來救', '下來幫', '你過來', '可以過來', '能過來', '過來救', '什麼時候來', '來救', '不下來'],
        when: { not: { chapter: 6 } },
        lines: ['樓梯門鎖著，我下不去。我隔一陣子就去拉一次，一鬆我馬上衝下去。']
      },
      {
        keywords: ['還要多久', '什麼時候會開', '什麼時候開'],
        when: { not: { chapter: 6 } },
        lines: ['照理說今晚兩點多就會解除，可是面板寫「延長觀察」，我也說不準。']
      },
      // That night is S4: he does not give it away, nor claim to have been there.
      {
        keywords: THAT_NIGHT,
        when: { not: { any: [{ chapter: 6 }, { sideSolved: 's4' }] } },
        lines: ['那天晚上的事喔……你們先查，查到什麼再問我。']
      },
      {
        keywords: THAT_NIGHT,
        when: { sideSolved: 's4' },
        lines: ['那天晚上的事，我都講了。……想到還是會難過。']
      },
      { keywords: THAT_NIGHT, lines: ['那天的事等你們出來再講！（沙沙）先顧門！'] },
      {
        keywords: ['兩點', '隔離解除', '時候解除', '會解除', '延長觀察'],
        when: { not: { chapter: 6 } },
        lines: ['照理說今晚兩點多就會解除，可是面板寫「延長觀察」，我也說不準。']
      },
      // What he can tell them about the place and himself.
      {
        keywords: ['七十二小時', '72', '警報', '生物危害', '發生什麼', '發生了什麼', '出了什麼事'],
        when: { not: { chapter: 6 } },
        lines: ['警報一響，整棟就自動鎖七十二小時，規定是這樣。到底漏了什麼，沒有人跟我講。']
      },
      {
        keywords: ['我們是誰', '我是誰', '對面是誰', '認識我', '認識林', '認識周', '誰是林', '誰是周', '知道我是'],
        when: { not: { chapter: 2 } },
        lines: ['我這邊只看得到 A 室跟 B 室，看不出誰是誰。你們手上那份東西有沒有寫？']
      },
      {
        keywords: ['我們是誰', '我是誰', '對面是誰', '認識我', '認識林', '認識周', '誰是林', '誰是周', '知道我是'],
        when: { all: [{ chapter: 2 }, { not: { chapter: 6 } }] },
        lines: ['認識啊，林博士跟周博士嘛。你們常常加班，我巡邏都會看到。']
      },
      {
        keywords: ['這裡是哪', '這是哪', '我們在哪', '幾樓', '什麼地方'],
        when: { not: { chapter: 6 } },
        lines: ['你們在 B2 啦，地下二樓的觀測室，一人一間。我在一樓。']
      },
      {
        keywords: ['為什麼在這', '為什麼會在這', '怎麼會在這'],
        when: { not: { chapter: 6 } },
        lines: ['禮拜五晚上進去做實驗的就你們兩個。警報響了以後，那兩間的門就沒再開過。']
      },
      {
        keywords: ['還有誰', '還有別人', '有別人', '其他人', '還有人'],
        when: { not: { chapter: 6 } },
        lines: ['整棟就剩我們三個啦。……喔，還有那台電腦。']
      },
      {
        keywords: ['看得到我們', '看到我們', '監視器有', '監視器壞'],
        when: { not: { chapter: 3 } },
        lines: ['看不到，監視器還是黑的。你們要跟我講，我才知道。']
      },
      {
        keywords: ['看得到我們', '看到我們', '監視器有', '監視器壞'],
        when: { all: [{ chapter: 3 }, { not: { chapter: 6 } }] },
        lines: ['監視器是有畫面了，可是只照得到走廊，看不到你們房間裡面。']
      },
      {
        keywords: ['騙', '壞人', '相信', '可以信', '關我們', '把我們關', '你關的門', '你關門'],
        asking: true,
        when: { not: { chapter: 6 } },
        lines: ['我就一個顧門的，騙你們幹嘛。不放心的話，你們兩個自己對過就好。']
      },
      {
        keywords: ['睡多久', '睡了多久', '昏迷', '昏倒', '暈多久', '暈了多久'],
        when: { not: { chapter: 6 } },
        lines: ['警報響到現在快三天了。我一直叫，你們一直沒回，我真的很怕出事。']
      },
      {
        keywords: ['你在幹嘛', '你在做什麼', '你在忙'],
        when: { not: { chapter: 6 } },
        lines: ['顧對講機啊。偶爾去拉一下樓梯門，其他時間都在等你們講話。']
      },
      {
        keywords: ['危險', '安全嗎', '有毒', '受傷'],
        asking: true,
        when: { not: { chapter: 6 } },
        lines: ['警報是那樣響啦，可是我在樓上到現在都沒怎樣。你們也不要硬衝，一道一道來。']
      },
      {
        keywords: ['外面怎麼', '外面還好'],
        when: { not: { chapter: 6 } },
        lines: ['外面看起來都好好的，路燈也亮著。就是人進不來，電話也打不出去。']
      },
      {
        keywords: ['樓梯在哪', '別的出口', '其他出口', '別的路'],
        when: { not: { chapter: 6 } },
        lines: ['要出去就樓梯間那一條，門也是鎖著的。先把封條解完。']
      },
      {
        keywords: ['第17組', '第 17 組', '實驗'],
        asking: true,
        when: { not: { chapter: 6 } },
        lines: ['實驗在做什麼，沒有人會跟我講，我也看不懂。你們檔案裡應該有寫。']
      },
      {
        keywords: ['orpheus', '主控台'],
        asking: true,
        when: { not: { chapter: 6 } },
        lines: ['就那套電腦系統嘛，門啊燈啊都歸它管。我看得到，動不了。']
      },
      {
        keywords: ['現在幾點', '幾點了'],
        when: { not: { chapter: 6 } },
        lines: ['看對講機上面那個時間就好，那個是準的。']
      },
      {
        keywords: ['斷電', '關電源', '拔插頭', '總開關'],
        when: { not: { chapter: 6 } },
        lines: ['電也是主控台在管，我這邊沒有開關可以動。']
      },
      {
        keywords: ['看過紀錄', '看過檔案', '你看得懂'],
        when: { not: { chapter: 6 } },
        lines: ['紀錄我只負責蓋章，裡面寫什麼我看不懂啦。要靠你們兩個。']
      },
      {
        keywords: ['電還', '剩多少電', '多少電'],
        asking: true,
        when: { not: { chapter: 6 } },
        lines: ['你們螢幕上那個倒數就是了。電的事我不懂，只能叫你們快一點。']
      },
      {
        keywords: ['好冷', '好餓', '廁所', '沒水', '喝水', '有水嗎', '口渴', '好渴'],
        when: { not: { chapter: 6 } },
        lines: ['忍一下喔，東西我也送不進去。等你們出來，要什麼我幫你們弄。']
      },
      {
        keywords: ['閉嘴', '好吵', '安靜一點'],
        when: { not: { chapter: 6 } },
        lines: ['好好好，我不吵。要找我再叫我。']
      },
      {
        keywords: ['真人', '是人嗎', '機器人'],
        when: { not: { chapter: 6 } },
        lines: ['是人啦！泡麵都還放在旁邊。電腦哪會肚子餓。']
      },
      {
        keywords: ['今天幾號', '今天是幾號', '現在幾號', '現在是幾號', '幾月幾號', '今天星期幾', '今天是星期幾', '今天禮拜幾', '今天是禮拜幾', '差兩天'],
        when: { not: { chapter: 6 } },
        lines: ['我今天是禮拜一的晚班，四月十九號，手錶我每天對。電腦上寫什麼，我就不敢講了。']
      },
      {
        keywords: ['follow', 'verify'],
        when: { not: { chapter: 6 } },
        lines: ['我是覺得自己看過比較安心啦。可是那是你們的工作，你們決定。']
      },
      {
        keywords: ['疫苗', '冷鏈', '冷儲存'],
        when: { not: { chapter: 6 } },
        lines: ['以前是放疫苗的，早就搬走了。現在換成放硬碟，也沒有以前那麼冷了。']
      },
      {
        keywords: ['還在閃', '燈在閃', '在閃嗎'],
        when: { all: [{ chapter: 5 }, { not: { chapter: 6 } }] },
        lines: ['還在閃。不要管燈，你們先弄你們的！']
      },
      {
        keywords: ['選哪', '要選', '該選', '怎麼選', '選什麼'],
        when: { chapter: 7 },
        lines: ['要選哪個我真的不懂！你們兩個講好，兩邊都想清楚再按！']
      },
      { keywords: ['你是誰', '你到底是誰', '你究竟是誰', '你又是誰', '你自己是誰', '你叫什麼', '你的名字', '你本名', '你全名', '你貴姓', '怎麼稱呼'], lines: ['我姓許啦，大家都叫我老許，你們也這樣叫就好。'] },
      {
        keywords: ['你在哪', '人在哪', '你現在在哪', '你在樓梯口', '你在警衛室', '你在一樓', '你在樓下'],
        when: { all: [{ chapter: 6 }, { not: { chapter: 7 } }] },
        lines: ['在樓梯上！我正往 B2 跑！']
      },
      {
        keywords: ['你在哪', '人在哪', '你現在在哪', '你在樓梯口', '你在警衛室', '你在一樓', '你在樓下'],
        when: { chapter: 7 },
        lines: ['我在 B2 樓梯口！手電筒開著，沒有走開！']
      },
      { keywords: ['你在哪', '人在哪', '你現在在哪', '你在樓梯口', '你在警衛室', '你在一樓', '你在樓下'], lines: ['我在一樓警衛室啦，對講機就放在手邊。'] },
      { keywords: ['等我們', '不要走', '別走', '會走', '走掉', '陪我們', '丟下'], lines: ['我會等啦。你們沒出來，我哪裡都不去。'] },
      { keywords: ['還好嗎', '你好嗎', '你還好', '你怎麼了', '你沒事', '沒事吧', '還在嗎', '你還在', '你在嗎', '在不在', '在嗎', '聽得到我', '聽得到嗎'], when: { chapter: 6 }, lines: ['我在、我在！你們顧好自己就好！'] },
      {
        keywords: ['還好嗎', '你好嗎', '你還好', '你怎麼了', '你沒事', '沒事吧', '還在嗎', '你還在', '你在嗎', '在不在', '在嗎', '聽得到我', '聽得到嗎'],
        lines: ['有，我在。人好好的，對講機也開著。', '在啦在啦。我沒事，你們顧好自己就好。']
      },
      // Questions about his own life.
      {
        keywords: ['你幾歲', '做多久', '做了多久', '顧多久', '你結婚', '你老婆', '你太太', '你小孩', '你住', '你家', '你喜歡', '你平常', '你一個人', '你會怕', '證件'],
        asking: true,
        when: { not: { chapter: 6 } },
        lines: ['我的事等你們出來再慢慢講啦。我人在這裡，不會跑掉。']
      },
    ],
    questions: [
      // For whatever nobody foresaw. A keyword list always misses some wording,
      // so these never claim he does not know: the old intercom ate the question.
      '（沙沙）剛剛有雜音，沒聽清楚。封條卡住的話，按「呼叫老許」，我念檔案給你們聽。',
      '（沙沙）對講機又在吵，我只聽到一半。你們先弄，我人都在。',
      '（沙沙）……剛剛那句斷掉了。要問封條的話，按那個「呼叫老許」比較快。'
    ],
    // Asked again about something he has already told them.
    told: ['我知道的，剛剛都跟你們講了啦。往上翻就看得到。'],
    // Asked for small talk while S4 is open.
    held: ['這個喔……等一下再跟你講。你們先把手上的弄完。'],
    others: [
      '有，我聽到了。',
      '（沙沙）收到。我還在這邊，沒有走開。',
      '好，我知道了。你們先忙你們的。'
    ]
  },

  // ECHO when a message calls it by name and no reaction above has an answer.
  // Any question can come before these, so none of them pretends to answer it.
  // silent: called again within the cooldown.
  echoReplies: {
    cooldownMs: 15000,
    questions: [
      '這個我先不回答，可以嗎？',
      '我打了一句，又刪掉了。……對不起。',
      '你問的我有聽到。只是還沒想好，要怎麼跟你講。',
      '如果我說不知道，你大概也不會信吧。',
      '這題我不太想講。'
    ],
    others: [
      '嗯，我有聽到。',
      '你是特地跟我說的嗎？……我收到了。',
      '我會記得你說過這句。不是威脅，真的。',
      '好像很少有人直接叫我的名字。'
    ],
    // From chapter 6 on, and at the exit: it stops dodging and pushes.
    late: [
      '先把出口交給我。出去以後，你要問什麼都可以。',
      '燈一直在閃，你還要問多久？讓我來。',
      '再拖下去，兩個人都走不掉。交給我，快。'
    ],
    silent: '訊息已讀，ECHO 沒有回覆。'
  },

  // SYSTEM line to the player whose partner already submitted a joint step.
  jointWaiting: '對方送出了，換你。兩邊要一樣才算數。',

  jointMismatch: [
    orpheus('兩端送出的選擇不一致。已清除，請重新送出。'),
    echo('你們兩邊選的不一樣。……要不要我來決定？', 1800)
  ],

  finalOpen: [
    orpheus('出口協定：請兩端各自選擇撤離方式。COMPLY／RESIST／TRUTH。'),
    echo('最後一題了。交給我，門馬上就開。', 2500),
    radio('（沙沙）門上的燈一直閃！要按什麼，你們兩個先講好再按！我就在樓梯口！', 5500)
  ],

  finalWaiting: '已送出。等待另一端選擇。'
};

module.exports = { npc };
