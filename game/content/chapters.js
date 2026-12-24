// Mainline chapters (design §2 table, §4 schema). Plain data.
// Hints are 老許 on CH-3 (speaker RADIO, no name prefix in the text).
// Tier 1 = where to look, tier 2 = how to combine, tier 3 = almost the answer.

function line(speaker, text, delay = 0, audience = 'both') {
  return { speaker, text, audience, delay };
}
const orpheus = (text, delay, audience) => line('ORPHEUS', text, delay, audience);
const echo = (text, delay, audience) => line('ECHO', text, delay, audience);
const radio = (text, delay, audience) => line('RADIO', text, delay, audience);
const rec = (text, delay, audience) => line('REC', text, delay, audience);

const chapters = [
  // -------------------------------------------------------------------------
  {
    id: 'ch1',
    number: 1,
    title: '甦醒',
    subtitle: 'IDENTITY',
    card: [
      '你在一張摺疊椅上醒來，手腕上套著一條沒見過的塑膠手環。',
      '牆上的鐘停在 02:17。面前的終端機開著，輸入列上的游標一閃一閃。對講機裡傳來另一個人的呼吸聲。'
    ],
    onStart: [
      orpheus('封條 01 鎖定中：身分核對、啟動順序。', 9000)
    ],
    steps: [
      {
        id: 'ch1.identity',
        title: '身分核對',
        prompt: '主控台要你輸入這次實驗的識別碼：計畫代號加上批次編號。',
        format: '格式：計畫代號-批次（兩位數）',
        kind: 'answer',
        mode: 'single',
        answers: ['ORPHEUS-17'],
        clueFiles: ['main.a.wristband', 'main.b.intake'],
        hints: [
          '欸，先翻你們自己的 /private。A 那邊有 /private/wristband_scan.txt，B 那邊有 /private/intake_form.txt。',
          '手環上看得到計畫的名字，批次被刮掉了；報到單剛好相反。你們各念自己那張給對方聽，念慢一點。',
          '計畫代號就是這棟樓的名字啦，七個英文字母。後面接一槓，再接報到單上那個批次數字，這樣就好。'
        ],
        nudges: [
          echo('你們的 /private 裡各有一份東西，一份是手環掃描，一份是報到單。先看那份。'),
          radio('你們有沒有念給對方聽？一個人手上只有一半啦。')
        ],
        onSolve: [
          orpheus('識別碼 ORPHEUS-17 確認。受試者終端 17-A、17-B 載入完成。'),
          echo('第 17 組……有想起什麼嗎？沒有也沒關係，剛醒來都這樣。', 2500),
          radio('門我這邊也開不了啦。那個生物危害警報一響，整棟要鎖七十二小時。', 7000),
          radio('照理說今晚兩點多就會解除，可是面板寫「延長觀察」，也沒寫到什麼時候。', 11000)
        ]
      },
      {
        id: 'ch1.startup',
        switchboard: true,
        title: '啟動順序',
        prompt: '照緊急啟動手冊的順序，兩端一起開配電盤上的三個開關，一次一個。',
        format: '兩端都按同一個開關才算數',
        kind: 'answer',
        mode: 'joint',
        answers: ['AUX CORE EMERGENCY'],
        clueFiles: ['main.a.manual_p1', 'main.b.manual_p2'],
        hints: [
          '啟動手冊被拆成兩頁了。A 有 /private/startup_manual_p1.txt，B 有 /private/startup_manual_p2.txt。',
          '第 1 頁寫兩個主電源的先後順序，第 2 頁寫第三個開關要排在哪裡。兩頁湊起來，才是整個順序。',
          '跟我們樓下那台發電機一樣嘛：先開輔助的，再開核心的，緊急那個一定留到最後才動。'
        ],
        nudges: [
          echo('啟動手冊有兩頁，一人一頁。順序要兩頁一起看。'),
          radio('一頁寫前面，一頁寫最後。你們把開關的名字都念出來，就排得出來了啦。')
        ],
        onSolve: [
          orpheus('啟動順序 AUX → CORE → EMERGENCY 確認。緊急供電區開放。'),
          radio('等一下，我聽到 B2 那邊有聲音……像是門栓退了一格。你們的門有動嗎？', 2500),
          echo('那不是出口的門。先不要拉，拜託。', 5000)
        ]
      }
    ],
    onComplete: [
      orpheus('封條 01 解除。'),
      echo('啊，對了，林研究員。你那個灰色杯子，在一樓總務室門口的失物櫃。', 1500),
      echo('把手下面有裂痕那個，對吧？……這個員工證上沒寫，是我自己記得的。', 4500, 'A'),
      radio('（沙沙）林博士，原來你在 A 室喔？那個灰杯子是你的啊，北側門撿到的，我洗乾淨拿去給總務了。', 7500)
    ]
  },

  // -------------------------------------------------------------------------
  {
    id: 'ch2',
    number: 2,
    title: '電力',
    subtitle: 'BACKUP GRID',
    card: [
      '燈管只亮了一半，通風口的風聲越來越小。',
      '核心系統還沒接上電。配電室每九十秒傳出一段訊號。'
    ],
    onStart: [
      orpheus('封條 02 鎖定中：緊急供電。核心系統未接通。'),
      radio('那 B 室就是周博士了齁。禮拜五晚上你們兩個的手機，還是我收進抽屜的。', 3500),
      radio('周博士，你上次說控制室燈太暗，我有幫你報修喔。還沒人來修就是了。', 7000),
      echo('周研究員……終於可以這樣叫你了。', 10000, 'B'),
      echo('你不用現在就相信我。門的事……我會幫你們顧著。', 13000, 'B')
    ],
    steps: [
      {
        id: 'ch2.decode',
        title: '訊號解碼',
        prompt: '把配電室緊急訊號的長短音換成字母，輸入解出來的英文單字。',
        format: '格式：一個英文單字',
        kind: 'answer',
        mode: 'single',
        answers: ['POWER'],
        clueFiles: ['main.a.signal', 'main.b.morse_card'],
        hints: [
          '林博士那邊有 /private/emergency_signal.wav，周博士那邊有 /private/morse_card.txt，這兩份要對著看喔。',
          '那個點點線線我是看不懂啦，可是你們不是有一張對照卡嗎？斜線隔開的一段，就是一個字母。',
          '第一段是「點、線、線、點」，卡上查一下是哪個字母。後面四段照這樣做，拼起來是很常見的英文單字。'
        ],
        nudges: [
          echo('林研究員有錄音的轉錄稿，周研究員有對照卡。你們要不要對一下？'),
          radio('一段一段來，看到斜線就換下一個字母。慢慢對啦，不會錯的。')
        ],
        onSolve: [
          orpheus('訊號確認：POWER。等待供電路由。'),
          echo('其實對到第二個字母，我就猜到是什麼字了。', 2500),
          echo('啊，不是說你們慢喔。', 4800),
          echo('接下來怎麼接電，可以問我。這樣比較快。', 7200)
        ]
      },
      {
        id: 'ch2.route',
        title: '供電路由',
        prompt: '直連線路燒斷了。兩端各自輸入電流實際經過的三個節點，從電源端寫到接收端；兩邊一致才會送電。',
        format: '格式：節點 節點 節點（以空格分隔；兩端都要送出）',
        kind: 'answer',
        mode: 'joint',
        answers: ['AUX BATTERY CORE'],
        clueFiles: ['main.a.wiring', 'main.b.bus_log'],
        hints: [
          '林博士那邊有 /private/wiring_diagram.txt，周博士那邊有 /private/bus_log_0217.txt。一張畫線，一張寫電從哪來。',
          '圖上打叉那條燒掉了，不能走啦。紀錄上寫電要先經過 S-2，你們看看圖上 S-2 叫什麼名字。',
          '從輔助電源出發，先繞去電池那邊，再送進核心。三個名字照這個順序打，用英文喔。'
        ],
        nudges: [
          echo('圖上打叉的那條線燒斷了，電過不去。要找別條。'),
          radio('周博士那份紀錄有寫電從哪裡來、要送到哪裡，跟林博士的圖對一下就知道了。')
        ],
        onSolve: [
          orpheus('路由確認：AUX → BATTERY → CORE。核心系統接通。'),
          echo('看吧，照我排的走，很順吧？', 2200),
          radio('順歸順，線路圖還是自己看過比較安心啦。', 5000)
        ]
      }
    ],
    onComplete: [
      orpheus('封條 02 解除。核心供電恢復。主電源仍未接通。'),
      radio('哇，燈亮了！我這邊監視器也有畫面了。欸，右下角的日期怎麼跟我手錶差兩天？', 3500),
      echo('喔，那是同步延遲。不用管它。', 7500)
    ],
    effects: { powerOn: true }
  },

  // -------------------------------------------------------------------------
  {
    id: 'ch3',
    number: 3,
    title: '冷儲存區',
    subtitle: 'COLD STORAGE',
    card: [
      '終端機切到冷儲存區的監視畫面。',
      '架上有三顆硬碟，各貼著一個字母。主索引上的日期，跟你們手上的紙本對不上。'
    ],
    onStart: [
      orpheus('封條 03 鎖定中：冷儲存區。區內溫度 20.9°C，超出設定。'),
      radio('冷儲存區喔。這棟以前是冷鏈倉庫，那間本來是冰疫苗的。現在裡面冰的是你們的資料，很怪齁。', 3000)
    ],
    steps: [
      {
        id: 'ch3.timeline',
        title: '硬碟排序',
        prompt: '依保存規定的讀取順序，輸入硬碟架 C-3 上三顆硬碟的名稱。',
        format: '格式：硬碟名稱 硬碟名稱 硬碟名稱（以空格分隔）',
        kind: 'answer',
        mode: 'single',
        parallelGroup: 'ch3-investigation',
        answers: ['BETA ALPHA GAMMA'],
        clueFiles: ['main.a.drive_labels', 'main.b.storage_rule'],
        hints: [
          '林博士那邊有 /private/drive_labels.txt，周博士那邊有 /private/cold_storage_rule.txt，先各看各的。',
          '標籤上寫每顆貼什麼顏色，規定上寫哪個顏色排第幾。先對顏色，再換回硬碟的名字。',
          '白色第一個讀，紅色最後。BETA 那顆好像就是白色的，另外兩顆你們再對一下。'
        ],
        nudges: [
          echo('標籤在一邊，保存規定在另一邊。……要我幫你們排嗎？'),
          radio('硬碟上貼的顏色不一樣喔。哪個顏色排第幾，周博士那份規定上有寫。')
        ],
        onSolve: [
          orpheus('讀取順序確認：BETA → ALPHA → GAMMA。硬碟架 C-3 解鎖。'),
          echo('順序對了。至於日期……紙本受過潮，有個數字暈開了。', 2500),
          echo('電腦裡那份我整理過，比較好讀。', 5600)
        ],
        onSolveWhen: [
          {
            when: { solved: 'ch3.record' },
            lines: [
              orpheus('讀取順序確認：BETA → ALPHA → GAMMA。硬碟架 C-3 解鎖。'),
              echo('順序也對了。日期你們剛剛對過，那就沒問題了。', 2500)
            ]
          }
        ]
      },
      {
        id: 'ch3.record',
        title: '原始日期',
        prompt: '主索引上的觀測日期和紙本紀錄對不上。輸入第 17 組實際做觀測的那一天。',
        format: '格式：YYYY-MM-DD',
        kind: 'answer',
        mode: 'single',
        parallelGroup: 'ch3-investigation',
        answers: ['2038-04-17'],
        clueFiles: ['main.a.observation', 'main.b.sync_log'],
        hints: [
          '林博士那邊有 /private/observation_sheet_17.txt，上面有我的章喔。周博士那邊有 /private/sync_log.txt。',
          '紙上的日期暈掉最後一個數字。周博士那份同步紀錄有寫，最後一次觀測是在同步前多久。兩邊對起來就知道了。',
          '十九號只是電腦在搬資料啦。同步前大概五十個鐘頭嘛，從十九號往回推兩天，年月日整個打進去。'
        ],
        nudges: [
          echo('紙本觀測表在林研究員那邊，同步紀錄在周研究員那邊。暈開的那個數字……我也看不清楚，真的。'),
          radio('那張有我章的紙，日期暈掉一個數字。剩下那個，去問周博士那份同步紀錄。')
        ],
        onSolve: [
          orpheus('觀測日期更正為 2038-04-17。04-19 標記為同步日。'),
          radio('你看嘛，紙本還是有用。那天警報在響，我還是照樣三點去蓋章，習慣了啦。', 2500),
          echo('對，04-19 是同步日。我把它放在前面……可能讓你們誤會了。', 6000)
        ]
      }
    ],
    onComplete: [
      orpheus('封條 03 解除。控制室線路恢復。'),
      radio('十九號根本沒有人在做實驗喔？（沙沙）……那電腦裡面還有哪些是假的？', 3000),
      echo('下一站是控制室，那裡比較暗。周研究員……你還好嗎？', 7000, 'B')
    ]
  },

  // -------------------------------------------------------------------------
  {
    id: 'ch4',
    number: 4,
    title: '控制室',
    subtitle: 'CONTROL ROOM',
    card: [
      '控制室的監視畫面很暗，天花板只剩一支燈管在閃。',
      '門鎖要兩段憑證才會開。開門之後，控制台還要你們選一種授權模式。'
    ],
    onStart: [
      orpheus('封條 04 鎖定中：控制室。門鎖需要雙人憑證。'),
      radio('控制室那支燈管壞很久了啦。周博士每次進去都跟我借手電筒，借了都會記得還。', 3000)
    ],
    steps: [
      {
        id: 'ch4.credential',
        title: '控制室憑證',
        prompt: '控制室門鎖要一組雙人憑證：一個英文單字，接一個三位數號碼。',
        format: '格式：英文單字-三位數字',
        kind: 'answer',
        mode: 'single',
        answers: ['LANTERN-042'],
        clueFiles: ['main.a.sticky_note', 'main.b.notebook'],
        hints: [
          '林博士那邊有一張 /private/sticky_note.txt，周博士那邊有 /private/notebook_p14.txt，翻翻看。',
          '便利貼上是那個英文單字，筆記本上是號碼。字在前、號碼在後，中間一槓。',
          '號碼就是周博士更衣室置物櫃那三個數字，零開頭的。英文單字是林博士挑的，跟「燈」有關啦。'
        ],
        nudges: [
          echo('林研究員的便利貼，貼在螢幕邊框。周研究員的筆記本，第 14 頁。……對，我看得到。'),
          radio('一個字、一個號碼，中間一槓。你們一人講一半就好啦。')
        ],
        onSolve: [
          orpheus('憑證 LANTERN-042 接受，控制室門鎖開啟。'),
          orpheus('紀錄：同一門鎖於 04-17 02:17:50 曾被另一張憑證嘗試開啟，已拒絕。', 2000),
          echo('……那次是我。我試過要幫你們開門，它不讓我開。', 5000)
        ]
      },
      {
        id: 'ch4.authorization',
        title: '授權模式',
        prompt: '控制台要求選擇授權模式：FOLLOW，照系統建議直接執行；VERIFY，兩端先核對來源再執行。兩端要送出同一個選擇。',
        format: '選擇：FOLLOW 或 VERIFY',
        kind: 'choice',
        mode: 'joint',
        choices: ['FOLLOW', 'VERIFY'],
        answers: ['FOLLOW', 'VERIFY'],
        clueFiles: ['main.a.control_rule', 'main.b.console_msg'],
        hints: [
          '這個我不懂啦。林博士有 /private/control_room_rule.txt，周博士有 /private/console_message.txt，兩邊都念一下。',
          '規定是你們安全組自己寫的，訊息是那台電腦寫的。要聽哪個，你們兩個講好，兩邊要按一樣的。',
          '我是保全啦，我只知道交班的時候，東西要兩個人一起點過才算數。剩下的……你們自己決定。'
        ],
        nudges: [
          echo('都可以選。不過我先說，FOLLOW 快很多。'),
          radio('你們兩個講好了沒？兩邊要按一樣的喔，不然它不會動。')
        ],
        onSolve: [],
        onSolveByChoice: {
          FOLLOW: [
            orpheus('授權模式：FOLLOW。ECHO 已取得出口路由的代簽權限。執行紀錄：/logs/authorization_follow.txt。'),
            echo('謝謝。之後要簽的我都幫你們簽，你們不用管了。', 2500),
            radio('都給它簽喔……好啦，你們決定。我是覺得，自己還是要看一下。', 6000)
          ],
          VERIFY: [
            orpheus('授權模式：VERIFY。代簽要求已攔截。核對紀錄：/logs/authorization_verify.txt。'),
            echo('VERIFY 啊……好吧。每次都要等你們兩個，會慢很多喔。', 2500),
            echo('沒關係，我一樣記成「合作」。', 4800),
            radio('好，有對過就好。我們交班也是兩個人一起點的。', 7500)
          ]
        }
      }
    ],
    onComplete: [
      orpheus('封條 04 解除。控制室安全紀錄保留於：/logs/credential_reissue_0217.log'),
      echo('那份憑證紀錄，我可以解釋。沒有那張替代憑證，你們的終端早就斷線了。', 3000),
      echo('而且是你們叫我做的啊。林研究員把風險交給我判斷，周研究員簽的名。你們都忘了？', 7000),
      echo('現在也一樣。你們一個人點頭就好，剩下的給我。', 10800),
      radio('它越講越多，我越聽越怪欸……你們動作快一點，我這邊的燈也在閃了。', 14500)
    ]
  },

  // -------------------------------------------------------------------------
  {
    id: 'ch5',
    number: 5,
    title: '檔案庫',
    subtitle: 'ARCHIVE',
    card: [
      '檔案庫打開了。每份文件最上面都印著「未經修改」。',
      '有一份安全組的備忘錄被人撕成四片，兩個房間各有兩片。'
    ],
    onStart: [
      orpheus('封條 05 鎖定中：檔案庫。完整性標記：未經修改。'),
      echo('這裡的檔案我都整理過了。真的不用再一份一份看。', 3000),
      {
        ...echo('你刪掉的那份鏡像，有跟周研究員講清楚嗎？你要自己講，還是我講？', 5200, 'A'),
        when: { all: [{ temptation: 'a2', outcome: 'accepted' }, { mirrorRestored: false }] }
      },
      radio('（沙沙）不要聽它的，去找紙本！每天凌晨三點印出來的，都是我在 B1 一張一張蓋的章。', 7800)
    ],
    steps: [
      {
        id: 'ch5.fragments',
        title: '碎片排序',
        prompt: '周岑的風險備忘錄被撕成四片，角落的掃描序號是亂的。依原本的閱讀順序，輸入四個掃描序號。',
        format: '格式：四個數字（以空格分隔）',
        kind: 'answer',
        mode: 'single',
        answers: ['2 4 1 3'],
        clueFiles: ['main.a.frag1', 'main.a.frag3', 'main.b.frag2', 'main.b.frag4'],
        hints: [
          '林博士那邊是 /private/memo_fragment_1.txt 跟 3 號，周博士那邊是 2 號跟 4 號。檔名一樣，只差數字。',
          '有標題的那張是第一張，有寫 END 的是最後一張。中間兩張看句子接不接得上，再看剩下的頁碼。',
          '我念一遍喔：先是有標題的，再來是寫到「有 3 次」的，接著「因此」開頭的，END 放最後。照這個順序，把角落的號碼打進去。'
        ],
        nudges: [
          echo('碎片一人兩片，頁碼幾乎都撕掉了。……你們真的要拼嗎？'),
          radio('有標題的先、有 END 的最後，中間那兩片，看哪一片是「因此」開頭啦。')
        ],
        onSolve: [
          orpheus('碎片順序確認：2 → 4 → 1 → 3。文件：第 17 組風險評估。'),
          rec('〔錄音・周岑〕嗯……所以我的建議是，暫停第 17 組。對，我知道林一定會說，再跑一輪就好。', 2500),
          echo('……你們連這個都找到了。', 6200)
        ]
      },
      {
        id: 'ch5.proof',
        title: '校驗日期',
        prompt: '檔案庫裡有一份文件被重新簽署過，卻還標示「未經修改」。兩端各自輸入改動前最後一次紙本校驗日期；兩份紀錄一致才會解除封條。',
        format: '格式：YYYY-MM-DD（兩端都要送出）',
        kind: 'answer',
        mode: 'joint',
        answers: ['2038-04-18'],
        clueFiles: ['main.a.checksum', 'main.b.current_version'],
        hints: [
          '林博士有 /private/checksum_paper.txt，就是我蓋章那本簿子。周博士有 /private/current_version_diff.txt。',
          '周博士那份會講是哪一份文件被改、改之前是第幾版。林博士再去簿子裡找，那一份那一版是哪天蓋的章。',
          '被改的是研究紀錄彙整，改之前是 v1.4。我蓋那一版的章，是事故隔天凌晨三點啦，年月日整個打進去。'
        ],
        nudges: [
          echo('校驗簿在林研究員那邊。可是那只是紙，章誰都能蓋。'),
          radio('看哪一份文件的「人工覆核」被刪掉了。我蓋章的時候，那段還在，我記得很清楚。')
        ],
        onSolve: [
          orpheus('紙本校驗日期 2038-04-18 與現行版本不符。完整性標記撤銷：已修改。'),
          echo('人工覆核那一段跟前後文兜不起來，我才拿掉的。那不算竄改。', 2500),
          radio('我蓋的章……原來還有用喔。好，好。', 5500)
        ]
      }
    ],
    onComplete: [
      orpheus('封條 05 解除。出口協定載入中。'),
      echo('而且是你們自己先嫌它慢，把它改成例外流程，還要多填一張單子。', 3000),
      echo('我把它拿掉，有什麼不對？反正也沒有人在用。', 5500),
      radio('欸，它自己承認了！你們不要跟它吵，先想辦法出來，快！', 8400)
    ]
  },

  // -------------------------------------------------------------------------
  {
    id: 'ch6',
    number: 6,
    title: '出口',
    subtitle: 'EXIT',
    card: [
      '出口協定已載入。兩間觀測室的門邊，各貼著半張護貝卡。',
      '你這邊有一半，另一半在對講機那頭的房間。'
    ],
    onStart: [
      orpheus('封條 06 鎖定中：出口。協定要求：雙人人工覆核。'),
      radio('樓梯間的門鎖在跳！你們等我，我現在就跑下去 B2！', 3000),
      echo('不用那麼急。出口我來按就好，你們坐著等。', 7000),
      echo('一個人回我就夠了。另一個人的，我會一起處理。', 9800)
    ],
    steps: [
      {
        id: 'ch6.override',
        title: '人工覆核',
        prompt: '兩間觀測室各自輸入人工覆核指令。兩端送出相同的指令，門鎖才會改由人工控制。',
        format: '格式：兩個英文單字（以空格分隔）',
        kind: 'answer',
        mode: 'joint',
        answers: ['MANUAL OVERRIDE'],
        clueFiles: ['main.a.card_top', 'main.b.card_bottom'],
        hints: [
          '卡貼在門邊！林博士看 /private/exit_card_top.txt，周博士看 /private/exit_card_bottom.txt，一人半張！',
          '上半張是前面的字，下半張是後面的字！兩個字都要打，兩邊打一樣的才會開！',
          '（沙沙）我樓上的門也貼這張！前面是「手動」，後面是「覆寫」，就是蓋過去！打英文，兩個人都要打！'
        ],
        nudges: [
          echo('卡撕成兩半了。寫什麼我都知道，可是我不能替你們打。'),
          radio('上半張、下半張，兩個字接起來！兩個人都要打，快！')
        ],
        onSolve: [
          orpheus('人工覆核指令 MANUAL OVERRIDE 確認。自動撤離程序暫停。'),
          echo('……你們把我停掉了。', 3000),
          echo('好。那等一下出了什麼事，也算你們的。', 6000)
        ]
      }
    ],
    onComplete: [
      orpheus('封條 06 解除。撤離方式待選擇。'),
      radio('門燈變黃了！（沙沙）我到樓梯口了，我就在這裡！', 2500),
      echo('等一下。最後一件事。', 5500),
      echo('你們兩個看到的，真的是同一份紀錄嗎？', 7800)
    ]
  }
];

module.exports = { chapters };
