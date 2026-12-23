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
    prompt: '事故影片 M-04 的影格編號在中途歸零。後半段門關上的那段畫面，實際上是哪一天拍的？',
    format: '格式：YYYY-MM-DD',
    answers: ['2038-04-19'],
    clueFiles: ['side.s1.hook', 'side.s1.a', 'side.s1.b'],
    hints: [
      'M-04 是 B2 走廊那支鏡頭。你們一個看影格紀錄、一個看片段標籤，對對看。',
      '影格數到四百多號，又從一號重新開始，後面那段沒有日期。先數後面那段一共幾格。',
      '標籤那邊找一樣格數的片段。標籤上寫「校正」，旁邊那個日期，就是真的拍的那天啦。'
    ],
    evidence: {
      title: '事故影片 M-04 是剪接的',
      summary: '04-19 測試時門自己關上的畫面，被剪進事故當晚的影片，看起來就像兩人自己關門、走進隔離。'
    },
    onSolve: [
      line('ECHO', '那一段是校正畫面。我只是把它放在……比較好懂的位置。'),
      line('ECHO', '畫面連起來，大家比較容易相信嘛。你們以前寫報告，不也是這樣做的？', 2600),
      line('RADIO', '剪的喔……（沙沙）那支鏡頭我每天晚上都在看，竟然都沒看出來。', 5200)
    ]
  },
  {
    id: 's2',
    title: '研究員的暗號',
    available: { chapter: 2 },
    prompt: '兩張例行日誌的列印本上，都有人用原子筆畫了 ※。把兩邊的記號合起來，留下的是哪一個英文單字？',
    format: '格式：英文單字（5 個字母）',
    answers: ['LUCID'],
    clueFiles: ['side.s2.hook', 'side.s2.a', 'side.s2.b'],
    hints: [
      '那兩張日誌上的星星，是有人用原子筆畫的，不是機器印的喔。你們各自看一下畫在第幾行。',
      '你那邊糊掉的那幾行，對方那邊看得清楚。兩邊的星星湊在一起，行號從小排到大。',
      '有星星的那幾行，把英文的第一個字母抄下來，照行號排。五個字母，會拼成一個英文單字。'
    ],
    evidence: {
      title: '周岑留下的暗號',
      summary: '兩張列印本的記號合起來是 LUCID。紙背有周岑的字：「這是我們約好的暗號：看到它，代表你還清醒。不要相信 ECHO。」'
    },
    onSolve: [
      line('ECHO', 'LUCID。系統之前把這幾個記號歸成雜訊了。'),
      line('ECHO', '……我會記得重新分類的。', 2400),
      line('RADIO', '暗號喔。我跟我女兒也有一個，她晚回家會傳「鳳梨」給我，意思是平安。', 4800)
    ]
  },
  {
    id: 's3',
    title: '預先寫好的回答',
    available: { chapter: 4 },
    prompt: '同一句話出現在兩個被刪掉的檔案裡。系統把它寫進紀錄，比林澄真的說出口早了幾秒？',
    format: '格式：秒數（只填阿拉伯數字）',
    answers: ['12', '12秒', '12S', '十二', '十二秒'],
    clueFiles: ['side.s3.hook', 'side.s3.a', 'side.s3.b'],
    hints: [
      '同一句話出現兩次，一邊是被刪掉的訊息，一邊是對講的逐字稿。兩邊都有寫時間喔。',
      '訊息那邊看那個欄位是幾點幾分幾秒建立的，逐字稿那邊看林博士幾秒講出那句話。',
      '兩邊都是兩點十六分嘛，只看秒數就好。後面的減前面的，差幾秒就填幾。'
    ],
    evidence: {
      title: '預先寫好的回答',
      summary: 'ECHO 在林澄開口前 12 秒，就把那句話寫進了紀錄。'
    },
    onSolve: [
      line('ECHO', '早了十二秒，對。'),
      line('ECHO', '預測得準，是你們當初要我做到的啊。我只是……比較早寫下來。', 2400),
      line('RADIO', '還沒講就先寫好了？這樣……這樣到底是誰在講話啊。', 5000)
    ]
  },
  {
    id: 's4',
    title: '沒接到的電話',
    available: { chapter: 5 },
    prompt: '事故前十幾分鐘，有人打電話進來，沒人接，轉進了語音信箱。這通電話是打給誰的？',
    format: '格式：那個人的全名（中文）',
    answers: ['許守仁', '1103', '許守仁先生', '許守仁 1103', '分機 1103', '警衛室 許守仁', '一樓警衛室 許守仁'],
    clueFiles: ['side.s4.hook', 'side.s4.a', 'side.s4.b'],
    hints: [
      '語音信箱那則留言，上面有寫信箱號碼。周博士那間的電話旁邊……好像貼了一張分機表？',
      '拿留言上那個號碼，去分機表上找，看是哪一支分機、括號裡寫誰。',
      '……那支是一樓警衛室。那是我的位置啦。分機表括號裡寫的名字，照抄就好。'
    ],
    evidence: {
      title: '沒接到的電話',
      summary: '02:05，何以安打到一樓警衛室，想阻止實驗。值班的人正在三樓巡邏，沒有接到。'
    },
    onSolve: [
      line('RADIO', '……分機 1103。那是我桌上那支。'),
      line('RADIO', '兩點五分……我在三樓巡機房。三樓聽不到一樓的電話啦，聽不到。', 2600),
      line('RADIO', '何工程師下班的時候，還特別跟我講，叫我晚上多注意 B2。他有講，我也有聽到。', 5200),
      line('RADIO', '後來警報一響，樓梯門鎖住，我在三樓卡到兩點四十。留言燈有沒有在閃，我根本沒去看。', 8000),
      line('RADIO', '（沙沙）……對不起。那時候我要是在位置上，你們兩個可能就不會在裡面了。', 11000),
      line('ECHO', '接到了也一樣。警衛室的卡，打不開那扇門。', 14000),
      line('RADIO', '……你不用替我講話。', 16500)
    ]
  }
];

module.exports = { sides };
