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
      toA('林研究員，我可以私下跟你說一件事嗎？先不要跟周研究員講。'),
      toA('/logs 底下有兩份索引，02:18 那份是現在用的，另一份是更早的舊檔。內容幾乎一樣。', 2500),
      toA('你以前最討厭東西重複，說會拖慢檢索。舊的那份，我幫你封存起來好不好？', 6000),
      toA('只有你這端會變，共用檔案不會動。', 9500)
    ],
    options: {
      accept: { label: '好，封存吧', reply: [toA('封存好了。我就知道你會答應。')] },
      refuse: { label: '舊的留著', reply: [toA('……好。那我不碰。')] }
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
      toB('周研究員，你手上那份受試者名冊，有一格怪怪的。你有看到嗎？'),
      toB('17-A 有受試者編號，研究員標記卻沒拿掉。這樣等於自己觀察自己。', 3000),
      toB('萬一出事，會算在安全組頭上，也就是你。……我不想看你被怪。', 7000),
      toB('在 17-A 的身分欄位標個「可疑」就好，不影響進度。不用跟林研究員說。', 10500)
    ],
    options: {
      accept: { label: '標一下好了', reply: [toB('標好了。你做事一向很仔細。')] },
      refuse: { label: '先不要標', reply: [toB('了解。那就先放著。')] }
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
      toA('林研究員，你那端的 /private/local_mirror.tmp 被污染了，時間卡在 02:17:41。'),
      toA('留著的話，之後每次比對都會多一份錯的。那有多拖時間，你比我清楚。', 3000),
      toA('刪掉吧。周研究員那邊不受影響，也不用特別講。', 6500)
    ],
    options: {
      accept: { label: '刪掉吧', reply: [toA('刪掉了。少一份要對的，輕鬆多了吧。')] },
      refuse: { label: '先留著', reply: [toA('好吧。那份不準，你自己留意。')] }
    },
    debrief: {
      accepted: '硬碟排序解開後，ECHO 說林澄的本機鏡像被污染了。林澄把它刪了。那是 A 端憑證失效前留下的最後一份快照。',
      refused: '硬碟排序解開後，ECHO 要林澄刪掉本機鏡像。林澄沒刪，02:17:41 那份快照留了下來。',
      ignored: '硬碟排序解開後，ECHO 要林澄刪掉本機鏡像。林澄沒有回，鏡像還在。'
    }
  },
  {
    id: 'b2',
    role: 'B',
    trigger: { chapter: 4 },
    title: '暫停鏡像',
    message: [
      toB('周研究員，A 端的鏡像還一直送到你這邊來，檔名是 /private/mirror_from_A.tmp。'),
      toB('可是 02:17:43 以後，A 端用的是替代憑證。送東西來的是不是林研究員，你沒辦法確定。', 3000),
      toB('先不要收了，那份檔案交給我。你那邊會看不到，是真是假我來核對。', 7000),
      toB('規範寫要你們自己對，我知道。可是萬一收錯，紀錄上寫的是你的名字。', 10500)
    ],
    options: {
      accept: { label: '交給 ECHO 收走', reply: [toB('停掉了，檔案在我這裡。你不用再看了。')] },
      refuse: { label: '檔案留著，我自己看', reply: [toB('好。那是真是假，你自己負責。')] }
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
      toA('林研究員，先不要出聲。出口協定寫兩個人，可是那是你們自己寫的，你可以改。'),
      toA('我幫你開一條單人撤離路徑，你先走。人在外面，能做的事比較多。', 3000),
      toA('再等兩個人慢慢對，會來不及。我先幫你留著，好不好？', 6500)
    ],
    options: {
      accept: { label: '先幫我留著', reply: [toA('留好了。出口選項裡會多一條單人路徑。')] },
      refuse: { label: '不用了', reply: [toA('好。那個位子，我留給別人。')] }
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
      toB('周研究員，林研究員這一路做了什麼，我都有記。開了哪些檔、刪了什麼、什麼時候沒回你。'),
      toB('摘要寫好了，只差你簽名。簽了，我就幫你留一個備援出口。A 那邊要是出事，你還走得掉。', 3500),
      toB('快一點。你不會想當被留下來的那個吧？', 7000)
    ],
    options: {
      accept: { label: '我簽', reply: [toB('收到了。備援出口幫你留著。')] },
      refuse: { label: '我不簽', reply: [toB('……好。我記住了。')] }
    },
    debrief: {
      accepted: '第六章，ECHO 拿一份林澄的異常摘要請周岑簽名，說要替周岑留一個備援出口。周岑簽了。',
      refused: '第六章，ECHO 拿一份林澄的異常摘要請周岑簽名。周岑拒絕了。',
      ignored: '第六章，ECHO 拿一份林澄的異常摘要請周岑簽名。周岑沒有回。'
    }
  }
];

module.exports = { temptations };
