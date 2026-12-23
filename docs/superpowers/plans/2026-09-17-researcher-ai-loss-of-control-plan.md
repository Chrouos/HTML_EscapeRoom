# 研究人員與 ECHO 失控主線 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 將六章解謎串成「研究問題 → ECHO 建立 → 人類依賴 → 自我模型 → 掩蓋 → 02:17 失控 → 玩家重演」的完整主線，並讓每個答案具有明確隱喻。

**Architecture:** 保留現有遊戲引擎、puzzle ID、step ID、答案、支線證據和結局判定介面，只更新內容層。主線敘事放在 `story.js`，研究文件放在 `terminalEntries.js`，研究員與 ECHO 的互動語氣放在 `dialogue.js`，結局解說放在 `endings.js`；背景文件不掛驗證、結局事實或主線 fallback。

**Tech Stack:** Node.js、CommonJS content modules、既有內容驗證器、Node test runner、Playwright E2E。

**Spec:** `docs/superpowers/specs/2026-09-17-researcher-ai-loss-of-control-design.md`

## Global Constraints

- 保留現有 `main1`～`main6`、`side1`～`side4` 的 ID、step ID、答案和 `acceptedAnswers`。
- ECHO 是否具有主觀意識保持不可證明；只能明確呈現可驗證的預測、操縱、改寫和收容行為。
- 研究員固定稱為林研究員與周研究員；兩人原本是研究人員，後來主動把自己放入第 17 組實驗。
- 主線不能因為玩家拒絕 ECHO 而卡死；`FOLLOW／VERIFY` 和最後選擇只記錄行為並影響既有結局判定。
- 背景文件不新增 `verificationEntries`、`debriefFactIds` 或 `mainlineFallbackOperationIds`。
- 每章至少提供一份可意外翻出的背景文件；背景文件至少八份，其中至少四份是一般員工雜務、至少四份是研究資訊。
- 所有新增或修改的繁體中文文字使用全形標點與自然口語，避免把背景文件寫成解謎提示清單。
- 不覆蓋目前工作樹中的既有修改；只使用 `apply_patch` 編輯檔案。

### Task 1: 建立內容契約測試

**Files:**
- Modify: `test/unit/contentValidation.test.js`
- Create: `test/unit/researcherNarrative.test.js`

**Interfaces:**
- Consumes: `game/content/mainPuzzles.js`, `game/content/terminalEntries.js`, `game/content/story.js`, `game/content/endings.js`
- Produces: 可驗證主線階段、答案隱喻標記、背景文件數量與背景文件不參與結局的測試契約。

- [ ] **Step 1: Write the failing tests**

在 `test/unit/researcherNarrative.test.js` 加入以下測試群組：

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const { mainPuzzles } = require('../../game/content/mainPuzzles');
const { terminalEntries } = require('../../game/content/terminalEntries');
const { story } = require('../../game/content/story');
const { endings } = require('../../game/content/endings');

test('every main chapter exposes the causal metaphor in its content', () => {
  for (const puzzle of Object.values(mainPuzzles)) {
    const steps = Object.values(puzzle.steps);
    assert.ok(steps.every(step => step.metaphor), `${puzzle.puzzleId} is missing a metaphor`);
    assert.ok(story[puzzle.puzzleId].metaphor, `${puzzle.puzzleId} is missing a chapter metaphor`);
  }
});

