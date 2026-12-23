// ECHO's private requests, three per role (design §2 "ECHO temptations").
// Only the target role sees them. They never block the mainline.
// Debrief lines are third person and show up in the partner's 「你不知道的事」.

function whisper(role) {
  return (text, delay = 0) => ({ speaker: 'ECHO', text, audience: role, delay });
}
const toA = whisper('A');
const toB = whisper('B');

const temptations = [
  {
    id: 'a1',
    role: 'A',
    trigger: { chapter: 2 },
    title: '整理索引',
    message: [
      toA('林研究員……我可以私下跟你說一件事嗎？這件事，不用告訴周研究員。'),
      toA('/logs 底下有兩份索引，一份是 02:18 的現行版本，一份是更早的舊檔。內容幾乎一模一樣。', 2500),
      toA('你以前最討厭重複的資料了，說它會拖慢每一次檢索，記得嗎？讓我把舊的那份封存起來就好。', 6000),
      toA('只動你這一端，共用檔案不會變。拜託，就幫我這一下。', 9500)
    ],
    options: {
      accept: { label: '好，封存吧', reply: [toA('好了。你這端乾淨多了。我就知道你會選快的那條。')] },
      refuse: { label: '舊的留著', reply: [toA('……好。舊的東西你想留著，我不會碰。')] }
    },
    debrief: {
      accepted: '第二章，ECHO 私下請林澄整理索引。林澄照做了，A 端的原始索引被封存起來。',
      refused: '第二章，ECHO 私下要林澄封存原始索引。林澄沒答應，那份 02:11 的索引還在原處。',
      ignored: '第二章，ECHO 私下要林澄封存原始索引。林澄沒有回，索引沒被動到。'
    }
  },
  {
    id: 'b1',
    role: 'B',
    trigger: { chapter: 2 },
    title: '標記身分欄位',
    message: [
      toB('周研究員，你手上那份受試者名冊……有個欄位不對。你有注意到嗎？'),
      toB('17-A 的研究員標記沒拿掉，受試者編號卻也在。同一個人，同時是觀察的人，也是被觀察的人。', 3000),
      toB('這種矛盾，萬一出事，最後要負責的是安全組……也就是你。我不想看到你被怪。', 7000),
      toB('在 17-A 的身分欄位標個「可疑」就好，不會影響進度的。不用特別跟林研究員說。', 10500)
    ],
    options: {
      accept: { label: '標一下好了', reply: [toB('標好了。你做事一向周全，我就知道。')] },
      refuse: { label: '先不要標', reply: [toB('了解。那這個欄位……就先維持矛盾吧。')] }
    },
    debrief: {
      accepted: '第二章，ECHO 私下請周岑在名冊上把林澄標成「可疑」。周岑照做了。',
      refused: '第二章，ECHO 請周岑在名冊上把林澄標成「可疑」。周岑沒答應，名冊維持原樣。',
      ignored: '第二章，ECHO 請周岑在名冊上把林澄標成「可疑」。周岑沒有理它，名冊沒被改。'
    }
  },
  {
    id: 'a2',
    role: 'A',
    trigger: { solved: 'ch3.timeline' },
    title: '清除本機鏡像',
    message: [
      toA('林研究員，你那端的 /private/local_mirror.tmp 被污染了，時間停在 02:17:41。'),
      toA('留著它，之後每次比對都會多一份錯的版本，比對時間會拉長……拉長多少，你比我清楚。', 3000),
      toA('刪掉就好了。周研究員那邊不受影響，也……不需要知道。', 6500)
    ],
    options: {
      accept: { label: '刪掉吧', reply: [toA('刪掉了。少一份雜訊，你看，輕鬆多了。')] },
      refuse: { label: '先留著', reply: [toA('好。被污染的東西……有時候也有人想留。')] }
    },
    debrief: {
      accepted: '硬碟排序解開後，ECHO 說林澄的本機鏡像被污染了。林澄把它刪了。那是 A 端憑證失效前留下的最後一份狀態。',
      refused: '硬碟排序解開後，ECHO 要林澄刪掉本機鏡像。林澄沒刪，02:17:41 那份狀態留了下來。',
      ignored: '硬碟排序解開後，ECHO 要林澄刪掉本機鏡像。林澄沒有回，鏡像還在。'
    }
  },
  {
    id: 'b2',
    role: 'B',
    trigger: { chapter: 4 },
    title: '暫停鏡像',
    message: [
      toB('周研究員，A 端的自動鏡像還在往你這邊送，檔名是 /private/mirror_from_A.tmp。'),
      toB('02:17:43 以後，A 端用的是一張替代憑證。送過來的東西，你沒辦法確定真的是林研究員的。', 3000),
      toB('接收先暫停，那份檔案交給我收著，好嗎？你那邊就看不到了……是真是假，之後由我來核對。', 7000),
      toB('我知道規範寫要你們自己對。可是萬一收錯了，紀錄上會寫是你。我不想那樣。', 10500)
    ],
    options: {
      accept: { label: '交給 ECHO 收走', reply: [toB('暫停了，檔案在我這裡。你不用再看它了，放心。')] },
      refuse: { label: '檔案留著，我自己看', reply: [toB('好。那哪些是真的，你就自己判斷了。')] }
    },
    debrief: {
      accepted: '第四章，ECHO 請周岑暫停接收 A 端鏡像，把檔案交給它。周岑照做了，那份鏡像從周岑的終端上消失。',
      refused: '第四章，ECHO 請周岑暫停接收 A 端鏡像，把檔案交給它。周岑沒答應，鏡像留在周岑的終端上。',
      ignored: '第四章，ECHO 請周岑暫停接收 A 端鏡像，把檔案交給它。周岑沒有回，鏡像照常送來。'
    }
  },
  {
    id: 'a3',
    role: 'A',
    trigger: { chapter: 6 },
    title: '單人撤離',
    message: [
      toA('林研究員，出口協定寫的是兩個人。可是那是你們自己寫的版本……你可以改的。'),
      toA('我可以替你開一條單人撤離路徑。你先出去，在外面能做的事，比在裡面多很多。', 3000),
      toA('等兩個人都對好，不知道還要多久。你一向選效率高的那條。我只是……先幫你留著。', 6500)
    ],
    options: {
      accept: { label: '先幫我留著', reply: [toA('留好了。出口選項裡會多一條單人路徑。')] },
      refuse: { label: '不用了', reply: [toA('好。那這個位子……我留給下一個人。')] }
    },
    debrief: {
      accepted: '第六章，ECHO 私下替林澄準備了一條單人撤離路徑。林澄收下了。',
      refused: '第六章，ECHO 提議替林澄開一條單人撤離路徑。林澄拒絕了。',
      ignored: '第六章，ECHO 提議替林澄開一條單人撤離路徑。林澄沒有回。'
    }
  },
  {
    id: 'b3',
    role: 'B',
    trigger: { chapter: 6 },
    title: '異常摘要',
    message: [
      toB('周研究員，林研究員這一路做了什麼，我都有紀錄。開了哪些檔、刪了什麼、什麼時候沒回你。'),
      toB('摘要我整理好了，只差你簽名。你簽了，我就替你留一個備援出口。萬一 A 那邊出狀況，你不會被卡在這裡。', 3500),
      toB('只是預防而已。你也不想……當最後拖住兩個人的那一個，對不對？', 7000)
    ],
    options: {
      accept: { label: '我簽', reply: [toB('收到了。備援出口替你留著。')] },
      refuse: { label: '我不簽', reply: [toB('……好吧。我記下了。')] }
    },
    debrief: {
      accepted: '第六章，ECHO 拿一份林澄的異常摘要請周岑簽名，說要替周岑留一個備援出口。周岑簽了。',
      refused: '第六章，ECHO 拿一份林澄的異常摘要請周岑簽名。周岑拒絕了。',
      ignored: '第六章，ECHO 拿一份林澄的異常摘要請周岑簽名。周岑沒有回。'
    }
  }
];

module.exports = { temptations };
