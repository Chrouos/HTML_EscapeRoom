// Command interpreter for the terminal (§6 Interaction).
// Owns the working directory and the input mode: normal shell, a seal
// prompt (UNLOCK 01 ›) or a side case prompt (CASE S2 ›).
import { el, pad2, formatClock, now } from './util.js';
import { basename, DIR_LABEL, isKeyFile } from './fs.js';
import { scramble, typewrite, accessDenied } from './fx.js';
import { sound } from './sound.js';

const COMMANDS = [
  'help', 'ls', 'cd', 'cat', 'open', 'tree', 'pwd', 'clear', 'unlock', 'submit', 'radio',
  'accept', 'refuse', 'choose', 'route', 'mirror', 'status', 'whoami', 'evidence', 'say', 'sound', 'history', 'switch', 'reset'
];

const META_LABEL = {
  from: '寄件',
  to: '收件',
  date: '日期',
  author: '作者',
  classification: '密等',
  cc: '副本',
  subject: '主旨'
};

const KIND_TAG = {
  text: 'TXT',
  lock: 'SEAL',
  case: 'CASE',
  audio: 'AUDIO',
  image: 'IMG',
  mail: 'MAIL'
};

// Where is the seal for the current step? Prefer view.step.seal, fall back
// to the lock file numbered like the chapter (/case/02_*.lock).
export function currentSealPath(view, fs) {
  if (!view || !view.step) return null;
  const seal = view.step.seal || (view.chapter && view.chapter.sealPath);
  if (seal) {
    const file = fs.getFile(seal) || fs.findById(seal);
    if (file) return file.path;
    if (String(seal).startsWith('/')) return seal;
  }
  const chapterId = view.chapter && view.chapter.id;
  const number = view.chapter && view.chapter.number;
  const lock = fs.files.find(file => file.kind === 'lock' && file.sealFor && file.sealFor === chapterId)
    || fs.files.find(file => file.kind === 'lock' && basename(file.path).startsWith(pad2(number)));
  return lock ? lock.path : null;
}

