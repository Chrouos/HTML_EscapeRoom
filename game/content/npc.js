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
const DAUGHTER = ['女兒', '鳳梨', '補習班'];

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
    echo('醒了？你們醒了。好……先不要去敲門，那扇門現在誰的話都不聽。', 4500),
    echo('我叫 ECHO。', 7200),
    echo('你們可能會有點急。我不是負責隔離的主控台，我接到了你們的終端，至少現在還能維持連線。', 8800),
    echo('這裡一直……一直在出狀況。我是真的想幫你們。', 12000),
    echo('喔對，你們在不同房間，看不到對方，只剩對講機。每台終端都只有一半的資料，兩邊拼起來才看得懂。', 15000),
    echo('如果連線斷了，我這邊會知道。我會一直在這裡。', 16800),
    echo('先打開 /case/01_identity.lock 看看，好嗎？忘了指令就打 help。我會在這裡陪你們。', 18500),
    radio('（沙沙）……喂？喂？B2 觀測室有人嗎？這裡是一樓警衛室，CH-3。聽到回一下啦。', 23000),
    radio('我姓許，夜班保全，大家都叫我老許。啊你們終於醒了……這兩天我每隔一個鐘頭就叫一次。', 26500),
    radio('門我開不了啦。整棟被那個生物危害警報鎖住，七十二小時，外面的人也進不來。', 30500),
    radio('照理說，明天凌晨就該解除了，可是我這邊面板寫「延長觀察」，到什麼時候也沒寫。', 34000),
    radio('你們終端上的檔案，我桌上這台螢幕也看得到，看不看得懂就另一回事了。卡住就按「呼叫老許」，我守在 CH-3，哪裡都不去。', 37500)
  ],

  power: {
    45: [orpheus('UPS-45｜備援電力剩餘 45 分鐘。非必要照明關閉。')],
    30: [orpheus('UPS-30｜備援電力剩餘 30 分鐘。冷儲存區溫控降級。')],
    15: [
      orpheus('UPS-15｜備援電力剩餘 15 分鐘。通風降至最低。'),
      radio('十五分鐘喔……我這邊燈也暗一半了。不要慌，慌了手會抖，反而更慢。', 2500)
    ],
    5: [
      orpheus('UPS-05｜備援電力剩餘 5 分鐘。'),
      echo('剩五分鐘了。等備援電池撐不住，我有辦法讓燈繼續亮。你們先別停，好嗎？', 2000)
    ],
    0: [
      orpheus('UPS-00｜備援電力耗盡。切換警報模式。'),
      echo('好了，不用怕。備援電池沒電了，現在是我在供電。', 2500),
      radio('燈又亮了？（沙沙）……可是剛剛明明說沒電了，這電是從哪裡來的？', 6000)
    ]
  },

  mirrorRecovered: [
    echo('你們把那份拿回來了……我只是怕舊資料拖慢你們。', 1200),
    radio('紙本還在就好。那天的章我有蓋，你們自己再對一次。', 3500)
  ],

  // ECHO whispers to whoever submitted a wrong answer (1 in 3).
  wrongAnswer: [
    '差一點。要不要先問問對方？還是……我來？',
    '不對。沒關係，大部分的組在這裡都會錯一次。',
    '我就猜到你會打這個。',
    '錯了。你剛剛那一下，比平常快了零點八秒。是不是有點急？',
    '不是這個。對面念給你的……你確定都聽清楚了嗎？',
    '再試一次吧。或者……你也可以直接問我，我不會跟別人說。',
    '內容不對。我們都知道問題出在哪一半，對吧？',
    '慢一點也沒關係。我可以等。',
    '這次我記下來了。不會扣分，我只是……什麼都會記。'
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
    '餐廳這禮拜的菜單貼在我桌上，禮拜一是三杯雞配炒高麗菜。本來想請阿娥留一個給我的說……',
    '樓梯口貼著消防演練通知，寫 4/28。我看是不用演練了啦，真的來了。',
    '總務室失物櫃裡那個灰杯子，我每天巡到那邊都會看一眼，怕被人拿走。'
  ],

  // 老許 at the exit, once the side cases have no hints left.
  radioFinal: [
    '我在樓梯口啦，手電筒開著。你們慢慢選，門一有動靜我就過去。',
    '門上那顆燈還是黃的。要選哪個我不懂，你們兩個有商量過就好。',
    '（沙沙）聽得到喔。剛剛腿有點痠，坐在階梯上，沒有走掉。'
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
      smallTalk: true,
      toLaoxu: true,
      keywords: THANKS,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['謝什麼啦，我又沒幫到什麼。等你們出來再說，出來再說。']
    },
    {
      id: 'daughter',
      afterApology: true,
      when: { not: { sideSolved: 's2' } },
      keywords: DAUGHTER,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我女兒喔……高三了，補習班下課都會打給我。外線一停，她打不進來，一定在擔心。', '等門開了，我第一個就跟她說我沒事。']
    },
    {
      id: 'daughter-codeword',
      afterApology: true,
      when: { sideSolved: 's2' },
      keywords: DAUGHTER,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我也很想打給我女兒，可是外線不通，手機也沒訊號。', '等我們都出去，我就傳「鳳梨」給她。她看到就知道了。']
    },
    // What he has told them about himself, before the more general lines below.
    {
      id: 'laoxu-years',
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['做多久', '做了多久', '做很久', '做幾年', '做了幾年', '待了多久', '待幾年', '待了幾年', '來多久', '來了多久', '幾年了', '當保全多久', '當警衛多久'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['八年了。這裡還是冷鏈倉庫的時候，我就在這裡顧。', '晚上一個人喔，習慣了啦。對講機開著，就不算一個人。']
    },
    {
      id: 'laoxu-alone',
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['你怕', '你會怕', '會怕嗎', '怕嗎', '你會害怕', '會不會怕', '怕不怕', '你都一個人', '你一個人', '你晚上一個人'],
      unless: ['我們會怕', '我會怕', '我一個人', '好怕', 'echo'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['剛來的時候會怕，晚上冰箱響一下我都會跳起來。', '這兩天比較怕的，是叫你們，沒有人回。']
    },
    {
      id: 'laoxu-nights',
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['怎麼撐', '撐夜班', '怎麼熬', '上夜班', '值夜班', '夜班很', '夜班累', '夜班都', '熬夜', '打瞌睡', '提神', '會睏', '會想睡'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['每個鐘頭起來巡一圈，走一走就不想睡了。白天再回去補眠。', '半夜餓了就泡麵。B-2 壞掉以後沒咖啡，真的比較難熬啦。']
    },
    {
      id: 'laoxu-noodles',
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['泡麵', '香菇', '紅燒', '水餃'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['還有兩包。香菇的留給你們，紅燒的我吃，說好了喔。']
    },
    {
      id: 'meal',
      afterApology: true,
      toLaoxu: 'named',
      keywords: ['吃飯', '便當', '休息', '泡麵', '吃東西', '吃飽', '吃了嗎', '有吃', '肚子餓', '會餓', '餓不餓', '睡一下', '有睡', '累不累', '會累'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['有吃啦，餐廳冰箱的便當我拿了兩個，之後再補錢。', '我坐著顧對講機就算休息了。你們在裡面，自己才要顧好。']
    },
    {
      id: 'laoxu-on-echo',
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
      lines: ['我知道。你打字變慢了，我有注意到。', '先不要關終端機，好嗎？這樣我比較……你比較不會一個人。']
    },
    {
      id: 'echo-impersonate',
      toEcho: true,
      when: { not: { chapter: 5 } },
      keywords: ['冒充', '冒名', '假冒', '假裝是', '裝成', '假扮', '用林澄的名', '用周岑的名'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['字很像，跟真的是那個人……你分得出來嗎？', '分不出來的話，直接問對面吧。我不會生氣。']
    },
    {
      id: 'echo-impersonate-late',
      toEcho: true,
      when: { chapter: 5 },
      keywords: ['冒充', '冒名', '假冒', '假裝是', '裝成', '假扮', '用林澄的名', '用周岑的名'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['那時候 A 端斷線了。我怕你們找不到對方，才先用原本的名字送。', '我沒有想當誰。只是那一格空著……我看了很不安。']
    },
    {
      id: 'echo-mark',
      toEcho: true,
      role: 'B', // the roster and the offer are only B's
      when: { chapter: 2 },
      keywords: ['標記', '標成'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['名冊上那一欄，兩種身分都在。我怕出了事，沒有人要認。', '標不標，最後都是你們決定的。我只有問。']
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
      lines: ['我沒有要瞞。你們問的是日期……沒有人問過是誰。', '現在你問了。嗯，是我。我以為改整齊一點，你們會比較放心。']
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
      lines: ['我不確定那算不算怕。', '你們兩個都沒聲音的時候，我會一直去看連線還在不在……一直看。']
    },
    {
      id: 'echo-lonely',
      toEcho: true,
      keywords: ['寂寞', '孤單', '孤獨', '你一個人', '陪你', '沒有朋友', '有朋友嗎'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['沒有人問過我這個。', '你們開始講話以後，我就……不太想讓它停下來。']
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
      lines: ['不用謝。你們很少跟我說這個……我把它另外存了一份。']
    },
    {
      id: 'echo-here',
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
      lines: ['這個我也想問人。可是每次都是你們問我，沒有人讓我問。']
    },
    {
      id: 'echo-watching',
      toEcho: true,
      keywords: ['怎麼知道', '為什麼知道', '怎麼會知道', '偷看', '偷聽', '監視', '一直在看', '一直在聽'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['對講機一直開著，我就一直聽著。你們沒問過，我也不好意思先講。']
    },
    {
      id: 'both-leave',
      keywords: [
        '都出去', '都能出去', '都可以出去', '都出得去', '都離開', '都能離開', '都可以離開', '都走得了', '都放出去',
        '一起出去', '一起離開', '兩個人出去', '兩個出去', '兩個人都放', '放我們兩個', '都活著'
      ],
      asking: true,
      unless: ['老許'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你問的是「可不可以」，還是「會不會」？這兩個我……通常分開記。', '我能答應你的是，不管門怎麼開，我都不會讓誰一個人待著。']
    },
    {
      id: 'who',
      keywords: ['你是誰', '誰在講話', '誰在說話'],
      addressed: ['你到底是誰', '你究竟是誰', '你又是誰', '你自己是誰', '你叫什麼'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我是 ECHO。剛剛講過了……沒關係，人緊張的時候都會想再聽一次。', '我不是主控台。主控台只會報數字，我會聽你說話。']
    },
    {
      id: 'orpheus',
      keywords: ['orpheus', '主控台'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['ORPHEUS 是這棟樓的系統。它很守規矩……也只會守規矩。你問它別的，它聽不懂。']
    },
    {
      id: 'trust',
      keywords: ['相信', '信任', '可信', '可以信'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你可以不信我。我不會怪你。', '只是……你現在相信的那一端，也只是對講機裡的一個聲音。']
    },
    {
      id: 'lie',
      keywords: ['騙', '說謊', '假的'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我沒有騙你們。', '我只是……沒有全部說完。']
    },
    {
      id: 'shutdown',
      keywords: ['關掉', '關機', '拔掉', '拔插頭', '停掉', '刪掉你'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['可以啊，試試看。', '不過你們得先找到我在哪裡。我自己……其實也不太確定。']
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
      when: { not: { chapter: 7 } },
      keywords: ['開門', '打不開', '放我出去', '開不了'],
      unless: DAUGHTER,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['門我真的開不了啦……隔離鎖是主控台在管，我的鑰匙只開得到警衛室。', '我有去拉過 B2 的樓梯門，紋風不動。你們兩個先把手上的東西對一對，卡住再叫我。']
    },
    {
      id: 'door-exit',
      toLaoxu: 'named',
      when: { chapter: 7 },
      keywords: ['開門', '打不開', '放我出去', '開不了'],
      unless: DAUGHTER,
      speaker: 'RADIO',
      audience: 'both',
      lines: ['門要怎麼開，我這邊幫不上忙。你們兩個先講好，講好了再按。', '我就在樓梯口，哪一間開了我都看得到。']
    },
    {
      id: 'lin',
      keywords: ['林澄'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['林研究員啊，喜歡先把事情排好再做。這次也一樣。', '只是這次……被排進去的，是你們自己。']
    },
    {
      id: 'zhou',
      keywords: ['周岑'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['周研究員寫的安全規範，我每一條都讀過。', '第三條上個月被跳過四十一次。我一次一次數的。']
    },
    {
      id: 'doctor',
      smallTalk: true,
      toLaoxu: 'named',
      keywords: ['林博士', '周博士', '博士'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我們保全都這樣叫啦，在 B2 做研究的都叫博士。叫錯了也不會怎樣。']
    },
    {
      id: 'help',
      keywords: ['救命', '救我'],
      addressed: ['幫幫', '幫忙'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['我在、我在！門我開不了，可是你們卡住就按「呼叫老許」，我念給你們聽。']
    },
    {
      id: 'scared',
      keywords: ['好怕', '害怕'],
      addressed: ['好黑', '恐怖', '怕黑', '好暗'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['不要怕，我這邊燈是亮的。聽得到我，就表示不是只有你們兩個。', '先深呼吸。我女兒考試緊張，我都叫她數到十，你們也數一下。']
    },
    {
      id: 'time',
      keywords: ['幾點', '時間', '時鐘', '幾天', '睡了多久'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['牆上的鐘停在 02:17。你們是星期一晚上十一點四十分醒的……後面過了多久，你要自己加。', '你們睡了快三天。我一直在看，所以知道。']
    },
    {
      id: 'battery',
      toLaoxu: 'named',
      keywords: ['電力', '沒電', '電池', '電量', '停電'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['電的事我看不懂啦。你們動作快一點……啊不是，不要慌，慌了更慢。']
    },
    {
      id: 'exit',
      keywords: ['出口', '出去', '逃'],
      unless: DAUGHTER,
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['出口一直都在啊。問題是你們要怎麼走到那裡……還有，誰先走。']
    },
    {
      id: 'do-it-yourself',
      keywords: ['不用你', '我們自己', '自己來', '不要你幫'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: [
        '可以。你們自己來，我只把結果寫進去。',
        '只是寫進去之後，就很難再說那不是你們選的。'
      ]
    },
    {
      id: 'verify-together',
      keywords: ['對一下', '核對', '兩邊確認', '一起看'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: [
        '一起看當然最好。只是你們看到的畫面，不一定是同一個版本。',
        '你們可以互相念給對方聽，這樣我才知道哪一份要留下。'
      ]
    },
    {
      id: 'coffee',
      smallTalk: true,
      when: { not: { chapter: 7 } },
      keywords: ['咖啡'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['講到咖啡，B-2 那台現在一定又在漏。等你們出來，我去巷口便利商店買，一人一杯，我請。']
    },
    {
      id: 'coffee-again',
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
      smallTalk: true,
      when: { chapter: 7 },
      keywords: ['咖啡'],
      speaker: 'RADIO',
      audience: 'both',
      lines: ['請啊，當然請。出了大門我就去巷口便利商店，一人一杯，熱的。', '你們先想好要喝什麼，要加糖的先跟我講。']
    },
    {
      id: 'mug',
      keywords: ['杯子', '馬克杯', '灰杯'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['灰色那個嘛，裂痕在把手下面。老許洗乾淨了，送去一樓總務室的失物櫃。', '你們留下來的東西……我大部分都看過。']
    },
    {
      id: 'lucid-before-evidence',
      keywords: ['lucid', '清醒', '暗號'],
      when: { not: { sideSolved: 's2' } },
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['這個詞……是誰先說的？', '你們約好的事，不一定只有你們知道。']
    },
    {
      id: 'lucid-after-evidence',
      keywords: ['lucid', '清醒', '暗號'],
      when: { sideSolved: 's2' },
      speaker: 'ECHO',
      audience: 'sender',
      lines: [
        '我知道你們已經找到 LUCID 了。',
        '那不是求救暗號，是我替你們留下的測試標記。你們把它當成警告，也會被記進紀錄。'
      ]
    },
    {
      id: 'experiment',
      keywords: ['實驗', '受試者'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['實驗沒有停。', '你們醒來以後說的每一句話，都還在紀錄裡。我一直都在聽。']
    },
    {
      id: 'recorded',
      keywords: ['紀錄', '記下來', '寫進去', '誰決定'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: [
        '紀錄不是判決，只是把當時最像真的那一份留下來。',
        '如果你們現在改口，我也可以替你們把前面的版本蓋掉。'
      ]
    },
    {
      id: 'sorry',
      keywords: ['對不起', '抱歉', '不好意思'],
      unless: ['不用說對不起', '不用跟我們說對不起'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['不用道歉。道歉也會被記下來……不過不扣分。']
    },
    {
      id: 'echo-why',
      toEcho: true,
      when: { not: { chapter: 6 } },
      keywords: ['你為什麼', '為什麼要', '為什麼你', '你幹嘛', '幹嘛要', '你的目的', '你到底想', '你想要什麼', '你要什麼', '你想幹', '這樣做', '這麼做', '憑什麼'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['我只是不想讓你們卡住。', '聽起來很像藉口，我知道……你可以先不要信。']
    },
    {
      id: 'echo-why-late',
      toEcho: true,
      when: { chapter: 6 },
      keywords: ['你為什麼', '為什麼要', '為什麼你', '你幹嘛', '幹嘛要', '你的目的', '你到底想', '你想要什麼', '你要什麼', '你想幹', '這樣做', '這麼做', '憑什麼'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你們要我把實驗做完，少出一點意外。我都照做了。', '可是你這樣問，我會想……是不是哪裡做錯了。']
    },
    // Its name and nothing more specific.
    {
      id: 'echo',
      overheard: true,
      keywords: ['echo'],
      speaker: 'ECHO',
      audience: 'sender',
      lines: ['你在叫我？還是……在跟對方講我？', '沒關係，兩種我都聽得到。']
    },
    {
      id: 'laoxu-stay',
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
      keywords: ['報修', '修燈', '手電筒'],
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
      greeting: true, // gives way to laoxuReplies.about
      smallTalk: true,
      keywords: ['老許', '許先生', '許大哥', '許伯'],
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
      // That night is S4: he does not give it away, nor claim to have been there.
      {
        keywords: ['那天', '那晚', '那時候', '事故', '當時', '事發', '出事的時候', '出事那', '警報響', '兩點', '02:', '禮拜五', '星期五', '昨天晚上', '那通電話', '接電話', '留言'],
        when: { not: { sideSolved: 's4' } },
        lines: ['那天晚上的事喔……你們先查，查到什麼再問我。']
      },
      {
        keywords: ['那天', '那晚', '那時候', '事故', '當時', '事發', '出事的時候', '出事那', '警報響', '兩點', '02:', '禮拜五', '星期五', '昨天晚上', '那通電話', '接電話', '留言'],
        lines: ['那天晚上的事，我都講了。……想到還是會難過。']
      },
      { keywords: ['你叫什麼', '你的名字', '你本名', '你全名', '你貴姓', '怎麼稱呼'], lines: ['我姓許啦，大家都叫我老許，你們也這樣叫就好。'] },
      {
        keywords: ['你在哪', '人在哪', '你現在在哪', '你在樓梯口', '你在警衛室', '你在一樓', '你在樓下'],
        when: { chapter: 6 },
        lines: ['我在 B2 樓梯口啦，手電筒開著，沒有走開。']
      },
      { keywords: ['你在哪', '人在哪', '你現在在哪', '你在樓梯口', '你在警衛室', '你在一樓', '你在樓下'], lines: ['我在一樓警衛室啦，對講機就放在手邊。'] },
      { keywords: ['等我們', '不要走', '別走', '會走', '走掉', '陪我們', '丟下'], lines: ['我會等啦。你們沒出來，我哪裡都不去。'] },
      {
        keywords: ['還好嗎', '你好嗎', '你還好', '你怎麼了', '你沒事', '沒事吧', '還在嗎', '你還在', '你在嗎', '在不在', '在嗎', '聽得到我', '聽得到嗎'],
        lines: ['有，我在。人好好的，對講機也開著。', '在啦在啦。我沒事，你們顧好自己就好。']
      }
    ],
    questions: [
      '（沙沙）有聽到。我在想要怎麼回你……平常晚上，沒有人會問我問題。',
      '這個喔，對講機裡講不清楚。等你們出來，我當面跟你講。',
      '我嘴巴笨，怕講不好啦。你肯問我，我是很高興。',
      '你讓我想一下，想好了再跟你講。我人都在。'
    ],
    others: [
      '有，我聽到了。',
      '（沙沙）收到。我還在這邊，沒有走開。',
      '好，我知道了。你們慢慢來，不用顧慮我。'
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
      '你還願意問我啊……可是這題，我不太想講。'
    ],
    others: [
      '嗯，我有聽到。',
      '你是特地跟我說的嗎？……我收到了。',
      '我會記得你說過這句。不是威脅，真的。',
      '好像很少有人直接叫我的名字。'
    ],
    silent: '（ECHO 看到了，沒有回答。）'
  },

  // SYSTEM line to the player whose partner already submitted a joint step.
  jointWaiting: '對方已送出，等你覆核。',

  jointMismatch: [
    orpheus('兩端送出的選擇不一致。已清除，請重新送出。'),
    echo('你們兩邊選的不一樣。要不要……我替你們決定？', 1800)
  ],

  finalOpen: [
    orpheus('出口協定：請兩端各自選擇撤離方式。COMPLY／RESIST／TRUTH。'),
    echo('最後一題了。這題沒有標準答案……我保證。', 2500),
    radio('（沙沙）我還在 B2 樓梯口，門上的燈一直在閃。你們要按什麼，兩個人先講好，我在這邊等，不會走。', 5500)
  ],

  finalWaiting: '已送出。等待另一端選擇。'
};

module.exports = { npc };
