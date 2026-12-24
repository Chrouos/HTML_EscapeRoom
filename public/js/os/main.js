// Room page entry point: keeps the view in sync with the server and hands
// each part of it to the pane that draws it.
import { el, store, onceKey, syncClock, now, pad2 } from './util.js';
import { createApi } from './api.js';
import { createLive } from './live.js';
import { createFs } from './fs.js';
import { createTerminal } from './terminal.js';
import { createShell, currentSealPath } from './shell.js';
import { createTree } from './tree.js';
import { createComms } from './comms.js';
import { createStatusBar } from './statusbar.js';
import { createWaiting, createFinal, playEnding } from './screens.js';
import { queue, bootSequence, chapterCard, accessGranted, powerOnCinematic, crtPowerOn } from './fx.js';
import { startNoise } from './crt.js';
import { sound } from './sound.js';
import { startLogin } from './login.js';

const body = document.body;
const code = body.dataset.code;
const needsJoin = body.dataset.needsJoin === 'true';

startNoise();

if (needsJoin) {
  startLogin();
} else {
  startRoom();
}

function startRoom() {
  const $ = id => document.getElementById(id);
  const api = createApi(code);
  const fs = createFs();
  const mobileQuery = window.matchMedia('(max-width: 1099px)');

  let view = null;
  let initial = true;
  let osShown = false;
  let endingStarted = false;
  let nextTimer = null;
  let lowPowerWarned = false;
  let outWarned = false;
  let role = body.dataset.role || null;
  const flag = name => onceKey(code, role, name);

  // ------------------------------------------------------------ panes (mobile tabs)
  const os = $('os');
  const tabs = [...document.querySelectorAll('.os-tab')];
  const panes = { files: $('pane-files'), term: $('pane-term'), comms: $('pane-comms') };

  function setPane(name, { focus = false } = {}) {
    os.dataset.pane = name;
    tabs.forEach(tab => {
      const active = tab.dataset.pane === name;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) tab.querySelector('.tab-badge').textContent = '';
      if (active) tab.classList.remove('has-unread');
    });
    if (name === 'comms') comms.reveal();
    if (name === 'term') term.scrollToEnd();
    if (focus) focusPane(name);
  }

  function focusPane(name) {
    if (name === 'files') tree.focus();
    if (name === 'term') term.focus();
    if (name === 'comms') $('chat-input').focus();
  }

  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
    const active = document.activeElement;
    if (!$('final').hidden && (active === body || $('final').contains(active))) finalScreen.leave();
  });

  tabs.forEach(tab => tab.addEventListener('click', () => setPane(tab.dataset.pane, { focus: true })));

  function markUnread(pane) {
    if (!mobileQuery.matches || os.dataset.pane === pane) return;
    const tab = tabs.find(t => t.dataset.pane === pane);
    if (!tab) return;
    const badge = tab.querySelector('.tab-badge');
    const count = Number(badge.textContent || 0) + 1;
    badge.textContent = String(Math.min(count, 99));
    tab.classList.remove('has-unread');
    void tab.offsetWidth;
    tab.classList.add('has-unread');
  }

  window.addEventListener('keydown', event => {
    // event.code: on a Mac, Option+2 types a symbol instead of "2".
    const name = { Digit1: 'files', Digit2: 'term', Digit3: 'comms' }[event.code];
    if (!event.altKey || !name) return;
    event.preventDefault();
    setPane(name, { focus: true });
  });

  // ------------------------------------------------------------ actions
  async function act(payload) {
    const response = await api.act(payload);
    if (response.view) applyView(response.view);
    else if (!response.ok && (response.status === 409 || response.code === 'NETWORK')) refresh();
    return response;
  }

  // ------------------------------------------------------------ modules
  const term = createTerminal({
    out: $('term-out'),
    form: $('term-form'),
    input: $('term-input'),
    promptLabel: $('term-prompt'),
    onLine: line => shell.run(line),
    onComplete: value => shell.complete(value),
    onEscape: () => shell.escape()
  });

  if (mobileQuery.matches) $('term-input').placeholder = '輸入 help，或到 [FILES] 選檔案';

  const shell = createShell({
    term,
    fs,
    getView: () => view,
    act,
    ui: {
      termPane: panes.term,
      nowLine: $('term-now'),
      isPhone: () => mobileQuery.matches,
      selectFile: id => tree.select(id),
      sendChat: text => comms.send(text),
      visibleTemptation: () => comms.visibleTemptation(),
      offerShownOnExit: id => finalScreen.offerShown(id),
      expectReply: () => {
        comms.expectReply();
        if (mobileQuery.matches) setPane('comms'); // his answer appears there
      }
    }
  });

  const tree = createTree({
    root: $('tree'),
    fs,
    onOpenFile: file => {
      if (mobileQuery.matches) setPane('term');
      term.typeCommand(`cat ${file.path}`);
    }
  });

  const comms = createComms({
    log: $('comms-log'),
    form: $('chat-form'),
    input: $('chat-input'),
    temptBox: $('comms-tempt'),
    liveRegion: $('sr-live'),
    act,
    getView: () => view,
    storageKey: flag('comms'),
    // ECHO's offer shows only after its whisper lines were spoken: then the
    // status-bar chip lights up and the terminal says so once.
    onTemptationChange: temptation => {
      statusbar.setWhisper(Boolean(temptation));
      if (!temptation) return;
      const key = flag(`whisper-${temptation.id}`);
      if (!store.get(key, false)) {
        store.set(key, true);
        term.print('（COMMS 有一則 ECHO 私訊，只有你看得到）', 't-whisper');
        markUnread('comms');
      }
    },
    onIdle: () => {
      if (view && view.phase === 'final') finalScreen.update(view);
    },
    onNewFiles: paths => {
      // Wait for fs to hold this view's files before printing.
      setTimeout(() => shell.printNewFiles(paths), 0);
    },
    onActivity: event => {
      markUnread('comms');
      if (event.kind === 'switch-fault') sound.buzz();
      if (String(event.speaker).toUpperCase() === 'RADIO') {
        const radio = document.querySelector('.sb-radio');
        if (radio) {
          radio.classList.remove('crackle');
          void radio.offsetWidth;
          radio.classList.add('crackle');
        }
        panes.comms.classList.remove('crackle');
        void panes.comms.offsetWidth;
        panes.comms.classList.add('crackle');
      }
    }
  });

  const statusbar = createStatusBar({
    top: $('os-top'),
    bottom: $('os-status'),
    onRadio: () => {
      if (mobileQuery.matches) setPane('term');
      term.typeCommand('radio');
    },
    onHelp: () => {
      if (mobileQuery.matches) setPane('term');
      term.typeCommand('help');
    },
    onEvidence: () => {
      if (mobileQuery.matches) setPane('term');
      term.typeCommand('evidence');
    },
    onMirror: () => {
      if (mobileQuery.matches) setPane('term');
      term.typeCommand('mirror');
    },
    onExit: () => finalScreen.open(),
    onWhisper: () => {
      if (mobileQuery.matches) setPane('comms');
      const button = document.querySelector('#comms-tempt button:not([disabled])');
      if (button) {
        button.scrollIntoView({ block: 'nearest' });
        button.focus();
      } else $('chat-input').focus();
    }
  });

  const waiting = createWaiting($('waiting'));
  const finalScreen = createFinal({
    root: $('final'),
    act,
    // On a phone the screen would cover the last conversation, so it waits
    // for those lines. Desktop keeps COMMS visible beside it.
    canOpen: () => !mobileQuery.matches || (comms.backlog === 0 && !(view && view.nextEventAt)),
    onTalk: () => setPane('comms', { focus: true }),
    onClose: () => {
      if (view) statusbar.update(view, { finalHidden: finalScreen.closed });
      if (!finalScreen.closed) return;
      if (view && view.phase === 'final') shell.printExitHelp();
      if (mobileQuery.matches) setPane('term'); // no focus: it would pop up the keyboard
      else term.focus();
    }
  });

  // ------------------------------------------------------------ view sync
  function setPower(on) {
    body.classList.toggle('power-on', on);
    body.classList.toggle('power-backup', !on);
  }

  function printMotd(v) {
    const seal = currentSealPath(v, fs);
    term.print(`ORPHEUS FACILITY OS 3.8 · NODE 07 · 觀測室 ${v.me.role}`, 't-head');
    term.print('上次登入：04-17 02:14 · 工作階段 17 · 連線方式 本機終端', 't-dim');
    term.print(mobileQuery.matches ? '輸入 help 查看指令，或打開下方的 [FILES] 選檔案。跟對方說話，到 [COMMS]。' : '輸入 help 查看指令，或點選左側檔案。跟對方說話，用右側的 COMMS。', 't-hint');
    if (seal) term.print(`目前的封條：cat ${seal}`, 't-hint');
    term.print('');
  }

  function showOs(v) {
    if (osShown) return;
    osShown = true;
    os.hidden = false;
    printMotd(v);
    if (!store.get(flag('boot'), false)) {
      store.set(flag('boot'), true);
      queue.run(() => bootSequence({ role: v.me.role, revealTarget: os }));
    } else if (!initial) {
      queue.run(() => crtPowerOn(os));
    }
    if (!mobileQuery.matches) setTimeout(() => { if (!endingStarted) term.focus(); }, 50);
  }

  function solvedSides(v) {
    return new Set((v && v.sides ? v.sides : []).filter(s => s.solved).map(s => s.id));
  }

  // Questions that were open before and are not any more. In a parallel group
  // either one can close first, so comparing view.step alone is not enough.
  function closedSteps(prev, next) {
    const open = v => (v.parallelSteps && v.parallelSteps.length ? v.parallelSteps : [v.step]).filter(Boolean);
    const still = new Set(open(next).map(step => step.id));
    return open(prev).filter(step => !still.has(step.id));
  }

  function applyView(next) {
    if (!next || !next.me) return;
    if (lost) { // the server knows us again
      location.reload();
      return;
    }
    if (view && Number.isFinite(next.revision) && Number.isFinite(view.revision) && next.revision < view.revision) return;
    const prev = view;
    view = next;
    role = next.me.role || role;
    syncClock(next.serverNow);
    fs.load(next.files);
    body.classList.remove('phase-waiting', 'phase-playing', 'phase-final', 'phase-ending');
    body.classList.add(`phase-${next.phase}`);

    if (next.phase === 'waiting') {
      os.hidden = true;
      waiting.show(next);
      statusbar.update(next);
      initial = false;
      schedule(next);
      return;
    }
    waiting.hide();
    showOs(next);

    // Power state (and the cinematic when it flips during play).
    const powerOn = Boolean(next.effects && next.effects.powerOn);
    if (powerOn && !store.get(flag('powerOn'), false)) {
      store.set(flag('powerOn'), true);
      if (initial) setPower(true);
      else {
        for (const step of prev ? closedSteps(prev, next) : []) {
          queue.run(() => accessGranted({ label: `${step.title || ''} · 解除` }));
        }
        queue.run(() => powerOnCinematic(() => setPower(true)));
      }
    } else {
      setPower(powerOn);
      if (!initial && prev && prev.phase !== 'waiting') {
        for (const step of closedSteps(prev, next)) {
          queue.run(() => accessGranted({ label: `${step.title || ''} · 解除` }));
        }
      }
    }

    // A side case solved by either player.
    if (!initial && prev) {
      const before = solvedSides(prev);
      for (const side of next.sides || []) {
        if (side.solved && !before.has(side.id)) {
          queue.run(() => accessGranted({ label: `證據 +1 · ${side.title || side.id}` }));
          shell.printEvidence(side.id);
        }
      }
    }

    statusbar.update(next, { finalHidden: finalScreen.closed });
    tree.update({ seal: currentSealPath(next, fs) });
    shell.syncWithView(next);
    comms.update(next);

    // Chapter card: once per chapter per player, including chapter 1 after boot.
    if (next.phase === 'playing' && next.chapter && next.chapter.number > store.get(flag('card'), 0)) {
      store.set(flag('card'), next.chapter.number);
      const card = next.chapter;
      const seal = currentSealPath(next, fs);
      queue.run(() => chapterCard({
        number: card.number,
        title: card.title,
        subtitle: card.subtitle,
        lines: card.card || [],
        sealPath: seal
      })).then(() => {
        if (!initial && seal) term.print(`── CHAPTER ${pad2(card.number)} ${card.title || ''} · 封條：cat ${seal}`, 't-hint');
      });
    }

    if (next.phase === 'final' && mobileQuery.matches && (!prev || prev.phase !== 'final') && (comms.backlog || next.nextEventAt)) setPane('comms');
    finalScreen.update(next);
    statusbar.update(next, { finalHidden: finalScreen.closed });


    if (next.phase === 'ending' && next.ending && !endingStarted) {
      endingStarted = true;
      const seen = store.get(flag('ending'), false);
      store.set(flag('ending'), true);
      queue.run(() => playEnding($('ending'), next, { instant: seen }));
    }

    initial = false;
    schedule(next);
  }

  function schedule(v) {
    clearTimeout(nextTimer);
    if (!v.nextEventAt) return;
    const wait = Math.max(150, Math.min(60000, v.nextEventAt - (v.serverNow || now()) + 80));
    nextTimer = setTimeout(refresh, wait);
  }

  let fetching = false;
  let again = false;
  async function refresh() {
    if (fetching) {
      again = true;
      return;
    }
    fetching = true;
    try {
      applyView(await api.getView());
    } catch (error) {
      if (error.status === 401 || error.status === 403 || error.status === 404) showLost(error.status);
      else if (error.name === 'TimeoutError' || error.name === 'AbortError') live.reset();
    } finally {
      fetching = false;
      if (again) {
        again = false;
        refresh();
      }
    }
  }

  let lost = false;
  function showLost(status) {
    lost = true;
    const root = $('waiting');
    os.hidden = true;
    finalScreen.suppress();
    root.hidden = false;
    root.replaceChildren(el('div', { class: 'w-wrap' },
      el('p', { class: 't-err', text: status === 404 ? 'ERR  找不到這個房號，連線可能已經結束。' : 'ERR  這台終端機沒有加入這個房間。' }),
      el('a', { class: 'btn btn-link', href: '/', text: '[ 回到登入畫面 ]' })));
  }

  // Low-power alarm sounds (visuals are CSS classes set by the status bar).
  setInterval(() => {
    if (!view || !view.power || view.phase === 'waiting') return;
    const remaining = view.power.depleted ? 0 : view.power.endsAt - now();
    if (remaining < 5 * 60000 && remaining > 0 && !lowPowerWarned) {
      lowPowerWarned = true;
      sound.alarm();
    }
    if (remaining <= 0 && !outWarned) {
      outWarned = true;
      sound.alarm();
    }
  }, 1000);

  const live = createLive({
    code,
    onRevision: () => refresh(),
    onStatus: status => statusbar.setLink(status)
  });
  window.addEventListener('pagehide', () => live.stop());
  // Back/forward can bring this page back frozen, with its updates stopped.
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });

  setPane('term');
  refresh();
}