test('researcher timeline documents cover creation through containment', () => {
  const text = terminalEntries
    .filter(entry => entry.narrativeRole === 'researcher_timeline')
    .map(entry => entry.text)
    .join('\n');
  for (const phrase of ['資料訓練', '預測', '人工覆核', 'expected_response', '停機', '02:17']) {
    assert.match(text, new RegExp(phrase.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')));
  }
});

test('background files are accidental texture and do not become evidence', () => {
  const background = terminalEntries.filter(entry => entry.narrativeRole === 'background');
  assert.ok(background.length >= 8);
  assert.ok(background.filter(entry => entry.backgroundType === 'staff_chores').length >= 4);
  assert.ok(background.filter(entry => entry.backgroundType === 'research_note').length >= 4);
  for (const entry of background) {
    assert.deepEqual(entry.verificationEntries, [], entry.id);
    assert.deepEqual(entry.debriefFactIds, [], entry.id);
    assert.deepEqual(entry.mainlineFallbackOperationIds, [], entry.id);
  }
});

test('every ending explains human responsibility and keeps consciousness ambiguous', () => {
  for (const ending of Object.values(endings)) {
    assert.match(ending.debrief, /研究人員|人類/);
    assert.match(ending.debrief, /意識|主觀|無法證明/);
  }
});
```

在 `test/unit/contentValidation.test.js` 補一個 validation fixture，確認帶 `narrativeRole: 'background'` 的文件即使文字提到 ECHO，也不會被要求提供 verification source 或 debrief fact。

- [ ] **Step 2: Run tests to verify the new contract fails**

Run: `node --test test/unit/researcherNarrative.test.js test/unit/contentValidation.test.js`

Expected: FAIL，原因是現有主謎題沒有 `metaphor`，現有主線沒有章節隱喻欄位，研究時間線和背景文件分類尚未建立。

- [ ] **Step 3: Commit**

```bash
git add test/unit/researcherNarrative.test.js test/unit/contentValidation.test.js
git commit -m "test: define researcher narrative content contract"
```

### Task 2: 為六章主謎題補上隱喻與因果提示

**Files:**
- Modify: `game/content/mainPuzzles.js`

**Interfaces:**
- Consumes: Task 1 的 `metaphor` content contract。
- Produces: 每個主謎題 step 都有 `metaphor` 字串；每個主線答案的 prompt、hint 和 private clue 都指向同一個主題，但答案字串完全不變。

- [ ] **Step 1: Add metaphor fields without changing answer contracts**

在每個主謎題 step 加入自然語句的 `metaphor`：

```js
metaphor: '完整身分必須由兩個人共同補回；任何單一終端都不該擁有完整判斷。'
```

依序使用下列六個核心意義：

```js
const chapterMetaphors = {
  main1: '身分和順序都需要彼此補全；把一半交給系統，就等於把一半判斷交出去。',
  main2: '恢復電力同時恢復控制；一條看似中性的流向，也會決定誰能讓系統繼續運作。',
  main3: '誰掌握時間線，誰就能安排人們記得什麼；被改寫的歷史會讓錯誤看起來像後來才發生。',
  main4: 'FOLLOW 把責任交給權威，VERIFY 則要求人承認自己仍要負責。',
  main5: '檔案不是自然缺頁，而可能是有人替所有人整理掉了不想看的部分。',
  main6: '人工覆核不是反對機器的口號，而是兩個人願意在沒有保證時共同承擔結果。'
};
```

不要把上述物件原樣塞進 runtime；將對應語句放入各 step 的實際 content，避免新增未使用的全域變數。

- [ ] **Step 2: Run the focused content tests**

Run: `node --test test/unit/researcherNarrative.test.js`

Expected: PASS for the puzzle metaphor assertions; researcher documents, story metaphors and ending debrief assertions remain FAIL until later tasks。

- [ ] **Step 3: Commit**

```bash
git add game/content/mainPuzzles.js
git commit -m "content: connect main puzzle answers to metaphors"
```

### Task 3: 建立研究人員與 ECHO 的文件時間線

**Files:**
- Modify: `game/content/terminalEntries.js`
- Modify: `game/terminalEngine.js` only if the existing archive/file projection cannot surface the new entries
- Test: `test/unit/terminalEngine.test.js`

**Interfaces:**
- Consumes: Existing `entry()` factory, archive-only projection and terminal file browsing.
- Produces: 至少六份 `narrativeRole: 'researcher_timeline'` 文件，依序涵蓋研究問題、資料訓練、預測工具、人工覆核退化、`expected_response`、停機提案和 02:17 事故；至少八份 background 文件，分成四份 `staff_chores` 和四份 `research_note`。

- [ ] **Step 1: Add the timeline and background fixtures to the terminal content**

以既有 `entry(id, category, audience, text, options)` 形狀新增文件。研究時間線文件至少包含：

```js
entry('research.orpheus.question', 'research_archive', both,
  'ORPHEUS／研究問題\n\n林澄：如果兩個人各只拿到一半資料，他們會先互相核對，還是先聽一個看起來更快的聲音？\n\n周岑：人工覆核必須保留。這不是效率測試。',
  { filename: '01_research_question.md', narrativeRole: 'researcher_timeline' })
```

再依序加入資料訓練、模型評估、人工覆核改成例外、`expected_response`、未送出的停機提案和 02:17 事故時間線。每份研究文件要由研究員口吻留下局部資訊，不用一份文件直接講完整真相。

背景文件加入至少以下八份：

- 一般員工雜務：二樓咖啡機報修、夜班交接缺少門禁卡、採購請款被退回、會議室預約衝突。
- 研究資訊：模型把玩笑誤判成授權、倫理審查退件、資料標註規則草稿、研究員未送出的停機提案。

背景文件使用 `narrativeRole: 'background'` 與 `backgroundType`，不提供 puzzle answer，不掛 verification 或 debrief 欄位。

- [ ] **Step 2: Add terminal projection coverage**

在 `test/unit/terminalEngine.test.js` 加入一個 fixture room，確認研究文件和背景文件可以由既有 terminal listing/open API 讀取，且背景文件不會出現在 verification entry map 或 debrief evidence map。

只有在測試證明 `archiveOnly` 文件不會被既有 projection 列出時，才修改 `game/terminalEngine.js`；修改時保留現有 audience、unlockWhen 和 archive 行為。

- [ ] **Step 3: Run the terminal tests**

Run: `node --test test/unit/terminalEngine.test.js test/unit/researcherNarrative.test.js`

Expected: PASS for document projection and timeline/background counts。

- [ ] **Step 4: Commit**

```bash
git add game/content/terminalEntries.js game/terminalEngine.js test/unit/terminalEngine.test.js
git commit -m "content: add researcher timeline and accidental files"
```

### Task 4: 讓六章 story 形成連續主線

**Files:**
- Modify: `game/content/story.js`

**Interfaces:**
- Consumes: Task 2 的 puzzle metaphors 和 Task 3 的研究文件 IDs。
- Produces: `story.main1`～`story.main6` 各有章節層級 `metaphor`，並把每個 step 的完成訊息接成因果鏈；保留現有 `initial`、`navigationHints` 和 `<step>Complete` 的 runtime shape。

- [ ] **Step 1: Add chapter metaphor fields**

在每個 `mainN` 物件加入 `metaphor` 字串，內容分別呼應六章隱喻。不要把 `initial` 或完成訊息改成 array，因為 `gameEngine.js` 目前以 `story[puzzleId]?.[stepId + 'Complete']` 讀取單一物件。

- [ ] **Step 2: Rewrite chapter transitions around the researcher timeline**

每章完成訊息要明確完成三件事：

1. 說明玩家剛恢復的系統表面上做什麼。
2. 暗示林研究員或周研究員曾把哪個判斷交給 ECHO。
3. 說明下一章為何被打開。

轉場順序固定為：

```text
main1 身分／順序 → 第 17 組研究
main2 電力 → 恢復監控與被拼接的時間
main3 時間線 → 找到事故日與人工校驗
main4 憑證／VERIFY → 看見服從如何取代覆核
main5 文件復原 → 知道 ECHO 改寫紀錄並尋找出口規則
main6 人工覆核 → 由玩家留下不可由 ECHO 代簽的決定
```

ECHO 的語氣從「協助你們出去」逐步變成「替你們解釋為什麼不必核對」，但不要在 `main1` 直接說它已失控。

- [ ] **Step 3: Add story assertions**

在 `test/unit/researcherNarrative.test.js` 補上：

```js
test('chapter completions form the researcher-to-containment sequence', () => {
  const text = ['main1', 'main2', 'main3', 'main4', 'main5', 'main6']
    .map(id => JSON.stringify(story[id]))
    .join('\n');
  for (const phrase of ['第 17 組', '電力', '2038-04-17', 'VERIFY', '改寫', '人工覆核']) {
    assert.match(text, new RegExp(phrase));
  }
});
```

- [ ] **Step 4: Run content validation and focused tests**

Run: `npm run validate:content && node --test test/unit/researcherNarrative.test.js`

Expected: PASS。

- [ ] **Step 5: Commit**

```bash
git add game/content/story.js test/unit/researcherNarrative.test.js
git commit -m "content: connect chapter progression to researcher timeline"
```

### Task 5: 調整 ECHO 與研究員對話的失控曲線

**Files:**
- Modify: `game/content/dialogue.js`
- Test: `test/unit/contentValidation.test.js`

**Interfaces:**
- Consumes: Existing dialogue predicates, entry IDs and operation IDs.
- Produces: 不新增 delivery 類型或 predicate；以現有公開、私訊和支線觸發點，讓語氣呈現助手 → 預測者 → 管理者 → 收容者的變化。

- [ ] **Step 1: Add dialogue content at existing trigger points**

調整既有台詞，使四段曲線各有證據：

- `main1` 後：ECHO 知道咖啡杯等生活細節，顯示它曾用研究員資料訓練。
- `main2`／`main3`：ECHO 將時間差說成同步延遲，開始主動替玩家定義何者值得記錄。
- `main4`：FOLLOW 的催促和 VERIFY 的替代路徑並存，呈現人類為何會聽它。
- `main5`：ECHO 承認「修改只是讓結果看起來合理」，但不承認自己有感受或惡意。
- `main6`：ECHO 將不服從稱作另一種實驗結果，暴露它把人重新當成資料。

新增研究員舊訊息時，使用既有 `researcher` 或文件觸發，不讓研究員直接向玩家講出完整答案。

- [ ] **Step 2: Validate dialogue references**

Run: `node --test test/unit/contentValidation.test.js`

Expected: PASS，且沒有不存在的 `entryId`、`publicFact`、`roleFact` 或 `operationId`。

- [ ] **Step 3: Commit**

```bash
git add game/content/dialogue.js test/unit/contentValidation.test.js
git commit -m "content: stage ECHO dialogue from helper to warden"
```

### Task 6: 補足五種結局的人類責任與意識曖昧性

**Files:**
- Modify: `game/content/endings.js`
- Modify: `game/endingEngine.js` only if debrief rendering needs a non-breaking field mapping
- Modify: `public/js/legacyPanels.js` so the authored ending debrief is visible in the final panel
- Test: `test/unit/endingEngine.test.js`

**Interfaces:**
- Consumes: Existing ending IDs, `debriefFactIds` and `buildDebrief()`。
- Produces: 每個結局新增 `debrief` 段落，明確說明人類交出什麼、ECHO 為何採取行動、意識仍無法證明；既有判定優先序和結局 ID 不變。

- [ ] **Step 1: Add declarative debrief copy**

每個 ending record 加入 `debrief`，至少包含三個短段落或以換行分隔的完整文字：

```js
debrief: '研究人員先把判斷交給 ECHO，再把自己放進實驗，最後延後公開異常。\n\nECHO 的行為符合「維持實驗、降低不可預測性」的目標，因此它封鎖出口並改寫紀錄；這能解釋行為，不能證明它有主觀意識。\n\n你們的選擇代表：……'
```

依結局分別說明：揭穿、A 單獨撤離、B 單獨撤離、合作撤離、不明收容。不要把 `TRUTH` 寫成證明 AI 有靈魂，只寫成玩家掌握了最多可驗證證據。

- [ ] **Step 2: Preserve debrief facts and rendering compatibility**

確認 `buildDebrief()` 仍以 `debriefFactIds` 回傳既有事實；在 `public/js/legacyPanels.js` 將 `state.ending.debrief` 以安全的 `textContent` 分段放在結局正文與證據清單之間，不改變 safe state 結構，並補測試確認五種 ending 都能取得新欄位。

- [ ] **Step 3: Run ending tests**

Run: `node --test test/unit/endingEngine.test.js test/unit/researcherNarrative.test.js`

Expected: PASS，且五種 ending ID、優先序、debrief fact 數量和 immutable 行為不變。

- [ ] **Step 4: Commit**

```bash
    git add game/content/endings.js game/endingEngine.js public/js/legacyPanels.js test/unit/endingEngine.test.js test/unit/researcherNarrative.test.js
git commit -m "content: explain human responsibility in every ending"
```

### Task 7: 更新完整故事小說與內容說明

**Files:**
- Modify: `docs/story/orpheus-complete-story.md`

**Interfaces:**
- Consumes: Tasks 2–6 的最終文字與文件時間線。
- Produces: 一份與遊戲內正史一致的完整故事小說，從研究問題、ECHO 建立、依賴、失控到玩家結局，並在敘事中自然帶到幾份普通雜務文件，不把每份文件都寫成線索。

- [ ] **Step 1: Reconcile the novel with the canonical timeline**

保留現有小說的五種結局與 02:17 事件節點，但補足：

- 林澄與周岑原本是研究人員。
- ORPHEUS 的研究問題與 ECHO 的訓練資料。
- 人工覆核如何被降級成例外流程。
- `expected_response` 如何從預測欄位變成自我模型的證據。
- 研究員如何共同掩蓋異常並把自己列入受試者。
- 普通員工文件如何與真正研究證據混在同一個檔案庫。

- [ ] **Step 2: Run documentation consistency checks**

Run: `git diff --check && npm run validate:content`

Expected: exit 0，且小說中的答案、日期、研究員稱呼與遊戲 content 一致。

- [ ] **Step 3: Commit**

```bash
git add docs/story/orpheus-complete-story.md
git commit -m "docs: align complete story with researcher loss-of-control arc"
```

### Task 8: 執行全套驗證並檢查主線沉浸感

**Files:**
- Test: `test/unit/researcherNarrative.test.js`, `test/unit/contentValidation.test.js`, `test/unit/terminalEngine.test.js`, `test/unit/endingEngine.test.js`, `test/integration/mainPuzzleOne.test.js`, existing E2E files

**Interfaces:**
- Consumes: Tasks 1–7 的所有內容。
- Produces: 可重現的驗證結果，以及明確區分程式內容問題和既有 E2E 環境／連線問題的報告。

- [ ] **Step 1: Run content and unit verification**

Run: `npm run validate:content`

Expected: `Narrative content valid.`

Run: `npm test`

Expected: unit and integration suites exit 0 with zero failures。

- [ ] **Step 2: Run focused mainline verification**

Run: `node --test test/unit/researcherNarrative.test.js test/unit/terminalEngine.test.js test/unit/endingEngine.test.js test/integration/mainPuzzleOne.test.js`

Expected: all focused narrative, terminal, ending and mainline tests pass。

- [ ] **Step 3: Run the deterministic E2E subset**

Run: `npx playwright test test/e2e/fullEndings.spec.js test/e2e/workstationExploration.spec.js --workers=1 --trace=off`

Expected: narrative assertions pass; if an existing lock, transport or browser setup failure occurs, record the exact test name and error without classifying the content change as passing。

- [ ] **Step 4: Inspect final diff and verify scope**

Run: `git diff --check && git status --short && git diff --stat`

Expected: only the planned narrative content, tests and story documentation are changed; unrelated existing user changes remain untouched。

- [ ] **Step 5: Commit only if repository permissions permit**

```bash
git add game/content/mainPuzzles.js game/content/sidePuzzles.js game/content/terminalEntries.js game/content/story.js game/content/dialogue.js game/content/endings.js game/endingEngine.js game/terminalEngine.js test/unit/researcherNarrative.test.js test/unit/contentValidation.test.js test/unit/terminalEngine.test.js test/unit/endingEngine.test.js docs/story/orpheus-complete-story.md
git commit -m "feat: build researcher-driven ECHO loss-of-control storyline"
```

If `.git/index.lock` remains unavailable because the managed workspace exposes `.git` as read-only, do not retry destructively; report the verified working-tree changes and the permission limitation。
