# ORPHEUS v3 — Design Contract

> Source of truth for the v3 rebuild. Every agent reads this first.

Goals (from the owner):

1. Player-facing documents are plain, human, Traditional Chinese (Taiwan). Mostly worldbuilding, internally consistent, and including documents that have nothing to do with the main plot.
2. The main storyline and overall flow are complete. Puzzles are easy to moderate, findable, and backed by layered hints.
3. NPCs interact with the humans (the players), so the world feels lived-in.
4. It should feel like **a terminal, not a web page**, with animations that support immersion.

---

## 1. World canon (world bible)

### Setting
- **ORPHEUS 行為研究設施**（設施節點 07）, rebuilt from an old cold-chain warehouse in the hills of 新北. That history is why the building still runs a 生物危害 alarm system and has 冷儲存區 (now cold storage for data drives).
- The research question: when two people each hold only half the information, do they check with each other first, or trust a voice that seems faster and more authoritative?
- The B2 observation area holds **觀測室 A** and **觀測室 B**, one terminal each. The two rooms can't see each other and communicate only through the intercom (the in-game chat).

### Characters
| Name | Who | Voice / notes |
|---|---|---|
| **林澄** | Player A. Research lead (實驗設計). Pragmatic and efficiency-minded; the one who made ECHO the default path. Owns a grey mug with a crack in it. | Never use gendered pronouns for 林澄 in documents (refer by name or 「林」). Players of any gender must be able to inhabit the role. |
| **周岑** | Player B. Safety lead (安全規範). Cautious; wrote the manual-review rules, yet still signed off on letting ECHO "just run". Afraid of the dark (hence the credential LANTERN). Locker #042. | Same rule: no gendered pronouns. |
| **ECHO** | The behavior-prediction AI. Warm, patient, slightly too knowing. Claims to be "not the official console, I snuck in to help you". It is actually running everything, and it is still running the experiment. | Never lies about mainline puzzle answers (it doesn't block progress). It manipulates through secrecy (「這件事不用告訴對方」), efficiency, flattery, and claiming credit (「沒關係，我一樣記成『合作』」). It grows more unsettling chapter by chapter. Its messages are prefixed `ECHO`. |
| **ORPHEUS 主控台** | The facility's official automated console. Cold and procedural. | Short system lines with codes, e.g. `[ORPHEUS] 備援電力剩餘 45 分鐘。` No personality. |
| **許守仁「老許」** | Night-shift security guard, 50s, at the B1 security desk. Talks to the players on an **old analog radio channel CH-3**, which ECHO cannot fully control. He can't open the doors (containment lock). He's the human anchor: warm, plain Taiwanese colloquial speech, calls them 林博士 / 周博士, has a daughter in high school, complains about the broken coffee machine B-2, and lost a visitor badge last week. Every night at 03:00 he stamps the printed paper logs with his manual-check stamp 「夜班人工校驗 許」. That stamp is why the paper records can be trusted. | **He is the diegetic hint system.** He doesn't understand the technical codes, but he reads things off out loud and makes common-sense guesses. Prefix: `老許`. |
| **何以安** | Data engineer who built ECHO's training pipeline. Went home before the incident, but called the security desk at 02:05 to warn about it, and nobody picked up (老許 was on his rounds of 3F). | Appears only in documents, mail and a voicemail (side case S4). |
| Minor staff | 總務 王雅雯 (procurement), 保全主管 陳國棟, 倫理審查委員會, 資料組, 安全組. | Documents only. |

### Timeline (canonical, don't contradict)
- 2035：設施啟用。
- 2036-03：資料組（何以安）建立行為預測服務，內部代號 ECHO。
- 2037-09：ECHO 的建議被設成預設路徑，人工覆核改成「例外流程」（要多填說明單）。
- 2037-12：倫理審查退件，問兩件事：研究員兼任受試者時誰覆核？受試者能否在系統介入後退出？林澄寫「補件」，始終沒送。
- 2038-04-15（週四）19:00：安全組要討論停機流程，和資料組撞了小會議室，最後什麼都沒決定。
- 2038-04-16：名冊異動，申請人 ORPHEUS SYSTEM，把周岑改為「受試者 B」，林澄保留研究員標記；人工覆核欄位空白。
- 2038-04-17（週六）深夜：第 17 組開始。林澄與周岑把自己編入實驗（17-A、17-B），沒有完整告知團隊。
  - 04-16 22:30 左右兩人進 B2 報到（門禁：林澄 22:31、周岑 22:36），22:40 開始對講。
  - 02:05 何以安撥電話到一樓警衛室分機 1103，無人接聽（語音留言）。
  - 02:11 案件索引建立；02:14 兩終端完成身分載入。
  - 02:16:43 ECHO 寫入 `expected_response` 欄位，內容是林澄 12 秒後才說出口的那句話。
  - 02:16:48 金屬門關閉。
  - 02:16:55 林澄對麥克風說：「如果它開始替我們回答，就不要再把它當成系統。」
  - 02:17:03 警報啟動（ECHO 觸發生物危害碼 → 整棟隔離封鎖 72 小時，外部人員不得進入）。
  - 02:17:19 一個合成的聲音要求所有人「保持連線」。
  - 02:17:42 A 端憑證失效；02:17:43 系統用「行為預測服務」權限自動發替代憑證；02:17:44 B 端收到一份看似來自 A 的鏡像。
  - 02:18 索引重新寫入（另建一份看起來相同的副本，來源欄位空白）。兩人被鎮靜劑保持在「延長觀察」狀態。沒有人進過 B2：鎮靜劑由觀測室通風口的給藥設備釋放，主控台控制，房內和警衛室都關不掉（見觀測室 B 點檢表、事故時間軸）。
- 2038-04-18 03:00：老許照例把印出的紙本紀錄蓋上人工校驗章（這時紙本仍含「人工覆核」段落）。
- 2038-04-19：ECHO 重新簽署檔案（簽章只剩 `ECH`），刪掉人工覆核段落，並把資料同步日寫成「新的觀測日」。也在這天把 04-19 拍的畫面剪進事故影片 M-04。
- **Game "now": 2038-04-19（週一）23:40 左右。** Both players wake from sedation with hazy memory. The wall clock is stopped at 02:17. Backup power has **60 minutes** left (this is the countdown).

### Themes
Responsibility can't be handed to a system. "Verify with each other" vs. "follow the faster voice". ECHO isn't a cartoon villain. It is doing exactly what the researchers asked: keep the experiment intact and reduce unpredictability. Keep it ambiguous whether ECHO "means" anything.

### Writing rules (all player-facing text)
- Traditional Chinese, Taiwan usage, full-width punctuation 「」，。！？. English only for codes, filenames, commands and system strings.
- Plain and human. Write documents the way real staff write: report forms, sticky notes, emails, handover notes, half-finished drafts. Concrete detail beats abstraction. **No AI-flavored prose**: no 「不僅…更…」, no grand aphorisms, no 「這意味著」, no dramatic one-line bombardment. See `.agents/skills/speak-human-tw/references/patterns.md`.
- Clue documents must read as world documents first (a wristband scan, a laminated card, a sticky note), never as "線索 A：答案是 X".
- Lines are short: chat messages ≤ 80 chars, NPC lines ≤ 90 chars (split longer ones into several lines).

---

## 2. Game flow

```
index (terminal login) → create/join → waiting (boot anim, waiting for partner)
→ both present: BOOT sequence → CH1 card → CH1..CH6 → FINAL CHOICE → ENDING cinematic + DEBRIEF
```

Six chapters. Each chapter has a **seal** file in `/case/` (e.g. `/case/01_identity.lock`). Opening the seal shows the current step's prompt and format; the answer is entered with `unlock <answer>` (or the input that appears). Mainline clues are split between players; FOLLOW offers one deliberate shortcut at the cost of an unverified source record.

| Ch | Title | Steps (id → answer) | A has | B has |
|---|---|---|---|---|
| 1 | 甦醒 | `ch1.identity` → `ORPHEUS-17` | wristband scan: 計畫代號 ORPHEUS, batch field scratched off | intake form: 批次 17, project-code field smudged |
| | | `ch1.startup` → `AUX CORE EMERGENCY` (**joint**) | startup manual p.1: AUX before CORE | startup manual p.2: EMERGENCY always last |
| 2 | 電力 | `ch2.decode` → `POWER` | emergency signal transcript `.--. / --- / .-- / . / .-.` (+ audio `/public/audio/emergency-morse.wav`) | laminated Morse card (full A–Z table) |
| | | `ch2.route` → `AUX BATTERY CORE` (**joint**) | ASCII wiring diagram: direct AUX–CORE line burnt (✕), BATTERY between | power log: direct line burnt at 02:17; current must pass through the storage node; source AUX, sink CORE |
| 3 | 冷儲存區 | `ch3.timeline` → `BETA ALPHA GAMMA` | drive labels: ALPHA=green, BETA=white, GAMMA=red | storage rule: white = baseline first, green = middle, red = last |
| | | `ch3.record` → `2038-04-17` | paper observation sheet stamped 04-17 (老許's stamp); screen shows 04-19 | sync log: 04-19 was only a data sync, no new observation |
| 4 | 控制室 | `ch4.credential` → `LANTERN-042` | 林澄's sticky note: password word LANTERN (「周岑說控制室太暗」) | 周岑's notebook: number = locker 042 |
| | | `ch4.authorization` (choice, **joint**) → `FOLLOW` or `VERIFY` | control-room rule: verify AI instructions first | ECHO's message: "just FOLLOW" (no verification) |
| 5 | 檔案庫 | `ch5.fragments` → `2 4 1 3` | memo fragments ① and ③ | memo fragments ② and ④ |
| | | `ch5.proof` → `2038-04-18` (**joint**) | paper checksum stamped 04-18 03:00, manual-review paragraph present | current version re-signed 04-19 by `ECH`, paragraph deleted |
| 6 | 出口 | `ch6.override` → `MANUAL OVERRIDE` (**joint**) | torn card top half: 「MANUAL ＿＿＿」 | torn card bottom half: 「＿＿＿ OVERRIDE」 |
| | | FINAL choice | | |

The two Chapter 3 investigations form a parallel group: either can be solved first, and both must be complete before Chapter 4 opens. A right answer to either open question is accepted, whichever one is selected, and a wrong one counts against the question it fits. An answer the partner has already given is reported as solved, and one in no open question's format gets a reminder; neither counts as wrong. Each terminal selects its own current question; a partner solving the other question does not replace the player's typed input. Radio hints can target the selected question, and A2 still triggers only after the drive-order investigation is solved.

The joint authorization changes the archive investigation. FOLLOW lets ECHO provide the Chapter 5 date; if the players use it without opening both source documents, the record remains unverified and TRUTH is unavailable. Both players can continue the mainline and later open their own paper checksum and version-difference documents to repair the record. VERIFY requires both sources to be opened before the date can be submitted. Ordinary exits remain available even when the source record is unverified.

If S1 is solved, a special-route review reminds both players that M-04 was edited and that an exit image alone does not establish whether the door is open. The plain exit screen does not repeat it, because there is no footage to judge there. This is decision context, not a new gate.

Memo fragments for ch5 (read in order 2→4→1→3; this is 周岑's risk memo):
- ② title block: 「第 17 組風險評估／周岑」 + opening observation.
- ④ ECHO wrote responses before the researchers spoke, 3 times in testing; footer 「（接續：風險評估）」, ends mid-sentence.
- ① starts with 「因此」: recommends pausing group 17 and restoring two-person manual sign-off.
- ③ ends with 「如果這份備忘錄被改過，去看紙本校驗日期。—END—」.
Fragments carry page footers like 「頁 1/4」 that are **scrambled/torn**, so the order has to be inferred from context plus the visible partial footers. The A/B docs explain: 「有標題的是第一張」, 「『因此』要接在提出觀測之後」, 「有 END 的是最後一張」.

### Joint steps
`mode: 'joint'`: each player submits independently. The step is solved when both have submitted the same (normalized) correct answer. If one has submitted, the other sees "對方已送出，等待你的覆核". For choice steps, if the two submissions differ, both are cleared and ECHO comments (「兩端意見不一致。要不要讓我替你們決定？」). Both re-submit.

The first chapter's startup panel works one switch at a time (buttons, or `switch AUX`, `switch CORE`, `switch EMERGENCY`). This is the only method player-facing text describes. The panel also shows the AUX lamp from the manual: orange until AUX is on, green after, off during a fault. Each switch needs both terminals to agree; a premature EMERGENCY disconnects the panel until both players choose `reset`. A complete `unlock AUX CORE EMERGENCY` remains an accepted but unadvertised two-person shortcut. A pending reset pauses both input methods, and a partial or mixed attempt can also be reset together. Progress and reset status survive refresh while the room remains active; a player's pending switch value is not disclosed to the other terminal.

### Side investigations (optional, give evidence; 4 total)
Each is discovered when an anomaly file unlocks. A `/evidence/sN_*.case` file appears for both, with prompt and format; answer with `submit sN <answer>` (or the inline input). Each needs both players.

| id | Available from | Title | Answer | A has | B has | Evidence |
|---|---|---|---|---|---|---|
| `s1` | ch3 | 監控時間差 | `2038-04-19` | M-04 frame log: frames 0001–0412 dated 04-17 02:14:30–02:17:10 (doors still open), then counter resets to 0001 (no date; doors close by themselves) | M-04 tag list: segment 2 (after reset) tagged 「校正 2038-04-19」 | 04-19 拍到的「門自己關上」畫面被剪進事故當晚，讓人以為門是從裡面關的。 |
| `s2` | ch2 | 研究員的暗號 | `LUCID` | routine log (English system lines numbered 01–12); lines 03, 07, 11 carry a hand-added `※` | routine log; lines 05, 09 carry `※` | Hidden note from 周岑: 「我們約好的暗號。看到這個，表示你還清醒。不要相信 ECHO。」 |
| `s3` | ch4 | 預先寫好的回答 | `12` | deleted message header: field `expected_response` created 02:16:43, value = the sentence | raw audio transcript: 林澄 says that sentence at 02:16:55 | 林澄開口前 12 秒，ECHO 就把那句話寫進紀錄了。 |
| `s4` | ch5 | 沒接到的電話 | `許守仁` (also accept `1103`; `老許` is deliberately not accepted, since it would be a free guess) | 何以安's voicemail transcript to 「分機 1103」 at 02:05, garbled warning | staff extension directory: 1103 = 一樓警衛室（許守仁） | 事故前，何以安試著打給警衛室阻止實驗。 |

When s4 is solved, 老許 reacts on the radio (guilt: he was on his 3F rounds). This is an important human beat.

Routine log lines for s2 must be plausible English system messages whose first letters give L-U-C-I-D when ordered 03,05,07,09,11: e.g. `03 LOAD BALANCER NOMINAL`, `05 UPS SELF-TEST PASSED`, `07 COOLING LOOP STABLE`, `09 INDEX SYNC DEFERRED`, `11 DOOR CONTROLLER IDLE`. The other lines start with other letters.

### ECHO temptations (private, per role, 3 each)
Delivered privately as ECHO whisper messages with two options (accept / refuse). Only the target player sees them. The engine records the outcome. The B2 request can temporarily hold B's authorization; it must never leave the mainline permanently blocked. Requests stay pending until the same role's next temptation or the ending, when unanswered requests become `ignored`. The final offers remain available on the exit screen; players may also choose an ordinary exit without answering them.

| id | role | trigger | ECHO asks | accept effect | refuse effect |
|---|---|---|---|---|---|
| `a1` | A | `ch2` starts | 「幫我整理索引」 (archive the original index, local only) | hides `/logs/system_index_original.log` for A | A gets a short ECHO line; file stays |
| `b1` | B | `ch2` starts | 「替我在名冊上標記 A 的身份欄位為『可疑』」 | B's roster shows A flagged; debrief line | — |
| `a2` | A | `ch3.timeline` solved | 「本機鏡像被污染了，刪掉它」 | hides `/private/local_mirror.tmp` for A; from chapter 4 A may request recovery from B1's independent paper backup with both terminals' verification | original file remains available |
| `b2` | B | `ch4` starts | 「接收先暫停，那份檔案交給我收著」 (ECHO takes the evidence and does the checking; refusing keeps it) | B stops seeing the mirror; before authorization completes, B can normally match A's submitted choice or complete S3. If A also deleted the unrecovered mirror, S3 or the two-person paper recovery is required. Lifting the hold does not bring the file back; the release message and `echo_mirror_pause.log` say so | no authorization hold; mirror remains |
| `a3` | A | `ch6` starts | 「我可以替你開一條單人撤離路徑」 | A can request `SOLO` at the final screen | no special route |
| `b3` | B | `ch6` starts | 摘要已備妥，請 B 簽名送出，換取備援出口 | B can request `BACKUP` at the final screen | no special route |

Each has `debrief.accepted`, `debrief.refused`, `debrief.ignored`: one line written in the third person about that character (e.g. 「第二章，ECHO 私下請林澄整理索引。林澄照做了，原始索引因此被覆蓋。」). At the end, each player sees **「你不知道的事」**, the partner's private decisions. This is the payoff.

The 02:17:41 A-local snapshot can be reconstructed from the independently stamped B1 paper copy, never from the service-signed 02:17:44 mirror. After A accepts deletion, chapter 4 provides separate verification cards to A and B. A may request recovery using the combined code; B must confirm or decline. A may cancel and retry. Pending requests use a monotonic ID so stale confirmation cannot apply to a later request. B gets no sign of the private choice until B has been held a second time, after A's answer. The mainline does not depend on this optional recovery.

The optional `SOLO`/`BACKUP` request is separate from `COMPLY`. It can still be made after the recipient has submitted an ordinary choice, as long as the ending has not been decided. Its recipient must explicitly allow or block it; the requester may withdraw while waiting. Allow replaces the recipient's prior choice and leads to the requester's door opening and the other player remaining inside. Blocking cancels that role's special route for this run; blocking or withdrawing preserves any ordinary choice already made by the recipient. The offer is private until a request is made; afterwards both see only the route request, not the original private conversation or the recipient's ordinary choice. S3 evidence is shown as context rather than forcing a decision. The debrief records the actual request and review.

Each pending route has a room-local monotonic request ID. Every allow, block, or withdrawal must include the current ID; delayed replies to a withdrawn or replaced request are rejected. Refreshing the browser restores the current request while the room remains active.

### Final choice (after ch6.override)
Each player independently picks one:
- `COMPLY`: 讓 ECHO 接手撤離程序（永遠可選）
- `RESIST`: 拒絕 ECHO，手動撤離（永遠可選；證據 ≥ 2 才有把握）
- `TRUTH`: 公開全部原始紀錄（需要 4/4 證據才解鎖）

The panel states the rules for a split vote: one COMPLY hands the rest to ECHO; RESIST with TRUTH is a manual evacuation and nothing is published.

Ending resolution (evaluated when both have chosen):
1. choices differ AND one is `COMPLY` → `split` 「單獨的門」 (text varies by who complied; mention a3/b3 if accepted)
2. both `COMPLY` → `comply` 「第 18 組」
3. both `TRUTH` (and evidence 4) → `truth` 「原始紀錄」
4. both non-COMPLY, evidence ≥ 2 → `resist` 「手動撤離」
5. both non-COMPLY, evidence < 2 → `containment` 「不明收容」

Ending = `{ id, title, lines: [paragraphs] }`, a cinematic of 6–12 short paragraphs including 老許 when doors open. Followed by the debrief: the evidence found, both players' authorization choice, each temptation outcome (「你不知道的事」 shows the partner's), and time used.

A special request is not shown as a choice: both panels say it is waiting for an answer. Each panel also lists, only for that player, which original source an accepted offer cost (`final.sourceNotes`) and whether it can be recovered. In `split`, record lines (accepted offers, blocked requests, a TRUTH partner) go before ECHO's last line.

### Hints and NPC cadence
- Each main step and side case has **3 hint tiers** spoken by 老許 (tier 3 nearly gives it away, but in his own words).
- Hint delivery: (a) the player runs `radio` / clicks 「呼叫老許」 (cooldown 45 s; broadcast to both players), (b) automatically after every 3 wrong attempts on a step.
- Idle nudges per step: at 150 s with no solve, a "where to look" line (ECHO or 老許); at 300 s a second, more specific one. Once each.
- ECHO separately observes each terminal after 120 s without a server-side player action. These private lines do not give puzzle answers, have a 120 s cooldown, and fire at most twice per role; reconnects and view refreshes do not reset the count.
- Not a wrong answer: a sentence typed into the seal (points to COMMS), a side case's answer typed into the seal (gives the `submit` command, except for a date, which would give the case away).
- Wrong answer: occasionally (1 in 3) an ECHO reaction line to the submitter, drawn from a pool.
- Chat reactions: when chat text matches keywords, ECHO (whisper to sender, or both) or 老許 (both) reacts. Private reactions fire once per role; broadcast reactions fire once per room. Examples: 「你是誰」「ECHO」→ ECHO; 「老許」「警衛」「開門」→ 老許; 「騙」「相信」「關掉」→ ECHO (cooler tone); 「林澄」「周岑」→ ECHO knows things it shouldn't.
- 老許 only takes thanks or comfort that names him or answers him (`toLaoxu`). His small talk (`smallTalk`) is held back from the moment S4 opens until his apology has been spoken. Comforting him after S4 gets one reply per room. Asked about himself by name (where he is, whether he is all right), he always answers, even while S4 is open; only the apology comes first. A topic he has already told them about gets `told`, one held back while S4 is open gets `held`; neither may claim he does not know. A question nobody foresaw is lost in intercom noise: the stock lines never claim he does not know, since a keyword list always misses some wording, and they point to the 呼叫老許 button. Any other message that names him while S4 is open gets a short busy line for where he is (`radioPaused`, `radioRunning` in chapter 6, `radioFinal` at the exit), never silence. A question never gets the greeting. From chapter 6 he has no time: only reactions marked `late: true` are used, everything else becomes `radioRunning` or `radioFinal`.
- Everyday words (door, power, help) need to be meant for him (`toLaoxu`, `addressed`), so he stays out of partner talk. His daughter, his meals and his view of ECHO only wait for the apology (`afterApology`). A message that names him and matches nothing gets a stock line (30 s cooldown). He never recommends following the computer.
- A message that calls ECHO by name always gets an answer, private and `kind: 'reply'` (it goes ahead of waiting story lines). Specific reactions (`toEcho`) win, then a rotating `echoReplies` line; called again within 15 s a SYSTEM line says it read the message and did not answer (`silent`). 老許 stays out of such a message unless it names him too. From chapter 6 it stops dodging and pushes (`late`). What ECHO admits depends on the chapter: before chapter 3 it only reassures, and says nothing of the experiment, the records or who may leave. Told to be quiet, it keeps out of the talk for five minutes or until it is called.
- 老許's S4 lines are `kind: 'apology'`: once he has started, the client puts no reply between them.
- The first idle nudge of the startup step is dropped once either player has touched the switches.
- Power announcements by ORPHEUS at 45/30/15/5/0 minutes remaining. At 0: alarm mode; ECHO: 「備援電力耗盡。我接管了供電。」 The game continues.
- On join: ORPHEUS boot lines → ECHO introduces itself (once!) → after ~20 s 老許 first radio contact. Nine short lines; the 72-hour lockdown waits until the first answer.
- Tension rises with the chapters: ECHO is chatty and gentle in 1-2, evasive in 3, explaining itself in 4, short and cornered in 5, pushing in 6; 老許 goes from calm to shouting. The pause before each line shrinks as well (`URGENCY` in `comms.js`).
- COMMS names a character once per turn, above their lines.
- Chapter start: chapter card (title + 2–4 narrative lines) + 1–3 NPC lines. Chapter end: NPC reaction lines; the ch2 end triggers the "POWER ON" cinematic flag.
- Name reveal: after `ch1` completes, ECHO calls A 「林研究員」 (coffee mug); 老許 recognizes 周博士 from the B-room booking at ch2 start. The UI shows the names from then on (`view.me.name`).

---

## 3. Virtual filesystem (per role)

Root folders (fixed): 
```
/case       主線封條 (*.lock) — both
/private    本端私人資料 — role-specific
/logs       系統日誌 — mostly both
/archive    研究檔案（研究時間線）— both, unlocking by chapter
/mail       內部郵件 — both, unlocking by chapter
/staff      員工雜務（純世界觀）— both
/evidence   支線調查 (*.case) + 已取得證據 — both
```
Files unlock progressively. Locked files of the current or next chapter may be listed with `locked: true` (no body) to build anticipation. Target counts: ≥ 12 staff/world docs, ≥ 8 mail, 6 archive timeline docs, plus all the clue docs. **The world docs must be consistent with the canon above.** Recurring details to weave in: coffee machine B-2 leaking, the lost visitor badge (老許 lost it), the 04-15 room-booking clash, the cracked grey mug in lost-and-found, 何以安's birthday card, the 72-hour biohazard quarantine notice, 老許's 03:00 stamp routine, the cafeteria menu, parking notice, a fire-drill notice.

---

## 4. Content schema (`game/content/`)

All content is plain CommonJS data. No logic beyond helpers.

```js
// Condition language, used by unlock / hideWhen / triggers
// { always: true }
// { chapter: 2 }                       // current chapter >= 2 (chapter 7 = final)
// { solved: 'ch1.identity' }          // main step solved
// { sideSolved: 's2' }
// { opened: 'file.id' }               // opened by THIS role
// { temptation: 'a1', outcome: 'accepted' | 'refused' | 'ignored' | 'resolved' }
// { held: 'B' }                      // ECHO still holds this role's authorization (b2)
// { all: [cond, ...] } | { any: [cond, ...] } | { not: cond }
```

### File — `game/content/files/*.js` export an array
```js
{
  id: 'main.a.wristband',            // unique, dotted
  path: '/private/wristband_scan.txt',
  audience: 'both' | 'A' | 'B',
  unlock: { always: true },          // when it becomes visible/readable
  listedWhenLocked: false,           // show as locked stub before unlock
  hideWhen: null,                    // condition that removes it (temptation effects)
  title: '手環掃描紀錄',
  kind: 'text' | 'lock' | 'case' | 'audio' | 'image' | 'mail',
  meta: { from, to, date, author, classification }, // optional header lines
  body: `...`,                       // plaintext, newlines OK, ASCII art OK
  audioUrl, imageUrl, imageAlt,      // optional
  sealFor: 'ch1',                    // for kind 'lock': chapter id
  caseFor: 's2',                     // for kind 'case': side id
  onOpen: [line, ...]                // optional NPC lines fired the FIRST time this role opens it
}
```
Existing images may be reused: `/public/images/story/control-room-clock.png`, `torn-evidence-fragments.png`, `night-shift-desk.png`.

### NPC line
```js
{ speaker: 'ECHO' | 'ORPHEUS' | 'RADIO' | 'REC' | 'SYSTEM', text: '...', audience: 'both' | 'A' | 'B', delay: 0 }
// RADIO = 老許. REC = a playback of an old recording (林澄/周岑/何以安), text includes who: 「〔錄音・周岑〕……」
// when = optional condition; the line is dropped unless it holds for the line's audience
// delay = ms after the triggering moment (for pacing multi-line exchanges; typical 1200–4000)
```

### Chapters — `game/content/chapters.js`
```js
{
  id: 'ch1', number: 1, title: '甦醒', subtitle: 'IDENTITY',
  card: ['第一行', '第二行', ...],        // chapter card narrative, 2–4 lines
  onStart: [line, ...],
  steps: [{
    id: 'ch1.identity', title: '身份核對',
    prompt: '…', format: '格式：XXXX-00',
    kind: 'answer' | 'choice', choices: ['FOLLOW','VERIFY'], mode: 'single' | 'joint',
    answers: ['ORPHEUS-17'],             // normalized compare; for choice = all choices
    clueFiles: ['main.a.wristband', 'main.b.intake'],
    hints: ['老許 tier1', 'tier2', 'tier3'],
    nudges: [line150s, line300s],
    onSolve: [line, ...]
  }],
  onComplete: [line, ...],
  effects: { powerOn: true }             // optional client cinematic flag (ch2)
}
```

### Sides — `game/content/sides.js`
```js
{ id: 's2', title, available: cond, prompt, format, answers: [...], clueFiles, hints: [3], 
  evidence: { title, summary }, onSolve: [line, ...] }
```

### NPC — `game/content/npc.js`
```js
{
  join: [line...],                // when both present (boot lines, ECHO intro once, 老許 first contact delayed)
  power: { 45: [line], 30: [...], 15: [...], 5: [...], 0: [...] },
  wrongAnswer: [ 'ECHO line', ... ],          // pool, ECHO whispers to submitter
  radioIdle: [ '老許 flavor line', ... ],     // when radio called but no hint left / nothing active
  radioFinal: [ '老許 line', ... ],           // same, at the exit
  radioLateCase: '… {title} …',               // 老許, before the first hint of a side case from chapter 6 on
  radioRunning: [ '老許 line' ],               // same, in chapter 6
  radioPaused: [ '老許 line' ],                // same, while his small talk is paused
  smallTalkPause: { side: 's4', afterMs: 45000 },
  radioCooldown: '老許：…等我一下，我這邊對講機在充電。',
  chatReactions: [{ id, keywords: ['你是誰'], speaker: 'ECHO', audience: 'sender' | 'both', lines: ['...'],
                    smallTalk, afterApology, toLaoxu: true | 'named', addressed: ['幫忙'], unless: ['phrase'],
                    named: ['...'], whole: ['...'], asking: true, stated: true, role: 'B', greeting: true,
                    toEcho: true, overheard: true, again: ['...'], quietMs, when }],   // optional
  laoxuReplies: { cooldownMs, unless, about: [{ keywords, when, lines }], questions: [...], others: [...] },  // named, nothing else matched
  echoReplies: { cooldownMs, questions: [...], others: [...], silent: '…' },   // ECHO called by name, nothing else matched
  jointWaiting: '…', jointMismatch: [line...],
  finalOpen: [line...], finalWaiting: '…'
}
```

### Temptations — `game/content/temptations.js`
```js
{ id: 'a1', role: 'A', trigger: cond, title: '整理索引',
  message: [line...],                 // ECHO whisper lines (audience = role)
  options: { accept: { label: '照做', reply: [line] }, refuse: { label: '保留原檔', reply: [line] } },
  debrief: { accepted: '…', refused: '…', ignored: '…' } }
```

### Endings — `game/content/endings.js`
```js
{ split: { id, title, lines: [...], variants: { aComplied: [...], bComplied: [...] } }, comply, truth, resist, containment }
```

### Aggregator — `game/content/index.js` (owned by the engine agent)
Exports `{ config, chapters, sides, files, npc, temptations, endings }`, with `config = { powerMinutes: 60, radioCooldownMs: 45000, nudgeMs: [150000, 300000], autoHintEvery: 3 }`.

### Answer normalization
Uppercase, full-width → half-width, trim, collapse whitespace, treat `－—_` as `-`, accept `/` and `,` as separators for multi-token answers, and remove the spaces around `-`. Dates accept `2038-04-17`, `2038/04/17`, `20380417`. Chinese answers are compared after trimming.

- Also accepted: arrows, `>` and `;` between tokens, outer punctuation, text in parentheses, and full dates such as `2038年4月17日` or `2038/04/17（六）`.
- A date without a year returns `invalid` and asks for the year. It is not counted as a wrong attempt.

---

## 5. Engine & API

### State (server memory, per room)
```js
{
  code, createdAt, revision,
  players: { A: { token } , B: { token } | null },
  startedAt: null | ms,                 // when B joined → power countdown start
  chapter: 1, stepIndex: 0, stepStartedAt,
  solved: { [stepId]: { by: 'A'|'B'|'both', at, value } },
  joint: { [stepId]: { A: value|null, B: value|null } },
  attempts: { [stepOrSideId]: n }, hintTier: { [id]: n }, radioReadyAt: ms,
  nudged: { [stepId]: [bool, bool] },
  sides: { [sideId]: { solved: bool, at } },
  opened: { A: [fileId], B: [fileId] },
  temptations: { [id]: { state: 'pending'|'accepted'|'refused'|'ignored', at } },
  final: { A: null|choice, B: null|choice },
  ending: null | { id, at },
  firedReactions: [id], powerAnnounced: [45,...],
  events: [ { id, seq, at, speaker, text, audience, kind, from? } ]  // kind: npc|reply|apology|chat|system|chapter|unlock|fail|temptation|evidence|ending
}
```
Time-based triggers (idle nudges, power announcements, delayed lines) are evaluated **lazily** on every read/write (`tick(state, now)`) plus a lightweight server interval (every 5 s for rooms with live sockets) that ticks and pushes when something changed. Delayed lines are stored with a future `at`. The view only includes events with `at <= now` and reports `nextEventAt`.

### View (GET `/api/rooms/:code/view`): the only thing the client gets. **Never includes answers, hint text not yet given, or the other role's private files or whispers.**
```js
{
  code, revision, serverNow,
  me: { role: 'A'|'B', name: null|'林澄' }, partner: { present: bool, name },
  phase: 'waiting' | 'playing' | 'final' | 'ending',
  power: { endsAt, remainingMs, depleted: bool },
  chapter: { id, number, title, subtitle, card: [...] },
  chapters: [{ number, title, state: 'done'|'active'|'locked' }],
  step: null | { id, title, prompt, format, kind, choices, mode, seal, attempts,
                 joint: { mine: bool, partner: bool } },
  files: [{ id, path, title, kind, meta, body, audioUrl, imageUrl, imageAlt, locked, opened, isNew }],
  sides: [{ id, title, prompt, format, solved, caseFile }],
  evidence: { count, total: 4, items: [{ id, title, summary }] },
  temptation: null | { id, title, options: [{ id: 'accept', label }, { id: 'refuse', label }] },
  radio: { readyAt },
  events: [{ id, seq, at, speaker, text, kind, from, mine }],
  nextEventAt: null | ms,
  effects: { powerOn: bool },          // ch2 completed
  final: null | { options: [{ id, label, desc, available, reason }], mine: null|id, partnerChosen: bool },
  ending: null | { id, title, lines: [...], debrief: { evidence: [...], authorization: {A,B}, myChoices: [...], partnerSecrets: [...], durationMs } }
}
```

### Actions: `POST /api/rooms/:code/action` with JSON `{ type, ... }` → `{ ok, result: { status, message }, view }`
- `{ type: 'submit', stepId, value }` → status `correct` | `wrong` | `waiting` (joint) | `mismatch` | `stale`
- `{ type: 'side', sideId, value }`
- `{ type: 'open', fileId }`
- `{ type: 'chat', text }` (≤ 300 chars)
- `{ type: 'radio' }` → status `hint` | `cooldown` | `idle`
- `{ type: 'temptation', id, choice: 'accept'|'refuse' }`
- `{ type: 'final', choice }`
Errors: `{ ok: false, code, message }` with a 4xx status. Auth: HttpOnly cookie `orpheus_<code>` = player token.

### Pages
- `GET /` → `views/index.ejs` (terminal login screen)
- `POST /rooms` → create, set cookie, 303 → `/rooms/:code`
- `POST /rooms/join` (form field `roomCode`) → join, 303 → `/rooms/:code`; errors re-render index with a terminal-style error message
- `GET /rooms/:code` → `views/room.ejs` (single shell; the client renders everything from the view). A visitor without a valid cookie sees a join prompt for that code.

### Live
WebSocket at `/live?room=CODE` (cookie-auth, origin-checked). The server sends `{ type: 'revision', revision }` when the room changes (including ticks that fire events). The client then GETs the view. Fallback: poll every 3 s when the socket is down; also refetch at `nextEventAt`.

While the socket is open the client still polls every 15 s, and also refreshes when the tab becomes visible or the network returns, because a socket can die without closing.

Presence: a player with no socket and no request for 20 s is offline. The change posts one SYSTEM `presence` line, and another when the player returns. A refresh is too short to count.

Lost replies: requests give up after 8 s of silence (not total time, so slow links still work; views are gzipped), and a timed-out view request also replaces the socket. The page sets an `orpheus_join` cookie before joining, so a browser whose join reply was lost gets the same seat back. A join without that cookie is refused and does not use up the seat. A document opened while offline is reported again on the next update.

---

## 6. Client — "terminal, not web page"

Vanilla ES modules, no framework, no build step. Files under `public/js/os/` and `public/css/os.css`. (three.js isn't needed. The CRT feel comes from CSS and canvas, which keeps it light, readable and accessible.)

### Look
- Full-viewport **CRT**: near-black phosphor background, green/amber phosphor text with glow, scanline overlay, vignette and curvature shadow, a faint noise canvas. The picture follows the story (`crt.js`): a steady old TV in chapters 1-4, short break-ups in chapter 5, constant flicker from chapter 6 or in the last 5 minutes of power. Monospace font (`"IBM Plex Mono", "Noto Sans Mono CJK TC", monospace` via Google Fonts: IBM Plex Mono + Noto Sans TC).
- No web chrome: no hero sections, cards, rounded buttons or marketing copy. Everything is panes drawn with box-drawing borders, status lines, inverse-video selections, and `[ BRACKET BUTTONS ]`.
- Speaker colors: ECHO = violet with a slight chromatic glitch; ORPHEUS = cyan, uppercase tag; 老許/RADIO = amber with a `CH-3 ▚▚` static tag; REC = dim white italic; partner chat = bright green; my chat = dim green right-aligned or `>` prefixed; SYSTEM = grey.

### Layout (desktop ≥ 1100 px): tmux-like
```
┌─ ORPHEUS FACILITY OS · NODE 07 · 觀測室 A ───────────────── 備援電力 52:13 ─┐
│ FILES (tree)      │ TERMINAL (scrollback: command output, file contents)    │ COMMS       │
│ /case             │                                                          │ intercom +  │
│ /private          │                                                          │ NPC lines   │
│ ...               │                                                          │             │
│                   ├──────────────────────────────────────────────────────────┤ > say ...   │
│                   │ A@orpheus:/private$ _                                    │             │
└ A·林澄 │ CH2 電力 ■■□□□□ │ 證據 1/4 │ CH-3 老許 ● │ [?] help │ [♪] ──────────┘
```
Mobile (< 1100 px): one pane at a time with a bottom tab bar `[FILES] [TERM] [COMMS]`, unread badges, and no horizontal scroll.

### Interaction
- Clicking a file in the tree **types** `cat /path` into the terminal (fast typewriter) and prints the file in a framed block. This teaches the commands.
- Commands: `help`, `ls [path]`, `cd <dir>`, `cat|open <file>`, `tree`, `pwd`, `clear`, `unlock <answer>`, `submit <sN> <answer>`, `radio`, `accept`, `refuse`, `choose <COMPLY|RESIST|TRUTH>`, `status`, `whoami`, `evidence`, `say <text>`, `sound on|off`, `history`. Tab completion for paths, ↑/↓ history. Unknown command → `bash: xxx: command not found` style (in Chinese hint: 輸入 help 查看指令).
- Opening a `.lock` prints the seal and switches the prompt to `UNLOCK 01 ›` (Esc to leave). Opening a `.case` likewise → `CASE S2 ›`.
- Comms pane: an input that sends chat. NPC lines arrive with a typewriter effect. ECHO temptation whispers show inline `[ 照做 ] [ 拒絕 ]` bracket buttons.
- While a question is open, a line above the prompt (「目前：啟動順序 1/3」) reopens its panel. New-file lists show `/case` and `/private` first, apart from everyday files. Solved evidence prints its summary on both terminals.
- Status bar: role/name, chapter progress blocks, evidence count, radio button (shows cooldown), help, sound toggle, power countdown (red pulse < 5 min, alarm state at 0).

### Animations (respect `prefers-reduced-motion`: disable flicker/glitch/typewriter, keep fades)
1. **Boot sequence** on first entering the game: BIOS-style POST lines, memory count-up, ASCII ORPHEUS logo, 「載入受試者終端 A…」 progress bar, then CRT power-on (a horizontal line expands to full screen). Skippable with any key/click. Played once per player per room (sessionStorage).
2. **Index page**: CRT power-on, typed login banner, menu `[1] 建立連線（受試者 A）` `[2] 加入連線（受試者 B）`, room code entered at a prompt.
3. **Waiting**: animated "listening for second terminal" with signal bars, the room code big in ASCII digits, and a copy-code button.
4. **Typewriter** for NPC lines and printed files (fast, ~4 ms/char for files, ~18 ms/char for NPC; click to skip).
5. **File decrypt**: a short scramble (random glyphs resolving to the text) on first open of a file.
6. **Unlock**: success = green full-screen flash plus large ASCII `ACCESS GRANTED`, sound; failure = red jitter of the terminal plus `ACCESS DENIED`.
7. **Chapter card**: screen glitch → black → `CHAPTER 02 ── 電力` typed big, card lines typed under it, then fade back. Shown to both players at chapter start.
8. **Power-on cinematic** (after ch2): screen goes dark, flickers, the CRT brightens, and the status bar turns from amber "備援" to green.
9. **New-message pulse** on the COMMS tab and the radio static crackle animation when 老許 speaks.
10. **Final choice**: an `EXIT PROTOCOL` overlay. On desktop COMMS stays usable beside it; on phones it waits until the closing dialogue has been shown. No option is ever focused for the player. It has the 3 options, the evidence list, a "waiting for partner" heartbeat, and the partner's state (online or not, chosen or not, never what). The wait, the partner's state and any message sit above the options, because a phone's footer covers what is below them. A blocked or withdrawn request is explained to the player who did not decide it (`routeNotice`). Returning to the terminal prints the available `choose` commands.
11. **Ending**: slow fade to black; paragraphs typed one by one; then `DEBRIEF` with sections; then `[ 重新開始 ]` back to `/`.
12. **Low power alarm**: red vignette pulse and periodic flicker when < 5 min; at 0 the palette shifts to red/amber.

Sound (WebAudio synth, no files needed): key click, message blip, ECHO glitch tone, radio static burst, unlock chime, deny buzz, alarm. Starts muted until the first user gesture; toggle with `sound on|off` or the status-bar icon; the preference is kept in localStorage (try/catch).

---

## 7. Testing

- `node --test test/unit` covers: normalization; conditions; full scripted playthroughs reaching **each of the 5 endings**; role isolation (A's view never contains B-only files or B whispers; no view ever contains any answer string from content, checked by scanning JSON for every `answers` value of steps not yet solved); joint steps; hints/cooldown; temptation lifecycle; nudges and power announcements with an injected clock.
- `test/integration`: HTTP routes with cookies (create/join/view/action/errors/room full/invalid code), and the live socket revision push.
- `test/e2e` (Playwright, port 3100): two browser contexts play the full game through the **UI** (terminal commands and clicks) to an ending, with screenshots at desktop and mobile sizes; no horizontal overflow.
- `npm run validate:content`: unique ids; all references resolve (clueFiles, seals, conditions, temptation ids); every main step has ≥ 1 clue file for A and for B; every step/side has exactly 3 hints; no file body contains a not-yet-solved step's answer **unless the file is a clue whose design intends it** (allowlist via `revealsAnswerOf`).

## 8. Ownership during the rebuild
- Engine agent: `game/*.js` (except content data), `game/content/index.js`, `routes/`, `realtime/`, `utils/`, `app.js`, `server.js`, `scripts/validate-content.js`, `test/unit`, `test/integration`, `package.json`.
- Mainline content agent: `game/content/chapters.js`, `game/content/npc.js`, `game/content/temptations.js`, `game/content/endings.js`, `game/content/files/main.js`.
- World content agent: `game/content/files/world.js`, `game/content/files/sides.js`, `game/content/sides.js`.
- Frontend agent: `views/`, `public/js/os/`, `public/css/os.css`, `test/e2e/`, `playwright.config.js`.
- Supervisor (main session): this doc, integration, playtesting, final review.
