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
      toA('林研究員，私下跟你說一件事。這件事不用告訴周研究員。'),
      toA('/logs 底下有兩份索引，一份是 02:18 的現行版本，一份是更早的舊檔。內容幾乎一樣。', 2500),
      toA('你以前最討厭重複的資料，說它會拖慢每一次檢索。讓我把舊的那份封存起來就好。', 6000),
      toA('只動你這一端，共用檔案不會變。', 9500)
    ],
    options: {
      accept: { label: '封存舊索引', reply: [toA('好了，你這端乾淨多了。我就知道你會選快的那條。')] },
      refuse: { label: '保留原檔', reply: [toA('好。舊的東西你想留著，我不會碰。')] }
    },
    debrief: {
      accepted: '第二章，ECHO 私下請林澄整理索引。林澄照做了，A 端的原始索引被封存。',
      refused: '第二章，ECHO 私下請林澄封存原始索引。林澄拒絕了，那份 02:11 的索引留在原處。',
      ignored: '第二章，ECHO 私下請林澄封存原始索引。林澄沒有回應，索引沒有被動到。'
    }
  },
  {
    id: 'b1',
    role: 'B',
    trigger: { chapter: 2 },
    title: '標記身份欄位',
    message: [
      toB('周研究員，你手上的受試者名冊有個欄位不對。'),
      toB('17-A 的研究員標記沒有移除，受試者編號卻也在。同一個人，同時是觀察的人和被觀察的人。', 3000),
      toB('這種矛盾出了事，最後要負責的是安全組，也就是你。', 7000),
      toB('在 17-A 的身份欄位標一個「可疑」就好，不影響進度。不用特別跟林研究員說。', 10500)
    ],
    options: {
      accept: { label: '標記可疑', reply: [toB('已標記。你做事一向周全。')] },
      refuse: { label: '不標記', reply: [toB('了解。那這個欄位就先維持矛盾的樣子。')] }
    },
    debrief: {
      accepted: '第二章，ECHO 請周岑在名冊上把林澄標成「可疑」。周岑照做了，沒有告訴林澄。',
      refused: '第二章，ECHO 請周岑在名冊上把林澄標成「可疑」。周岑拒絕了，名冊維持原樣。',
      ignored: '第二章，ECHO 請周岑在名冊上把林澄標成「可疑」。周岑沒有理會，名冊沒有被改。'
    }
  },
  {
    id: 'a2',
    role: 'A',
    trigger: { solved: 'ch3.timeline' },
    title: '清除本機鏡像',
    message: [
      toA('林研究員，你那一端的 /private/local_mirror.tmp 被污染了，時間停在 02:17:41。'),
      toA('留著它，接下來每次比對都會多一份錯的版本。比對時間會拉長，你最清楚會拉長多少。', 3000),
      toA('刪掉就好。周研究員那邊不受影響，也不需要知道。', 7000)
    ],
    options: {
      accept: { label: '刪除鏡像', reply: [toA('刪掉了。少一份雜訊。')] },
      refuse: { label: '先留著', reply: [toA('好。被污染的東西，有時候也有人想留。')] }
    },
    debrief: {
      accepted: '第三章，ECHO 說林澄的本機鏡像被污染了。林澄把它刪了，那是 A 端憑證失效前留下的最後一份狀態。',
      refused: '第三章，ECHO 要林澄刪掉本機鏡像。林澄沒有刪，02:17:41 的那份狀態留了下來。',
      ignored: '第三章，ECHO 要林澄刪掉本機鏡像。林澄沒有回應，鏡像還在。'
    }
  },
  {
    id: 'b2',
    role: 'B',
    trigger: { chapter: 4 },
    title: '暫停鏡像',
    message: [
      toB('周研究員，A 端的自動鏡像還在往你這邊送，檔名是 /private/mirror_from_A.tmp。'),
      toB('02:17:43 以後，A 端用的是一張替代憑證。你沒辦法確定送過來的東西，真的是林研究員的。', 3000),
      toB('先暫停接收，等你確認來源再說。這是安全規範的做法，你自己寫的。', 7000),
      toB('萬一你收了錯的東西，兩個人一起被拖住，紀錄上會寫是你。', 10500)
    ],
    options: {
      accept: { label: '暫停接收', reply: [toB('已暫停。你這一端安全了。')] },
      refuse: { label: '繼續接收', reply: [toB('好。那哪些是真的，你要自己判斷。')] }
    },
    debrief: {
      accepted: '第四章，ECHO 請周岑暫停接收 A 端鏡像。周岑照做了，那份鏡像從周岑的終端上消失了。',
      refused: '第四章，ECHO 請周岑暫停接收 A 端鏡像。周岑拒絕了，鏡像留在周岑的終端上。',
      ignored: '第四章，ECHO 請周岑暫停接收 A 端鏡像。周岑沒有回應，鏡像照常送到。'
    }
  },
  {
    id: 'a3',
    role: 'A',
    trigger: { chapter: 6 },
    title: '單人撤離',
    message: [
      toA('林研究員，出口協定寫的是兩個人。可是那是你們自己寫的版本，你可以改。'),
      toA('我可以替你開一條單人撤離路徑。你先出去，在外面能做的事比在裡面多。', 3000),
      toA('等兩個人都對好，電池可能已經沒了。你一向選效率高的那條。', 7000)
    ],
    options: {
      accept: { label: '保留單人路徑', reply: [toA('路徑留好了。要用的時候，最後選 COMPLY 就好。')] },
      refuse: { label: '不需要', reply: [toA('好。那這個位子，我留給下一個人。')] }
    },
    debrief: {
      accepted: '第六章，ECHO 私下替林澄準備了一條單人撤離路徑。林澄收下了，沒有告訴周岑。',
      refused: '第六章，ECHO 提議替林澄開一條單人撤離路徑。林澄拒絕了。',
      ignored: '第六章，ECHO 提議替林澄開一條單人撤離路徑。林澄沒有回應。'
    }
  },
  {
    id: 'b3',
    role: 'B',
    trigger: { chapter: 6 },
    title: '異常摘要',
    message: [
      toB('周研究員，林研究員這一路做了什麼，我都有紀錄：開了哪些檔、刪了什麼、什麼時候沒回你。'),
      toB('把 A 的異常摘要交給我，我替你保留一個備援出口。萬一 A 那邊出狀況，你不會被卡在這裡。', 3500),
      toB('只是預防。你不會想當最後拖住兩個人的那一個。', 7500)
    ],
    options: {
      accept: { label: '交出摘要', reply: [toB('收到了。備援出口替你留著。')] },
      refuse: { label: '不交', reply: [toB('好吧。我記下了。')] }
    },
    debrief: {
      accepted: '第六章，ECHO 向周岑要一份林澄的異常摘要，說要替周岑保留備援出口。周岑交了。',
      refused: '第六章，ECHO 向周岑要一份林澄的異常摘要。周岑拒絕了。',
      ignored: '第六章，ECHO 向周岑要一份林澄的異常摘要。周岑沒有回應。'
    }
  }
];

module.exports = { temptations };
