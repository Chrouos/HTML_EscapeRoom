// Command interpreter for the terminal (§6 Interaction).
// Owns the working directory and the input mode: normal shell, a seal
// prompt (UNLOCK 01 ›) or a side case prompt (CASE S2 ›).
import { el, pad2, formatClock, now } from './util.js';
import { basename, DIR_LABEL } from './fs.js';
import { scramble, typewrite, accessDenied } from './fx.js';
import { sound } from './sound.js';

const COMMANDS = [
  'help', 'ls', 'cd', 'cat', 'open', 'tree', 'pwd', 'clear', 'unlock', 'submit', 'radio',
  'accept', 'refuse', 'choose', 'status', 'whoami', 'evidence', 'say', 'sound', 'history'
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
  const openedLocally = new Set();

  function role() {
    const view = getView();
    return (view && view.me && view.me.role) || 'X';
  }

  function refreshPrompt() {
    if (mode.type === 'lock') term.setPrompt(`UNLOCK ${pad2(mode.number)} ›`, 'lock');
    else if (mode.type === 'case') term.setPrompt(`CASE ${String(mode.sideId).toUpperCase()} ›`, 'case');
    else term.setPrompt(`${role()}@orpheus:${cwd}$`, 'shell');
  }

  function leaveMode(silent = false) {
    if (mode.type === 'shell') return false;
    mode = { type: 'shell' };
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
      button.addEventListener('click', () => {
        if (player.paused) {
          player.play().catch(() => term.print('音訊無法播放。', 't-err'));
          button.textContent = '[ ■ 停止 ]';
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

    const text = file.body || '';
    if (firstOpen) {
      openedLocally.add(file.id);
      act({ type: 'open', fileId: file.id }, { quiet: true });
      await scramble(body, text, { duration: Math.min(900, 380 + text.length * 0.6) });
    } else {
      await typewrite(body, text, { speed: Math.max(0.5, Math.min(4, 700 / Math.max(1, text.length))) });
    }
    term.scrollToEnd();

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
  function stepBlock(view) {
    const step = view.step;
    const number = view.chapter ? view.chapter.number : 0;
    const block = el('div', { class: 'seal-block' });
    block.append(el('div', { class: 'seal-title', text: `封條 ${pad2(number)} · ${step.title || ''}` }));
    if (step.prompt) block.append(el('div', { class: 'seal-prompt', text: step.prompt }));
    if (step.format) block.append(el('div', { class: 'seal-format', text: step.format }));
    if (step.mode === 'joint') {
      const joint = step.joint || {};
      let status = '這一道需要兩端都送出相同的答案。';
      if (joint.mine && !joint.partner) status = '你已送出，等待對方覆核。';
      if (!joint.mine && joint.partner) status = '對方已送出，等待你的覆核。';
      block.append(el('div', { class: 'seal-joint', text: status }));
    }
    if (step.kind === 'choice' && Array.isArray(step.choices)) {
      const row = el('div', { class: 'seal-choices' });
      for (const choice of step.choices) {
        row.append(el('button', {
          type: 'button',
          class: 'btn',
          text: `[ ${choice} ]`,
          onclick: () => runAnswer(choice)
        }));
      }
      block.append(row);
    }
    block.append(el('div', { class: 'seal-help', text: step.kind === 'choice'
      ? '點選上面的選項，或輸入選項名稱後按 Enter。Esc 離開。'
      : '輸入答案後按 Enter。Esc 離開封條模式。' }));
    return block;
  }

  function enterSeal() {
    const view = getView();
    if (!view || !view.step) {
      term.print('目前沒有待解的封條。', 't-dim');
      return;
    }
    mode = { type: 'lock', stepId: view.step.id, number: view.chapter ? view.chapter.number : 0 };
    term.append(stepBlock(view));
    refreshPrompt();
    term.focus();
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
    block.append(el('div', { class: 'seal-help', text: '輸入答案後按 Enter。Esc 離開。' }));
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
  async function submitStep(value) {
    const view = getView();
    if (!view || !view.step) {
      term.print('目前沒有待解的封條。', 't-dim');
      leaveMode(true);
      return;
    }
    const before = view.step.id;
    const chapterBefore = view.chapter ? view.chapter.number : null;
    submitting = true;
    const response = await act({ type: 'submit', stepId: before, value });
    submitting = false;
    if (!response.ok) {
      term.print(response.message, 't-err');
      return;
    }
    const { status, message } = response.result || {};
    const next = getView();
    if (status === 'correct') {
      term.print(`✔ ${message || '封條解除。'}`, 't-ok');
      const nextSeal = currentSealPath(next, fs);
      const sameSeal = next && next.step && next.chapter && next.chapter.number === chapterBefore;
      if (sameSeal) {
        // The next question lives behind the same seal: show it right away.
        term.print(`同一道封條還有下一題：${next.step.title || ''}`, 't-hint');
        if (mode.type === 'lock') enterSeal();
        else term.append(stepBlock(next));
      } else {
        leaveMode(true);
        if (next && next.step && nextSeal) term.print(`下一道封條：cat ${nextSeal}`, 't-hint');
      }
    } else if (status === 'wrong') {
      term.print(`✖ ${message || '答案不符。'}`, 't-err');
      accessDenied(ui.termPane);
    } else if (status === 'waiting') {
      term.print(message || '已送出。對方也要在自己的終端輸入同一個答案。', 't-warn');
    } else if (status === 'mismatch') {
      term.print(message || '兩端的選擇不一致，請重新討論後再送出。', 't-err');
      sound.buzz();
    } else if (status === 'stale') {
      term.print(message || '這一道已經被解開了。', 't-dim');
      leaveMode(true);
    } else if (status === 'invalid') {
      term.print(`✖ ${message || '請輸入畫面上的選項。'}`, 't-err');
    } else {
      term.print(message || '已送出。', 't-dim');
    }
  }

  async function submitSide(sideId, value) {
    const view = getView();
    const side = ((view && view.sides) || []).find(s => String(s.id).toLowerCase() === String(sideId).toLowerCase());
    if (!side) {
      term.print(`submit: 找不到支線 ${sideId}（evidence 可以看已開啟的支線）`, 't-err');
      return;
    }
    if (!value) {
      enterCase(side);
      return;
    }
    const response = await act({ type: 'side', sideId: side.id, value });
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
    const response = await act({ type: 'radio' });
    if (!response.ok) {
      term.print(response.message, 't-err');
      return;
    }
    const { status, message } = response.result || {};
    if (status === 'cooldown') term.print(message || '老許的對講機還在冷卻。', 't-warn');
    else term.print(message || '已呼叫 CH-3，等老許回話。', 't-dim');
  }

  async function temptation(choice) {
    const view = getView();
    if (!view || !view.temptation) {
      term.print('目前沒有需要回應的私訊。', 't-dim');
      return;
    }
    const response = await act({ type: 'temptation', id: view.temptation.id, choice });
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
      term.print(`choose: ${option.id} 目前無法選擇：${option.reason || '條件不足'}`, 't-err');
      return;
    }
    const response = await act({ type: 'final', choice: option.id });
    if (!response.ok) term.print(response.message, 't-err');
    else if (response.result.status === 'unavailable') term.print(`choose: ${response.result.message || '條件不足'}`, 't-err');
    else term.print(response.result.message || `已送出：${option.id}。等待對方。`, 't-warn');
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
      ['cat <檔案>', '開啟檔案，也可以直接點左邊的檔案'],
      ['tree', '顯示完整目錄'],
      ['unlock [答案]', '解目前的封條；不加答案會顯示題目'],
      ['submit <s1> <答案>', '回報支線調查（證據）'],
      ['radio', '用 CH-3 呼叫警衛老許（提示）'],
      ['say <訊息>', '透過對講機跟對方說話'],
      ['accept / refuse', '回應 ECHO 的私訊'],
      ['choose <選項>', '最後的撤離選擇'],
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
    const grid = el('div', { class: 'ls-grid ls-new-files' });
    for (const file of files) {
      grid.append(el('button', {
        type: 'button',
        class: 'ls-item ls-new',
        text: file.path,
        onclick: () => term.typeCommand(`cat ${file.path}`)
      }));
    }
    term.append(grid);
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
    if (view.chapter) lines.push(`章節    CH${view.chapter.number} ${view.chapter.title || ''} ${view.chapter.subtitle || ''}  ${blocks}`);
    if (view.step) {
      lines.push(`封條    ${view.step.title || view.step.id}${view.step.mode === 'joint' ? '（兩端共同）' : ''}`);
      if (seal) lines.push(`        cat ${seal}`);
    }
    lines.push(`電力    ${view.power && view.power.depleted ? '備援耗盡（ECHO 供電中）' : formatClock(remaining)}`);
    lines.push(`證據    ${view.evidence ? view.evidence.count : 0}/${view.evidence ? view.evidence.total : 4}`);
    lines.push(`對方    ${view.partner && view.partner.present ? '已連線' : '未連線'}${view.partner && view.partner.name ? ` · ${view.partner.name}` : ''}`);
    if (view.temptation) lines.push('私訊    ECHO 在等你的回覆（accept / refuse）');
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
      term.print('進行中的支線：', 't-dim');
      for (const side of open) {
        term.print(`  ${String(side.id).toUpperCase()} ${side.title || ''}${side.caseFile ? ` · cat ${side.caseFile}` : ''}`, 't-dim');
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
    const cmd = rawCmd.toLowerCase();
    const argText = trimmed.slice(rawCmd.length).trim();

    // In a seal/case prompt, anything that isn't a command is an answer.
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
      case 'submit':
        if (!rest[0]) term.print('submit: 格式是 submit s2 答案', 't-err');
        else await submitSide(rest[0], trimmed.split(/\s+/).slice(2).join(' '));
        break;
      case 'radio': await radio(); break;
      case 'accept': await temptation('accept'); break;
      case 'refuse': await temptation('refuse'); break;
      case 'choose': await choose(rest[0]); break;
      case 'status': status(); break;
      case 'whoami': whoami(); break;
      case 'evidence': evidence(); break;
      case 'say': await say(argText); break;
      case 'sound': soundCmd(rest[0]); break;
      case 'history': historyCmd(); break;
      default:
        term.print(`bash: ${rawCmd}: command not found（輸入 help 查看指令）`, 't-err');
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

  // The step changed under us (partner solved it): leave a stale seal prompt.
  function syncWithView(view) {
    if (mode.type === 'lock' && (!view.step || view.step.id !== mode.stepId)) {
      const sameChapter = view.step && view.chapter && view.chapter.number === mode.number;
      if (sameChapter) {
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
      if (!side || side.solved) leaveMode(true);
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
    get cwd() {
      return cwd;
    },
    get mode() {
      return mode.type;
    }
  };
}