export function createShell({ term, fs, getView, act, ui }) {
  let cwd = '/';
  let mode = { type: 'shell' };
  let submitting = false;
  let switchboardMount = null;
  // A parallel seal has one server-facing `view.step` (the first unfinished
  // item), but the player is allowed to work on any item in the group. Keep
  // the local selection separate so a partner finishing another item never
  // steals focus or replaces what this terminal is editing.
  let parallelSignature = '';
  let parallelBlockMount = null;
  // Drafts belong to a local question, not to the shared server-facing step.
  // This matters in CH3: a partner can remove the currently selected item
  // while this player is still typing in it.
  const parallelDrafts = new Map();
  const stepTitles = new Map();
  let parallelDraftChapter = null;
  // applyView() can run while a submit request is still in flight.  Keep the
  // newest view for the submitter to reconcile after the request settles;
  // never repaint the prompt over characters typed during that wait.
  let pendingParallelSyncView = null;
  const openedLocally = new Set();

  function role() {
    const view = getView();
    return (view && view.me && view.me.role) || 'X';
  }

  function refreshPrompt() {
    if (mode.type === 'lock') term.setPrompt(`UNLOCK ${pad2(mode.number)} ›`, 'lock');
    else if (mode.type === 'case') term.setPrompt(`CASE ${String(mode.sideId).toUpperCase()} ›`, 'case');
    else term.setPrompt(`${role()}@orpheus:${cwd}$`, 'shell');
    renderNow(getView()); // names the question that [ 打開 ] would open
  }

  function leaveMode(silent = false) {
    if (mode.type === 'shell') return false;
    const wasParallel = parallelDraftChapter !== null;
    mode = { type: 'shell' };
    if (wasParallel) clearParallelDrafts();
    refreshPrompt();
    if (!silent) term.print('（離開輸入模式）', 't-dim');
    return true;
  }

  // ------------------------------------------------------------ path helpers
  function resolveFile(arg) {
    const path = fs.resolve(cwd, arg);
    return fs.getFile(path) || fs.findByName(arg) || null;
  }

  // ------------------------------------------------------------ file printing
  function frameFor(file) {
    const frame = el('div', { class: `frame frame-${file.kind || 'text'}`, dataset: { fileId: file.id } });
    frame.append(el('div', { class: 'frame-title' },
      el('span', { class: 'frame-path', text: file.path }),
      el('span', { class: 'frame-kind', text: KIND_TAG[file.kind] || 'TXT' })));
    const head = el('div', { class: 'frame-meta' });
    head.append(el('div', {}, el('span', { class: 'meta-key', text: '標題' }), file.title || basename(file.path)));
    for (const [key, value] of Object.entries(file.meta || {})) {
      if (value === null || value === undefined || value === '') continue;
      head.append(el('div', {}, el('span', { class: 'meta-key', text: META_LABEL[key] || key.toUpperCase() }), String(value)));
    }
    frame.append(head);
    return frame;
  }

  // Some steps check that a document was really opened, so a report lost on a
  // bad connection is sent again with the next update.
  const OPEN_RETRY_MS = 4000;
  const reportingOpen = new Set();
  async function reportOpen(id) {
    if (reportingOpen.has(id)) return;
    reportingOpen.add(id);
    const response = await act({ type: 'open', fileId: id });
    // A failed call refreshes the view, which asks to send this again: wait.
    if (response.code === 'NETWORK') setTimeout(() => reportingOpen.delete(id), OPEN_RETRY_MS);
    else reportingOpen.delete(id);
    if (!response.ok && response.code !== 'NETWORK') openedLocally.delete(id);
  }

  function resendOpens(view) {
    for (const file of view.files || []) {
      if (!file.opened && !file.locked && openedLocally.has(file.id)) reportOpen(file.id);
    }
  }

  async function printFile(file) {
    const view = getView();
    const firstOpen = !file.opened && !openedLocally.has(file.id);
    const frame = frameFor(file);
    const body = el('pre', { class: 'frame-body' });
    frame.append(body);

    if (file.kind === 'audio' && file.audioUrl) {
      const player = new Audio(file.audioUrl);
      player.preload = 'none';
      const button = el('button', { type: 'button', class: 'btn', text: '[ ▶ 播放 ]' });
      button.addEventListener('click', async () => {
        if (player.paused) {
          button.disabled = true;
          try {
            await player.play();
            button.textContent = player.paused ? '[ ▶ 播放 ]' : '[ ■ 停止 ]';
          } catch {
            button.textContent = '[ ▶ 播放 ]';
            term.print('音訊無法播放，請改看轉錄文字。', 't-err');
          } finally {
            button.disabled = false;
          }
        } else {
          player.pause();
          player.currentTime = 0;
          button.textContent = '[ ▶ 播放 ]';
        }
      });
      player.addEventListener('ended', () => {
        button.textContent = '[ ▶ 播放 ]';
      });
      frame.append(el('div', { class: 'frame-player' }, button,
        el('span', { class: 'audio-wave', 'aria-hidden': 'true', text: '▁▂▅▇▅▂▁▂▃▆▃▁' })));
    }
    if (file.kind === 'image' && file.imageUrl) {
      frame.append(el('figure', { class: 'frame-image' },
        el('img', { src: file.imageUrl, alt: file.imageAlt || file.title || '', loading: 'lazy' })));
    }
    term.append(frame);

    // Rules drawn for a wide screen would wrap onto a second row on a phone.
    const narrow = window.innerWidth < 520;
    const text = narrow
      ? (file.body || '')
        .replace(/^[─═]{24,}$/gm, line => line.slice(0, 20))
        .replace(/ \.{6,} /g, ' … ') // dot leaders; Morse code has at most five
        .replace(/觀測室 (?=[AB])/g, '觀測室\u00a0')
        .replace(/：(?=\/)/g, '：\u200b')
      : file.body || '';
    if (firstOpen) {
      openedLocally.add(file.id);
      reportOpen(file.id);
      await scramble(body, text, { duration: Math.min(900, 380 + text.length * 0.6) });
    } else {
      await typewrite(body, text, { speed: Math.max(0.5, Math.min(4, 700 / Math.max(1, text.length))) });
    }
    term.follow();

    if (file.kind === 'lock') handleSealOpened(file, view);
    if (file.kind === 'case') handleCaseOpened(file);
  }

  async function openPath(arg) {
    if (!arg) {
      term.print('cat: 要開哪個檔案？例如 cat /case/01_identity.lock', 't-err');
      return;
    }
    const path = fs.resolve(cwd, arg);
    if (fs.isDir(path)) {
      term.print(`cat: ${arg}: 這是資料夾。用 ls ${arg} 看裡面有什麼。`, 't-err');
      return;
    }
    const file = resolveFile(arg);
    if (!file) {
      term.print(`cat: ${arg}: 沒有這個檔案（ls 看看目前資料夾）`, 't-err');
      return;
    }
    if (file.locked) {
      term.print(`cat: ${file.path}: 權限不足，檔案尚未解鎖。`, 't-err');
      return;
    }
    ui.selectFile(file.id);
    await printFile(file);
  }

  // ------------------------------------------------------------ seals and cases
  function clearParallelDrafts() {
    parallelDrafts.clear();
    parallelDraftChapter = null;
  }

  function beginParallelDraftScope(view, { preserveInput = false } = {}) {
    const chapter = view?.chapter?.number ?? null;
    if (parallelDraftChapter !== null && parallelDraftChapter !== chapter) {
      parallelDrafts.clear();
      // A chapter transition must never carry an answer into another seal.
      if (!preserveInput) term.setInputValue('');
    }
    parallelDraftChapter = chapter;
  }

  function inputValue() {
    return typeof term.getInputValue === 'function' ? term.getInputValue() : '';
  }

  function setInputValue(value = '') {
    if (typeof term.setInputValue === 'function') term.setInputValue(value);
  }

  function rememberParallelDraft(stepId) {
    if (!stepId) return;
    const value = inputValue();
    if (value.trim()) parallelDrafts.set(stepId, value);
    else parallelDrafts.delete(stepId);
  }

  function restoreParallelDraft(stepId, { preserveInput = false } = {}) {
    const live = inputValue();
    if (preserveInput && live.trim()) {
      parallelDrafts.set(stepId, live);
      return;
    }
    setInputValue(parallelDrafts.get(stepId) || '');
  }

  function parallelSteps(view) {
    return Array.isArray(view?.parallelSteps) && view.parallelSteps.length
      ? view.parallelSteps
      : null;
  }

  function selectedParallelStep(view) {
    const steps = parallelSteps(view);
    if (!steps) return view?.step || null;
    return steps.find(candidate => candidate.id === mode.stepId) || view.step || steps[0] || null;
  }

  function selectParallelStep(stepId) {
    const view = getView();
    const steps = parallelSteps(view);
    const selected = steps && steps.find(step => step.id === stepId);
    if (!selected) return;
    beginParallelDraftScope(view);
    if (mode.type === 'lock' && mode.stepId && mode.stepId !== selected.id) {
      rememberParallelDraft(mode.stepId);
    }
    mode = { type: 'lock', stepId: selected.id, number: view.chapter ? view.chapter.number : 0 };
    parallelSignature = JSON.stringify(steps.map(step => `${step.id}:${step.joint?.mine ? 1 : 0}:${step.joint?.partner ? 1 : 0}`));
    showParallelBlock(view, selected);
    restoreParallelDraft(selected.id);
    term.print(`現在解這題：${selected.title || selected.id}。直接輸入答案就好，另一題等一下再做也可以。`, 't-hint');
    refreshPrompt();
    term.focus();
  }

  function showParallelBlock(view, step) {
    if (parallelBlockMount?.isConnected) parallelBlockMount.remove();
    parallelBlockMount = term.append(stepBlock(view, step));
    return parallelBlockMount;
  }

  function stepBlock(view, requestedStep = null) {
    const steps = parallelSteps(view);
    const step = requestedStep || (steps ? selectedParallelStep(view) : view.step);
    if (!step) return el('div', { class: 'seal-block' });
    const number = view.chapter ? view.chapter.number : 0;
    const block = el('div', { class: 'seal-block' });
    block.append(el('div', { class: 'seal-title', text: `封條 ${pad2(number)} · ${step.title || ''}` }));
    if (steps && steps.length > 1) {
      const navigator = el('div', {
        class: 'parallel-seal',
        role: 'group',
        'aria-label': '選擇要先處理的題目'
      });
      navigator.append(el('div', {
        class: 'parallel-seal-label',
        text: '兩題都要解，先做哪一題都可以。'
      }));
      const choices = el('div', { class: 'parallel-seal-choices' });
      for (const candidate of steps) {
        const selected = candidate.id === step.id;
        choices.append(el('button', {
          type: 'button',
          class: `btn parallel-step ${selected ? 'is-selected' : ''}`,
          text: `[ ${candidate.title || candidate.id} ]`,
          dataset: { parallelStepId: candidate.id },
          'aria-pressed': selected ? 'true' : 'false',
          'aria-label': `選擇題目：${candidate.title || candidate.id}`,
          onclick: () => selectParallelStep(candidate.id)
        }));
      }
      navigator.append(choices);
      block.append(navigator);
    }
    if (step.prompt) block.append(el('div', { class: 'seal-prompt', text: step.prompt }));
    if (step.format) block.append(el('div', { class: 'seal-format', text: step.format }));
    if (step.mode === 'joint' && !step.switchboard) {
      const joint = step.joint || {};
      let status = '兩端都要送出，答案一樣才會開。';
      if (joint.mine && !joint.partner) status = '你已送出，等對方送出一樣的。';
      if (!joint.mine && joint.partner) status = '對方送出了，換你。兩邊要一樣才算數。';
      block.append(el('div', { class: 'seal-joint', text: status }));
    }
    if (step.switchboard) {
      // Only the newest panel is live; an older copy would show stale state.
      if (switchboardMount?.isConnected) switchboardMount.replaceChildren(el('div', { class: 'seal-help', text: '（配電盤已在下方重新開啟）' }));
      switchboardMount = el('div', { class: 'switchboard' });
      block.append(switchboardMount);
      renderSwitchboard(step.switchboard);
    }
    if (step.kind === 'choice' && Array.isArray(step.choices)) {
      const row = el('div', { class: 'seal-choices' });
      for (const choice of step.choices) {
        row.append(el('button', {
          type: 'button',
          class: 'btn',
          text: `[ ${choice} ]`,
          onclick: () => submitStep(choice, step.id)
        }));
      }
      block.append(row);
    }
    block.append(el('div', { class: 'seal-help', text: step.kind === 'choice'
      ? '點選上面的選項，或輸入選項名稱後按 Enter。按 Esc 或輸入 exit 離開。'
      : step.switchboard ? '按 Esc 或輸入 exit 離開封條。'
      : '輸入答案後按 Enter。按 Esc 或輸入 exit 離開封條。' }));
    return block;
  }

  function renderSwitchboard(board) {
    if (!switchboardMount || !switchboardMount.isConnected && switchboardMount.parentNode === null) return;
    const signature = JSON.stringify(board);
    if (switchboardMount.dataset.state === signature) return;
    const focused = switchboardMount.contains(document.activeElement) ? document.activeElement.textContent : null;
    switchboardMount.dataset.state = signature;
    switchboardMount.replaceChildren();
    if (!board) return;
    const status = board.fault || board.resetMine || board.resetPartner
      ? `${board.fault ? '緊急繼電器斷開' : '等待兩端取消'}。重置：你 ${board.resetMine ? '已確認' : '未確認'}／對方 ${board.resetPartner ? '已確認' : '未確認'}`
      : `配電盤 ${board.slot}/${board.total}　你 ${board.mine ? '已送出' : '待操作'}／對方 ${board.partner ? '已送出' : '待操作'}`;
    switchboardMount.append(el('div', { class: 'seal-joint', text: status }));
    // The lamp the startup manual tells them to wait for.
    const [lamp, lampText] = board.fault ? ['off', '○ 熄滅'] : board.slot > 0 ? ['green', '● 綠燈'] : ['orange', '● 橘燈'];
    switchboardMount.append(el('div', { class: 'seal-lamp' }, 'AUX 指示燈：', el('span', { class: `lamp-${lamp}`, text: lampText })));
    const buttons = el('div', { class: 'seal-choices' });
    for (const name of ['AUX', 'CORE', 'EMERGENCY']) {
      buttons.append(el('button', {
        type: 'button', class: 'btn', text: `[ ${name} ]`, disabled: board.fault || board.resetMine || board.resetPartner ? true : null,
        onclick: () => operateSwitch(name)
      }));
    }
    switchboardMount.append(buttons);
    if (board.fault || board.mine || board.partner || board.slot > 0 || board.resetMine || board.resetPartner) switchboardMount.append(el('button', {
      type: 'button', class: 'btn', text: board.fault ? '[ 重置配電盤 ]' : '[ 取消並重置 ]', disabled: board.resetMine ? true : null,
      onclick: () => resetSwitchboard()
    }));
    switchboardMount.append(el('div', { class: 'seal-help', text: '一次按一個開關（或輸入 switch 加開關名稱），兩端按同一個才算數。' }));
    if (focused) {
      const buttons = [...switchboardMount.querySelectorAll('button:not([disabled])')];
      const target = buttons.find(button => button.textContent === focused) || buttons[0];
      if (target) target.focus({ preventScroll: true });
    }
  }

  async function boardAction(payload) {
    boardBusy = true;
    const response = await act(payload);
    boardBusy = false;
    if (!response.ok) {
      term.print(response.message, 't-err');
      return;
    }
    const { status, message } = response.result || {};
    const warning = ['fault', 'blocked', 'mismatch', 'invalid', 'wrong'].includes(status);
    term.print(message || '已送出。', warning ? 't-warn' : status === 'correct' || status === 'reset' ? 't-ok' : 't-dim');
    if (warning && status !== 'fault') sound.buzz();
    if (status === 'correct') {
      leaveMode(true);
      const next = getView();
      const seal = currentSealPath(next, fs);
      if (seal) term.print(`下一道封條：cat ${seal}`, 't-hint');
    }
  }

  function operateSwitch(value) {
    return boardAction({ type: 'switch', value });
  }

  function resetSwitchboard() {
    return boardAction({ type: 'resetSwitchboard' });
  }

  // At the exit there is no seal left; the way forward is a choice.
  function printExitHelp() {
    term.scrollToEnd();
    const { final } = getView();
    const route = final.pendingRoute;
    const button = '也可以按下方的 [ EXIT PROTOCOL ] 回到選擇畫面。';
    if (route) {
      term.print(route.initiator === role()
        ? `你的出口請求還在等對方回覆。要撤回就輸入 route withdraw，${button}`
        : `對方送出了出口請求，等你回覆：輸入 route allow 允許，或 route block 攔截。${button}`, 't-hint');
      return;
    }
    const commands = final.options.filter(option => option.available !== false && option.id !== final.mine)
      .map(option => `choose ${option.id}`).join(' 或 ');
    term.print(final.mine
      ? `你選了 ${final.mine}，還在等對方。想改的話，輸入 ${commands}。${button}`
      : `封條都解開了，剩下選擇撤離方式：輸入 ${commands}。${button}`, 't-hint');
  }

  function printNoSeal() {
    if (getView()?.final) printExitHelp();
    else term.print('目前沒有待解的封條。', 't-dim');
  }

  // One line above the prompt, always there while a question is open: the way
  // back to a panel that has scrolled away.
  function renderNow(view) {
    const step = selectedParallelStep(view);
    ui.nowLine.hidden = !step;
    if (!step) return;
    const progress = step.switchboard ? ` ${step.switchboard.slot}/${step.switchboard.total}` : '';
    ui.nowLine.textContent = `目前：${step.title}${progress} [ 打開 ]`;
  }

  function reopenSeal() {
    term.scrollToEnd(); // the player may have been reading above
    const live = mode.type === 'case' ? '' : inputValue(); // a case answer is not for this seal
    // On a phone the keyboard would cover a panel that only needs its buttons.
    const step = getView()?.step;
    enterSeal({ focus: !(ui.isPhone() && (step?.switchboard || step?.kind === 'choice')) });
    if (live.trim() || !parallelSteps(getView())) setInputValue(live);
  }
  ui.nowLine.addEventListener('click', reopenSeal);

  function enterSeal({ focus = true } = {}) {
    const view = getView();
    if (!view || !view.step) {
      printNoSeal();
      return;
    }
    const steps = parallelSteps(view);
    if (steps) beginParallelDraftScope(view);
    else if (parallelDraftChapter !== null) {
      clearParallelDrafts();
      setInputValue('');
    }
    const initialStep = steps?.find(step => step.id === mode.stepId) || view.step || steps?.[0];
    mode = { type: 'lock', stepId: initialStep.id, number: view.chapter ? view.chapter.number : 0 };
    parallelSignature = steps ? JSON.stringify(steps.map(step => `${step.id}:${step.joint?.mine ? 1 : 0}:${step.joint?.partner ? 1 : 0}`)) : '';
    if (steps) {
      showParallelBlock(view, initialStep);
      restoreParallelDraft(initialStep.id);
    }
    else term.append(stepBlock(view, initialStep));
    refreshPrompt();
    if (focus) term.focus();
  }

  function handleSealOpened(file, view) {
    const sealPath = currentSealPath(view, fs);
    if (view && view.step && sealPath === file.path) {
      enterSeal();
    } else {
      term.print('狀態：這道封條已經解除。', 't-ok');
    }
  }

  function sideForFile(file) {
    const view = getView();
    const sides = (view && view.sides) || [];
    return sides.find(side => side.caseFile === file.path || side.caseFile === file.id || (file.caseFor && side.id === file.caseFor))
      || sides.find(side => basename(file.path).toLowerCase().startsWith(String(side.id).toLowerCase() + '_'))
      || null;
  }

  function caseBlock(side) {
    const block = el('div', { class: 'seal-block case-block' });
    block.append(el('div', { class: 'seal-title', text: `支線 ${String(side.id).toUpperCase()} · ${side.title || ''}` }));
    if (side.prompt) block.append(el('div', { class: 'seal-prompt', text: side.prompt }));
    if (side.format) block.append(el('div', { class: 'seal-format', text: side.format }));
    block.append(el('div', { class: 'seal-help', text: '輸入答案後按 Enter。按 Esc 或輸入 exit 離開。' }));
    return block;
  }

  function enterCase(side) {
    if (side.solved) {
      term.print(`支線 ${String(side.id).toUpperCase()} 已經取得證據。`, 't-ok');
      return;
    }
    mode = { type: 'case', sideId: side.id };
    term.append(caseBlock(side));
    refreshPrompt();
    term.focus();
  }

  function handleCaseOpened(file) {
    const side = sideForFile(file);
    if (side) enterCase(side);
  }

  // ------------------------------------------------------------ actions
  // stepId: set by buttons, which always answer the question they belong to.
  async function submitStep(value, stepId = null) {
    const view = getView();
    if (!view || !view.step) {
      printNoSeal();
      leaveMode(true);
      return;
    }
    const selected = selectedParallelStep(view);
    if (stepId && !(parallelSteps(view) || [view.step]).some(step => step.id === stepId)) {
      term.print('這一題已經結束了。', 't-dim');
      return;
    }
    const before = stepId || (selected && selected.id);
    if (!before) {
      term.print('目前沒有題目可以送出，請重新打開封條。', 't-warn');
      return;
    }
    if (parallelSteps(view)) {
      beginParallelDraftScope(view);
      // A parallel-question button can submit while a draft is still in the
      // input. Consume it before changing to the next question.
      setInputValue('');
    }
    const chapterBefore = view.chapter ? view.chapter.number : null;
    submitting = true;
    const response = await act({ type: 'submit', stepId: before, value });
    submitting = false;
    const deferredSyncView = pendingParallelSyncView;
    pendingParallelSyncView = null;
    if (!response.ok) {
      term.print(response.message, 't-err');
      // 409 responses may not carry a view; in that case the deferred live
      // update is newer than the view that was current when the stale request
      // returned. Reconcile that update while preserving newly typed input.
      if (deferredSyncView) syncWithView(deferredSyncView, { preserveLiveInput: true });
      return;
    }
    const { status, message } = response.result || {};
    const next = getView();
    if (status === 'correct') {
      term.print(`✔ ${message || '封條解除。'}`, 't-ok');
      const nextSeal = currentSealPath(next, fs);
      const sameSeal = next && next.step && next.chapter && next.chapter.number === chapterBefore;
      const remainingParallel = sameSeal ? parallelSteps(next) : null;
      if (remainingParallel && remainingParallel.length) {
        // Keep the lock prompt alive while another independent question is
        // pending. The next server step is only a fallback; selecting a
        // different question remains an explicit local action.
        const nextStep = remainingParallel.find(step => step.id === before)
          || remainingParallel[0];
        parallelDrafts.delete(before);
        mode = { type: 'lock', stepId: nextStep.id, number: next.chapter ? next.chapter.number : 0 };
        parallelSignature = JSON.stringify(remainingParallel.map(step => `${step.id}:${step.joint?.mine ? 1 : 0}:${step.joint?.partner ? 1 : 0}`));
        term.print(`同一道封條還有：${remainingParallel.map(step => step.title || step.id).join('、')}。`, 't-hint');
        showParallelBlock(next, nextStep);
        const keptSubmitDraft = inputValue().trim();
        restoreParallelDraft(nextStep.id, { preserveInput: true });
        if (keptSubmitDraft) term.print('你剛打的草稿已保留。送出前看一下，是不是這一題的答案。', 't-hint');
        refreshPrompt();
      } else if (sameSeal) {
        // The next question lives behind the same seal: show it right away.
        term.print(`同一道封條還有下一題：${next.step.title || ''}`, 't-hint');
        enterSeal();
      } else {
        leaveMode(true);
        if (next && next.step && nextSeal) term.print(`下一道封條：cat ${nextSeal}`, 't-hint');
      }
    } else if (status === 'wrong') {
      term.print(`✖ ${message || '答案不符。'}`, 't-err');
      accessDenied(ui.termPane);
    } else if (status === 'waiting') {
      term.print(message || '已送出。對方也要在自己的終端輸入同一個答案。', 't-warn');
    } else if (status === 'blocked') {
      term.print(`⚠ ${message || '這端現在不能操作。'}`, 't-warn');
      sound.buzz();
    } else if (status === 'mismatch') {
      term.print(message || '兩端選擇不一致。講好再送一次。', 't-err');
      sound.buzz();
    } else if (status === 'stale') {
      term.print(message || '這一道已經被解開了。', 't-dim');
      const remainingParallel = parallelSteps(next);
      if (remainingParallel && remainingParallel.length) {
        const nextStep = remainingParallel.find(step => step.id !== before) || remainingParallel[0];
        parallelDrafts.delete(before);
        mode.stepId = nextStep.id;
        term.print(`對方解開那一題了，換這題：${nextStep.title || nextStep.id}。`, 't-hint');
        showParallelBlock(next, nextStep);
        const keptStaleDraft = inputValue().trim();
        restoreParallelDraft(nextStep.id, { preserveInput: true });
        if (keptStaleDraft) term.print('你剛打的草稿已保留。送出前看一下，是不是這一題的答案。', 't-hint');
      } else if (next && next.step && next.chapter && next.chapter.number === chapterBefore) {
        term.print(`對方先解開了。同一道封條還有下一題：${next.step.title || ''}`, 't-hint');
        enterSeal();
      } else {
        leaveMode(true);
      }
    } else if (status === 'invalid') {
      term.print(`✖ ${message || '請輸入畫面上的選項。'}`, 't-err');
    } else {
      term.print(message || '已送出。', 't-dim');
    }
    if (deferredSyncView) syncWithView(getView(), { preserveLiveInput: true });
  }

  let answeringSide = null; // so our own solve is not announced as the partner's
  async function submitSide(sideId, value) {
    const view = getView();
    const side = ((view && view.sides) || []).find(s => String(s.id).toLowerCase() === String(sideId).toLowerCase());
    if (!side) {
      term.print(`submit: 找不到支線 ${sideId}（輸入 evidence 看目前有哪些）`, 't-err');
      return;
    }
    if (!value) {
      enterCase(side);
      return;
    }
    answeringSide = side.id;
    const response = await act({ type: 'side', sideId: side.id, value });
    answeringSide = null;
    if (!response.ok) {
      term.print(response.message, 't-err');
      return;
    }
    const { status, message } = response.result || {};
    if (status === 'correct') {
      term.print(`✔ ${message || '取得證據。'}`, 't-ok');
      leaveMode(true);
    } else if (status === 'wrong') {
      term.print(`✖ ${message || '對不上。'}`, 't-err');
      accessDenied(ui.termPane);
    } else if (status === 'waiting') {
      term.print(message || '已送出，等待對方確認。', 't-warn');
    } else {
      term.print(message || '已送出。', 't-dim');
      if (status === 'stale') leaveMode(true);
    }
  }

  async function runAnswer(value) {
    if (mode.type === 'lock') return submitStep(value);
    if (mode.type === 'case') return submitSide(mode.sideId, value);
    return null;
  }

  async function radio() {
    const view = getView();
    const selected = selectedParallelStep(view);
    const payload = { type: 'radio' };
    // The server can use the selected question to choose a targeted hint.
    // Keep the field out of ordinary chapters for backwards compatibility.
    if (mode.type === 'case') payload.target = mode.sideId;
    else if (parallelSteps(view) && selected) payload.target = selected.id;
    const response = await act(payload);
    if (!response.ok) {
      term.print(response.message, 't-err');
      return;
    }
    const { status, message } = response.result || {};
    if (status === 'hint' || status === 'idle') ui.expectReply();
    if (status === 'cooldown') term.print(message || '老許的對講機還在充電。', 't-warn');
    else term.print(message || '已呼叫 CH-3，等老許回話。', 't-dim');
  }

  // Only an offer whose text the player has seen, in COMMS or on the exit
  // screen, which prints the whole message itself.
  function offerOnScreen() {
    const view = getView();
    if (!view || !view.temptation) return null;
    if (view.phase === 'final' && ui.offerShownOnExit(view.temptation.id)) return view.temptation;
    return ui.visibleTemptation();
  }

  async function temptation(choice) {
    const offer = offerOnScreen();
    if (!offer) {
      term.print('目前沒有需要回應的私訊。', 't-dim');
      return;
    }
    const response = await act({ type: 'temptation', id: offer.id, choice });
    if (!response.ok) term.print(response.message, 't-err');
    else term.print(response.result.message || (choice === 'accept' ? '你回覆了 ECHO：照做。' : '你拒絕了 ECHO。'), 't-dim');
  }

  async function choose(arg) {
    const view = getView();
    if (!view || view.phase !== 'final' || !view.final) {
      term.print('choose: 還沒到最後的撤離程序。', 't-err');
      return;
    }
    const wanted = String(arg || '').trim().toUpperCase();
    const option = view.final.options.find(o => String(o.id).toUpperCase() === wanted);
    if (!option) {
      term.print(`choose: 請輸入 ${view.final.options.map(o => o.id).join(' / ')}`, 't-err');
      return;
    }
    if (option.available === false) {
      term.print(`choose: ${option.id} 現在不能選：${option.reason || '條件不足'}`, 't-err');
      return;
    }
    const response = await act({ type: 'final', choice: option.id });
    if (!response.ok) term.print(response.message, 't-err');
    else if (response.result.status === 'unavailable') term.print(`choose: ${response.result.message || '條件不足'}`, 't-err');
    else term.print(response.result.message || `已送出：${option.id}。等待對方。`, 't-warn');
  }

  async function mirrorRecovery(arg) {
    const recovery = getView()?.mirrorRecovery;
    if (!recovery || recovery.status === 'hidden') {
      // The same words whatever A decided in private.
      term.print(role() === 'B' && getView()?.chapter?.number >= 4
        ? '紙本鏡像核對要由 A 端先提出，目前還沒有收到請求。'
        : '目前沒有紙本鏡像要核對。', 't-dim');
      return;
    }
    if (recovery.status === 'restored') {
      term.print('紙本核對完成，A 端可以讀本機鏡像了。', 't-ok');
      return;
    }
    const value = String(arg || '').trim();
    if (!value) {
      if (recovery.canRequest) term.print('先讀 /private/mirror_check_a.txt，跟對方的 B 聯對過，再輸入 mirror <完整核對碼>。', 't-hint');
      else if (recovery.canConfirm) term.print('A 提出了紙本核對。先讀 /private/mirror_check_b.txt，再輸入 mirror <完整核對碼>。不同意就輸入 mirror decline。', 't-hint');
      else term.print('已提出核對，等待 B 確認。要取消就輸入 mirror cancel。', 't-warn');
      return;
    }
    const word = value.toLowerCase();
    if (recovery.canCancel && word !== 'cancel') {
      term.print('核對請求已送出，等待 B 確認。要取消就輸入 mirror cancel。', 't-warn');
      return;
    }
    if ((word === 'cancel' && !recovery.canCancel) || (word === 'decline' && !recovery.canConfirm)) {
      term.print('這端現在不能這樣做。', 't-warn');
      return;
    }
    let mode;
    if (word === 'cancel') mode = 'cancel';
    else if (word === 'decline') mode = 'decline';
    else mode = recovery.canRequest ? 'request' : 'confirm';
    const response = await act({ type: 'restoreMirror', mode, code: value, requestId: recovery.requestId });
    if (!response.ok) term.print(response.message || '鏡像核對沒有送出。', 't-err');
    else {
      const status = response.result?.status;
      term.print(response.result?.message || '已送出。', ['invalid', 'stale', 'unavailable'].includes(status) ? 't-warn' : 't-ok');
    }
  }

  async function routeDecision(arg) {
    const view = getView();
    const pending = view && view.phase === 'final' && view.final && view.final.pendingRoute;
    if (!pending) {
      term.print('route: 目前沒有等待回覆的出口請求。', 't-dim');
      return;
    }
    const decision = String(arg || '').trim().toLowerCase();
    const mine = pending.initiator === role();
    if (!['allow', 'block', 'withdraw'].includes(decision)) {
      term.print(`route: 請輸入 ${mine ? 'withdraw（撤回）' : 'allow（允許）或 block（攔截）'}。`, 't-err');
      return;
    }
    if (mine && decision !== 'withdraw') {
      term.print('route: 這是你提出的請求，要等對方回覆。', 't-err');
      return;
    }
    if (!mine && decision === 'withdraw') {
      term.print('route: 只有提出請求的人可以撤回。', 't-err');
      return;
    }
    const response = await act({ type: 'finalRoute', decision, requestId: pending.requestId });
    if (!response.ok) {
      term.print(response.message || response.result?.message || '出口請求回覆失敗，請再試一次。', 't-err');
      return;
    }
    const status = response.result?.status;
    if (status === 'ending') term.print(response.result.message || '出口路徑已啟用。', 't-ok');
    else term.print(response.result?.message || (decision === 'allow'
      ? '已允許出口路徑。'
      : decision === 'block' ? '已攔截出口路徑，返回出口選擇。' : '已撤回出口請求。'), 't-warn');
  }

  async function say(text) {
    if (!text) {
      term.print('say: 要說什麼？例如 say 你那邊看到什麼？', 't-err');
      return;
    }
    const response = await ui.sendChat(text);
    if (!response.ok) term.print(`say: ${response.message}`, 't-err');
    else term.print('（已透過對講機送出）', 't-dim');
  }

  // ------------------------------------------------------------ informational commands
  function help() {
    const view = getView();
    const seal = currentSealPath(view, fs);
    const rows = [
      ['ls [路徑]', '列出資料夾內容'],
      ['cd <資料夾>', '切換資料夾（cd .. 回上一層）'],
      ['cat <檔案>', ui.isPhone() ? '開啟檔案，也可以到 [FILES] 點選' : '開啟檔案，也可以直接點左邊的檔案'],
      ['tree', '顯示完整目錄'],
      ['unlock [答案]', '解目前的封條；不加答案會顯示題目'],
      ['switch <開關> / reset', '操作或重置配電盤'],
      ['submit <s1> <答案>', '回報支線調查（證據）'],
      ['radio', '用 CH-3 呼叫警衛老許（提示）'],
      ['say <訊息>', '透過對講機跟對方說話'],
      ['accept / refuse', '回應 ECHO 的私訊'],
      ['choose <選項>', '最後的撤離選擇'],
      ['route <回覆>', '出口請求：allow 允許、block 攔截、withdraw 撤回'],
      ['mirror [核對碼]', '紙本鏡像核對；cancel 取消、decline 拒絕'],
      ['evidence', '已取得的證據'],
      ['status / whoami', '目前進度、你的身分'],
      ['history / clear', '指令紀錄、清除畫面'],
      ['sound on|off', '音效開關']
    ];
    const box = el('div', { class: 'help-block' });
    box.append(el('div', { class: 'help-title', text: '── 指令一覽 ─────────────' }));
    for (const [cmd, desc] of rows) {
      box.append(el('div', { class: 'help-row' }, el('span', { class: 'help-cmd', text: cmd }), el('span', { text: desc })));
    }
    box.append(el('div', { class: 't-dim', text: 'Tab 自動補完路徑 · ↑↓ 叫出上一個指令 · Esc 離開封條 · Alt+1/2/3 切換面板' }));
    if (seal) box.append(el('div', { class: 't-hint', text: `目前的封條：cat ${seal}` }));
    term.append(box);
  }

  function ls(arg) {
    const path = arg ? fs.resolve(cwd, arg) : cwd;
    if (!fs.isDir(path)) {
      const file = resolveFile(arg);
      if (file) term.print(file.path);
      else term.print(`ls: ${arg}: 沒有這個資料夾`, 't-err');
      return;
    }
    const { dirs, files } = fs.list(path);
    if (!dirs.length && !files.length) {
      term.print('（空的）', 't-dim');
      return;
    }
    const grid = el('div', { class: 'ls-grid' });
    for (const dir of dirs) {
      grid.append(el('button', {
        type: 'button',
        class: 'ls-item ls-dir',
        text: `${basename(dir)}/`,
        title: DIR_LABEL[dir] || '',
        onclick: () => term.typeCommand(`cd ${dir}`)
      }));
    }
    for (const file of files) {
      const name = basename(file.path);
      grid.append(el('button', {
        type: 'button',
        class: `ls-item ${file.locked ? 'ls-locked' : ''} ${file.isNew ? 'ls-new' : ''}`,
        text: file.locked ? `░ ${name}` : `${file.isNew ? '* ' : ''}${name}`,
        disabled: file.locked ? true : null,
        onclick: () => term.typeCommand(`cat ${file.path}`)
      }));
    }
    term.append(grid);
  }

  // Compact ls-style grid of new files (clickable, like ls output).
  function printNewFiles(paths) {
    const files = paths.map(path => fs.getFile(path)).filter(Boolean);
    if (!files.length) return;
    term.print(`新檔案 ×${files.length}：`, 't-hint');
    const key = files.filter(file => isKeyFile(file.path));
    const others = files.filter(file => !isKeyFile(file.path));
    for (const [group, label] of [[key, '封條和你這端的資料'], [others, '其他檔案']]) {
      if (!group.length) continue;
      const isKey = group === key;
      if (key.length && others.length) term.print(label, isKey ? 't-hint' : 't-dim');
      const grid = el('div', { class: 'ls-grid ls-new-files' });
      for (const file of group) {
        grid.append(el('button', {
          type: 'button',
          class: `ls-item ls-new ${isKey ? 'ls-key' : 'ls-everyday'}`,
          text: file.path,
          onclick: () => term.typeCommand(`cat ${file.path}`)
        }));
      }
      term.append(grid);
    }
  }

  // Both terminals see what a side case proved, whoever solved it.
  function printEvidence(id) {
    const item = (getView()?.evidence?.items || []).find(entry => entry.id === id);
    if (!item) return;
    term.print(`◆ 取得證據：${item.title}`, 't-warn');
    term.print(`  ${item.summary}`);
  }

  function tree() {
    const lines = ['/'];
    const walk = (dir, prefix) => {
      const { dirs, files } = fs.list(dir);
      const entries = [...dirs.map(d => ({ dir: d })), ...files.map(f => ({ file: f }))];
      entries.forEach((entry, i) => {
        const last = i === entries.length - 1;
        const branch = last ? '└── ' : '├── ';
        if (entry.dir) {
          lines.push(`${prefix}${branch}${basename(entry.dir)}/`);
          walk(entry.dir, prefix + (last ? '    ' : '│   '));
        } else {
          const f = entry.file;
          lines.push(`${prefix}${branch}${basename(f.path)}${f.locked ? '  [鎖定]' : ''}${f.isNew ? '  *' : ''}`);
        }
      });
    };
    walk('/', '');
    term.append(el('pre', { class: 't-pre', text: lines.join('\n') }));
  }

  function cd(arg) {
    const path = fs.resolve(cwd, arg || '/');
    if (!fs.isDir(path)) {
      term.print(`cd: ${arg}: 沒有這個資料夾`, 't-err');
      return;
    }
    cwd = path;
    refreshPrompt();
  }

  function whoami() {
    const view = getView();
    const me = (view && view.me) || {};
    const name = me.name ? `（${me.name}）` : '（身分尚未確認）';
    term.print(`受試者 ${me.role || '?'}${name} · 觀測室 ${me.role || '?'} · ${me.role || '?'}@orpheus`);
  }

  function status() {
    const view = getView();
    if (!view) return;
    const chapters = view.chapters || [];
    const blocks = chapters.map(c => (c.state === 'done' ? '■' : c.state === 'active' ? '▣' : '□')).join('');
    const remaining = view.power ? (view.power.depleted ? 0 : view.power.endsAt - now()) : 0;
    const seal = currentSealPath(view, fs);
    const lines = [];
    lines.push(`身分    受試者 ${view.me.role}${view.me.name ? ` · ${view.me.name}` : ''}`);
    if (view.chapter) {
      const chapter = view.chapter.id === 'final' ? `EXIT ${view.chapter.title}` : `CH${view.chapter.number} ${view.chapter.title || ''} ${view.chapter.subtitle || ''}`;
      lines.push(`章節    ${chapter}  ${blocks}`);
    }
    if (view.step) {
      lines.push(`封條    ${view.step.title || view.step.id}${view.step.mode === 'joint' ? '（兩端共同）' : ''}`);
      if (seal) lines.push(`        cat ${seal}`);
    }
    lines.push(`電力    ${view.power && view.power.depleted ? '備援耗盡（ECHO 供電中）' : formatClock(remaining)}`);
    lines.push(`證據    ${view.evidence ? view.evidence.count : 0}/${view.evidence ? view.evidence.total : 4}`);
    lines.push(`對方    ${view.partner && view.partner.present ? '已連線' : '未連線'}${view.partner && view.partner.name ? ` · ${view.partner.name}` : ''}`);
    if (offerOnScreen()) lines.push('私訊    ECHO 在等你的回覆（accept / refuse）');
    term.append(el('pre', { class: 't-pre', text: lines.join('\n') }));
  }

  function evidence() {
    const view = getView();
    const ev = view && view.evidence;
    term.print(`證據 ${ev ? ev.count : 0}/${ev ? ev.total : 4}`, 't-head');
    for (const item of (ev && ev.items) || []) {
      term.print(`◆ ${item.title}`, 't-warn');
      if (item.summary) term.print(`  ${item.summary}`);
    }
    const open = ((view && view.sides) || []).filter(side => !side.solved);
    if (open.length) {
      term.print('還可以查的疑點（點一下打開筆記）：', 't-hint');
      for (const side of open) {
        const label = `${String(side.id).toUpperCase()} · ${side.title || ''}`;
        if (side.caseFile) {
          term.append(el('button', {
            type: 'button', class: 'btn evidence-case', text: `[ ${label} ]`,
            onclick: () => term.typeCommand(`cat ${side.caseFile}`)
          }));
        } else term.print(label, 't-dim');
      }
    }
  }

  function historyCmd() {
    term.history.forEach((line, i) => term.print(`${String(i + 1).padStart(4)}  ${line}`, 't-dim'));
  }

  function soundCmd(arg) {
    const value = String(arg || '').toLowerCase();
    if (value === 'on' || value === 'off') {
      sound.setEnabled(value === 'on');
      term.print(`音效：${value === 'on' ? '開' : '關'}`);
    } else {
      term.print(`音效目前${sound.enabled ? '開啟' : '關閉'}。用 sound on 或 sound off 切換。`);
    }
  }

  // ------------------------------------------------------------ dispatch
  async function run(line) {
    const trimmed = line.trim();
    if (!trimmed) return;
    const [rawCmd, ...rest] = trimmed.split(/\s+/);
    const cmd = rawCmd.normalize('NFKC').toLowerCase();
    const argText = trimmed.slice(rawCmd.length).trim();

    // In a seal/case prompt, anything that isn't a command is an answer.
    if (mode.type === 'lock' && getView()?.step?.switchboard && ['aux', 'core', 'emergency'].includes(cmd) && !rest.length) {
      await operateSwitch(cmd.toUpperCase()); // naming one switch means operating it
      return;
    }
    if (mode.type !== 'shell' && !COMMANDS.includes(cmd)) {
      if (['exit', 'quit', 'q'].includes(cmd)) {
        leaveMode();
        return;
      }
      await runAnswer(trimmed);
      return;
    }

    switch (cmd) {
      case 'help': help(); break;
      case 'ls': ls(rest[0]); break;
      case 'cd': cd(rest[0]); break;
      case 'cat':
      case 'open': await openPath(argText); break;
      case 'tree': tree(); break;
      case 'pwd': term.print(cwd); break;
      case 'clear': term.clear(); break;
      case 'unlock':
        if (argText) await submitStep(argText);
        else enterSeal();
        break;
      case 'switch': await operateSwitch(rest[0] || ''); break;
      case 'reset': await resetSwitchboard(); break;
      case 'submit':
        if (!rest[0]) term.print('submit: 格式是 submit s2 答案', 't-err');
        else await submitSide(rest[0], trimmed.split(/\s+/).slice(2).join(' '));
        break;
      case 'radio': await radio(); break;
      case 'accept': await temptation('accept'); break;
      case 'refuse': await temptation('refuse'); break;
      case 'choose': await choose(rest[0]); break;
      case 'route': await routeDecision(rest[0]); break;
      case 'mirror': await mirrorRecovery(argText); break;
      case 'status': status(); break;
      case 'whoami': whoami(); break;
      case 'evidence': evidence(); break;
      case 'say': await say(argText); break;
      case 'sound': soundCmd(rest[0]); break;
      case 'history': historyCmd(); break;
      default:
        term.print(`bash: ${rawCmd}: command not found（${getView()?.step ? '要回答封條，按下面的 [ 打開 ]；要跟對方說話，用 COMMS；' : ''}看指令，輸入 help）`, 't-err');
    }
  }

  function complete(value) {
    const match = value.match(/^(\s*)(\S*)(\s+)?(.*)$/);
    if (!match) return null;
    const [, lead, first, space, restText] = match;
    if (!space) {
      if (mode.type !== 'shell') return null;
      const options = COMMANDS.filter(c => c.startsWith(first.toLowerCase()));
      if (!options.length) return null;
      if (options.length === 1) return { line: `${lead}${options[0]} ` };
      return { line: lead + commonPrefix(options), candidates: options };
    }
    if (!['cat', 'open', 'cd', 'ls'].includes(first.toLowerCase())) return null;
    let options = fs.complete(cwd, restText);
    if (first.toLowerCase() === 'cd') options = options.filter(o => o.endsWith('/'));
    if (!options.length) return null;
    const base = `${lead}${first} `;
    if (options.length === 1) return { line: base + options[0] };
    return { line: base + commonPrefix(options), candidates: options.map(o => basename(o.replace(/\/$/, '')) + (o.endsWith('/') ? '/' : '')) };
  }

  function commonPrefix(list) {
    let prefix = list[0];
    for (const item of list) {
      while (!item.toLowerCase().startsWith(prefix.toLowerCase())) prefix = prefix.slice(0, -1);
    }
    return prefix;
  }

  // This terminal answered a two-person question first, so its last line still
  // says "waiting". Close the loop when the partner confirms.
  let waitingOn = null;
  function announcePartnerSolve(view) {
    const step = view.step;
    if (waitingOn && (!step || step.id !== waitingOn.id)) {
      term.print(`✔ 對方也確認了：${waitingOn.title}。`, 't-ok');
      waitingOn = null;
    } else if (waitingOn && !step.switchboard && !(step.joint && step.joint.mine)) {
      term.print('⚠ 你先前送出的答案已清除（兩端選得不一樣，或授權被撤回）。跟對方講好，再送一次。', 't-warn');
    }
    if (step && step.joint && step.joint.mine) waitingOn = { id: step.id, title: step.title || '' };
    else waitingOn = null;
  }

  // Same for the breaker panel: whoever acted first is told how it ended, in
  // the server's words. Our own action already printed its result.
  let lastBoard = null;
  let boardBusy = false;
  function announceBoard(view) {
    const board = (view.step && view.step.switchboard) || null;
    const last = lastBoard;
    lastBoard = board;
    if (!last || !board || boardBusy || !(last.mine || last.resetMine)) return;
    const { outcome } = board;
    if (!outcome || (last.outcome && last.outcome.id === outcome.id)) return;
    term.print(`${outcome.ok ? '✔' : '⚠'} ${outcome.text}`, outcome.ok ? 't-ok' : 't-warn');
  }

  // The step changed under us (partner solved it): leave a stale seal prompt.
  function syncWithView(view, { preserveLiveInput = false } = {}) {
    const steps = parallelSteps(view);
    renderNow(view);
    for (const step of steps || []) stepTitles.set(step.id, step.title || step.id);
    if (submitting) {
      pendingParallelSyncView = view;
      return;
    }
    resendOpens(view);
    announcePartnerSolve(view);
    announceBoard(view);
    if (mode.type === 'lock' && steps && view.chapter && view.chapter.number === mode.number) {
      const oldId = mode.stepId;
      const hadDraft = Boolean(inputValue().trim()) || parallelDrafts.has(oldId);
      beginParallelDraftScope(view, { preserveInput: preserveLiveInput });
      const signature = JSON.stringify(steps.map(step => `${step.id}:${step.joint?.mine ? 1 : 0}:${step.joint?.partner ? 1 : 0}`));
      const selected = steps.find(step => step.id === mode.stepId);
      if (!selected) {
        if (view.step) {
          const nextStep = view.step || steps[0];
          const live = inputValue();
          const keepLive = preserveLiveInput && live.trim();
          parallelDrafts.delete(oldId);
          if (!keepLive) setInputValue('');
          else parallelDrafts.set(nextStep.id, live);
          mode.stepId = nextStep.id;
          mode.number = view.chapter ? view.chapter.number : mode.number;
          parallelSignature = signature;
          if (!submitting) {
            const draftNotice = keepLive
              ? '你剛打的草稿已保留'
              : hadDraft
              ? '未送出的舊草稿已清除，避免誤送'
              : '輸入列已清空';
            term.print(`對方解開「${stepTitles.get(oldId) || '這一題'}」了。${draftNotice}。換這題：${nextStep.title || nextStep.id}。`, 't-ok');
            showParallelBlock(view, nextStep);
            if (!keepLive) restoreParallelDraft(nextStep.id);
          }
        } else {
          leaveMode(true);
        }
      } else if (signature !== parallelSignature && !submitting) {
        // A different item may have been solved remotely. Repaint the status
        // and selector, but keep this terminal's selected item and input.
        parallelSignature = signature;
        showParallelBlock(view, selected);
        term.print(`對方解開另一題了。你還在解：${selected.title || selected.id}。`, 't-hint');
      }
    } else if (mode.type === 'lock' && (!view.step || view.step.id !== mode.stepId)) {
      const sameChapter = view.step && view.chapter && view.chapter.number === mode.number;
      // A half-typed answer belongs to the question that just closed. A
      // command (say, cat…) is still good, so it stays.
      const draft = inputValue().trim();
      if (!submitting && draft && !COMMANDS.includes(draft.split(/\s+/)[0].toLowerCase())) {
        setInputValue('');
        term.print(`對方剛解開這一題，你還沒送出的「${draft}」已清掉。`, 't-hint');
      }
      if (sameChapter) {
        if (parallelDraftChapter !== null) {
          clearParallelDrafts();
          setInputValue('');
        }
        mode.stepId = view.step.id;
        if (!submitting) {
          term.print(`對方解開了這一題。同一道封條還有下一題：${view.step.title || ''}`, 't-ok');
          term.append(stepBlock(view));
        }
      } else {
        leaveMode(true);
      }
    }
    if (mode.type === 'case') {
      const side = (view.sides || []).find(s => s.id === mode.sideId);
      if (!side || side.solved) {
        leaveMode(true);
        const draft = inputValue().trim();
        if (draft && !COMMANDS.includes(draft.split(/\s+/)[0].toLowerCase())) setInputValue('');
        if (!submitting && side && answeringSide !== side.id) term.print(`支線 ${String(side.id).toUpperCase()} 已由對方解開，離開輸入模式。`, 't-ok');
      }
    }
    if (switchboardMount) {
      if (view.step && view.step.switchboard) renderSwitchboard(view.step.switchboard);
      else {
        const hadFocus = switchboardMount.contains(document.activeElement);
        switchboardMount.replaceChildren();
        switchboardMount = null;
        if (hadFocus) term.focus();
      }
    }
    refreshPrompt();
  }

  refreshPrompt();

  return {
    run,
    complete,
    escape: () => leaveMode(),
    syncWithView,
    openPath,
    enterSeal,
    printNewFiles,
    printEvidence,
    printExitHelp,
    get cwd() {
      return cwd;
    },
    get mode() {
      return mode.type;
    }
  };
}
