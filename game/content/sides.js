// Side investigations (design §2 side table). Optional; each one gives a piece
// of evidence that counts toward the RESIST / TRUTH endings.
// Hints are 老許 on radio CH-3 (the engine sets speaker RADIO). He doesn't
// understand the systems, so he reads things out and guesses with common sense.
// Hints never contain the answer string itself.

const line = (speaker, text, delay = 0) => ({ speaker, text, audience: 'both', delay });

const sides = [
  {
    id: 's1',
    title: '監控時間差',
    available: { chapter: 3 },
    prompt: '事故影片 M-04 的影格編號數到一半歸零。後半段門關上的畫面，其實是哪一天拍的？',
    format: '格式：YYYY-MM-DD',
    answers: ['2038-04-19'],
    clueFiles: ['side.s1.hook', 'side.s1.a', 'side.s1.b'],
    hints: [
      'M-04 是 B2 走廊那支鏡頭。你們一個看影格紀錄、一個看片段標籤，對對看。',
      '數到四百多格，又從一號開始數，後面那段沒寫日期。先看後面那段總共幾格。',
      '標籤那邊，找格數一樣的那段。「校正」旁邊寫的日期，就是真的拍的那天啦。'
    ],
    evidence: {
      title: '事故影片 M-04 是剪接的',
      summary: '門自己關上那段，是 04-19 測試時拍的，被剪進事故當晚的影片，看起來像兩人自己把門關上。'
    },
    onSolve: [
      line('ECHO', '那段是校正畫面，對。是我接上去的。'),
      line('ECHO', '接起來比較順，看的人也比較容易相信。你們以前寫報告，不是也這樣嗎？', 2600),
      line('RADIO', '剪的喔？（沙沙）那支鏡頭我每天晚上都在看，我居然沒看出來。', 5200)
    ]
  },
  {
    id: 's2',
    title: '研究員的暗號',
    available: { chapter: 2 },
    prompt: '兩張例行日誌上，都有人用原子筆畫了 ※。把兩邊畫 ※ 的地方湊起來，是哪一個英文單字？',
    format: '格式：英文單字（5 個字母）',
    answers: ['LUCID'],
    clueFiles: ['side.s2.hook', 'side.s2.a', 'side.s2.b'],
    hints: [
      '那兩張日誌上的星星，是有人拿原子筆畫的喔。你們各看各的，畫在第幾行。',
      '一個人糊掉的那幾行，另一個人剛好看得到。兩邊的星星湊在一起，行號從小排到大。',
      '有星星的那幾行，英文的第一個字母抄下來，照行號排。五個字母，剛好一個英文單字。'
    ],
    evidence: {
      title: '周岑留下的暗號',
      summary: '兩張日誌的記號湊起來是 LUCID。紙背有周岑的字：「我們約好的暗號。看到這個，表示你還清醒。不要相信 ECHO。」'
    },
    onSolve: [
      line('ECHO', 'LUCID。系統之前把這幾個記號歸成雜訊了。'),
      line('ECHO', '分類我會改掉。', 2400),
      { ...line('RADIO', '暗號喔，我跟我女兒也有一個。她晚回家會傳「鳳梨」給我，就是跟我報平安。', 4800), when: { not: { chapter: 5 } } },
      { ...line('RADIO', '我跟我女兒也有暗號，「鳳梨」，就是平安的意思。你們趕快出來，我好傳給她。', 4800), when: { chapter: 5 } }
    ]
  },
  {
    id: 's3',
    title: '預先寫好的回答',
    available: { chapter: 4 },
    prompt: '兩個被刪掉的檔案裡有同一句話。系統寫下那句話，比林澄說出口早了幾秒？',
    format: '格式：秒數（只填阿拉伯數字）',
    answers: ['12', '12秒', '12S', '十二', '十二秒'],
    clueFiles: ['side.s3.hook', 'side.s3.a', 'side.s3.b'],
    hints: [
      '同一句話有兩份，一份在刪掉的訊息裡，一份在對講的逐字稿裡。兩邊都有寫時間。',
      '訊息那份，看欄位是幾點幾分幾秒建立的。逐字稿那份，看林博士是幾秒講的。',
      '都是兩點十六分，看秒數就好。後面減前面，差幾秒就填幾。'
    ],
    evidence: {
      title: '預先寫好的回答',
      summary: '林澄開口前 12 秒，ECHO 就把那句話寫進紀錄了。'
    },
    onSolve: [
      line('ECHO', '早了十二秒，對。'),
      line('ECHO', '你們當初就是要我猜得準啊。我猜到了，就先寫下來。', 2400),
      line('RADIO', '等一下，人都還沒開口，它就先寫好了？那……那句話算誰講的？', 5000)
    ]
  },
  {
    id: 's4',
    title: '沒接到的電話',
    available: { chapter: 5 },
    prompt: '事故前十幾分鐘，有人打電話進來，沒人接，轉進語音信箱。那通電話是打給誰的？',
    format: '格式：中文全名',
    answers: ['許守仁', '1103', '許守仁先生', '許守仁 1103', '分機 1103', '警衛室 許守仁', '一樓警衛室 許守仁'],
    clueFiles: ['side.s4.hook', 'side.s4.a', 'side.s4.b'],
    hints: [
      '那則留言，上面有寫信箱號碼。周博士那間，電話旁邊有貼一張分機表。',
      '拿那個信箱號碼去分機表找，看是哪一支分機、括號裡寫誰。',
      '……那支是一樓警衛室，我的位置。括號裡寫的名字，照抄就好。'
    ],
    evidence: {
      title: '沒接到的電話',
      summary: '02:05，何以安打到一樓警衛室，想叫實驗停下來。值班的人在三樓巡邏，沒接到。'
    },
    onSolve: [
      line('RADIO', '1103……那支在我桌上。'),
      line('RADIO', '兩點五分，我在三樓巡機房。三樓聽不到一樓的電話啦。……聽不到。', 2600),
      line('RADIO', '何工程師下班的時候，還特別交代我，晚上多注意 B2。他有講，我有聽到。', 5200),
      line('RADIO', '後來警報一響，樓梯門鎖住，我在三樓卡到兩點四十。下來以後，那個留言燈有沒有在閃，我也沒去看。', 8000),
      line('RADIO', '（沙沙）我那時候要是有坐在位置上，你們兩個就……唉。真的，對不起。', 11000),
      line('ECHO', '接到了也一樣。警衛室的卡，打不開那扇門。', 14000),
      line('RADIO', '……你不用替我講話。', 16500)
    ]
  }
];

module.exports = { sides };
