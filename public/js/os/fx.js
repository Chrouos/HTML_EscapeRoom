// Visual effects: typewriter, decrypt scramble, boot, CRT power-on,
// ACCESS GRANTED / DENIED, chapter card and the power-on cinematic.
// Full-screen effects run one at a time through a small queue.
import { el, sleep, reducedMotion, bigTextNode, pad2, punctuationPause } from './util.js';
import { sound } from './sound.js';

const GLYPHS = '#%&@$*+=<>/\\|{}[]?!01ABCDEFXZ░▒▓█▚▞';

// ---------------------------------------------------------------- queue
let chain = Promise.resolve();
let pending = 0;
const idleWaiters = [];

export const queue = {
  get busy() {
    return pending > 0;
  },
  run(task) {
    pending += 1;
    document.body.dataset.fx = 'busy';
    const result = chain.then(() => task()).catch(error => console.error('[fx]', error)).finally(() => {
      pending -= 1;
      if (pending === 0) {
        document.body.dataset.fx = 'idle';
        idleWaiters.splice(0).forEach(resolve => resolve());
      }
    });
    chain = result;
    return result;
  },
  idle() {
    if (pending === 0) return Promise.resolve();
    return new Promise(resolve => idleWaiters.push(resolve));
  }
};

// ---------------------------------------------------------------- skipping
// Any key or click while a full-screen effect is on screen skips ahead.
// Keys typed into a text field always go through untouched: the effect is
// skipped, the player's typing is never eaten. Outside text fields, Enter and
// Space only dismiss (so they don't also press a focused button).
function isTextField(target) {
  return Boolean(target && target.closest && target.closest('input, textarea, select, [contenteditable="true"]'));
}

export function createSkip({ swallowKeys = true } = {}) {
  let skipped = false;
  let resolvers = [];
  const trigger = event => {
    if (event && event.type === 'keydown') {
      if (event.isComposing || event.keyCode === 229) return; // still choosing characters
      if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(event.key) || event.metaKey || event.ctrlKey || event.altKey) return;
      // Enter closes the card; it must not also send the half-written line
      // hidden behind it. Letters still reach the field.
      if (swallowKeys && (event.key === 'Enter' || (event.key === ' ' && !isTextField(event.target)))) {
        event.preventDefault();
      }
    }
    skipped = true;
    resolvers.splice(0).forEach(resolve => resolve());
  };
  window.addEventListener('keydown', trigger, true);
  window.addEventListener('pointerdown', trigger, true);
  return {
    get skipped() {
      return skipped;
    },
    wait(ms) {
      if (skipped) return Promise.resolve();
      if (reducedMotion) ms = Math.min(ms, 400);
      return new Promise(resolve => {
        const timer = setTimeout(resolve, ms);
        resolvers.push(() => {
          clearTimeout(timer);
          resolve();
        });
      });
    },
    dispose() {
      window.removeEventListener('keydown', trigger, true);
      window.removeEventListener('pointerdown', trigger, true);
      resolvers.splice(0).forEach(resolve => resolve());
    }
  };
}

// ---------------------------------------------------------------- text effects
// Types `text` into `node`. speed = ms per char. Resolves when finished.
export function typewrite(node, text, { speed = 18, skip = null, onChar = null } = {}) {
  const full = String(text ?? '');
  if (reducedMotion || speed <= 0 || (skip && skip.skipped) || !full) {
    node.textContent = full;
    return Promise.resolve();
  }
  return new Promise(resolve => {
    const start = performance.now();
    let shown = 0;
    const frame = t => {
      if ((skip && skip.skipped) || node.dataset.skip === '1') shown = full.length;
      else shown = Math.min(full.length, Math.floor((t - start) / speed) + 1);
      node.textContent = full.slice(0, shown);
      if (onChar) onChar(shown);
      if (shown >= full.length) resolve();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

// Spoken typing: per-character speed plus punctuation pauses (chapter cards).
export async function speakInto(node, text, { speed = 35, skip = null } = {}) {
  const full = String(text ?? '');
  if (reducedMotion || (skip && skip.skipped)) {
    node.textContent = full;
    return;
  }
  for (let i = 0; i < full.length; i += 1) {
    if (skip && skip.skipped) break;
    node.textContent = full.slice(0, i + 1);
    const wait = speed + punctuationPause(full, i);
    if (skip) await skip.wait(wait);
    else await sleep(wait);
  }
  node.textContent = full;
}

// Random glyphs that resolve into `text` from left to right.
export function scramble(node, text, { duration = 650 } = {}) {
  const full = String(text ?? '');
  if (reducedMotion || !full) {
    node.textContent = full;
    return Promise.resolve();
  }
  return new Promise(resolve => {
    const start = performance.now();
    const frame = t => {
      const progress = Math.min(1, (t - start) / duration);
      const solved = Math.floor(full.length * progress);
      // Only scramble a window ahead of the cursor so long files stay cheap.
      const windowEnd = Math.min(full.length, solved + 600);
      let out = full.slice(0, solved);
      for (let i = solved; i < windowEnd; i += 1) {
        const c = full[i];
        out += c === '\n' || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      node.textContent = out;
      if (progress >= 1) {
        node.textContent = full;
        resolve();
      } else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

// ---------------------------------------------------------------- overlay helpers
function layer() {
  return document.getElementById('fx-layer') || document.body;
}

function overlay(className) {
  const node = el('div', { class: `fx-overlay ${className}`, role: 'presentation' });
  // Clicking to skip must not take the keyboard away from the player's field.
  node.addEventListener('mousedown', event => event.preventDefault());
  layer().append(node);
  return node;
}

async function fadeOut(node, ms = 420) {
  node.classList.add('fx-fade-out');
  await sleep(reducedMotion ? 200 : ms);
  node.remove();
}

export function crtPowerOn(target) {
  if (!target) return Promise.resolve();
  target.classList.remove('crt-on');
  void target.offsetWidth;
  target.classList.add('crt-on');
  return sleep(reducedMotion ? 0 : 900).then(() => target.classList.remove('crt-on'));
}

// The glitch uses clip-path, so it must never stick: it clears on
// animationend, on a timeout fallback, and when the tab is hidden.
export function glitch(target = document.getElementById('screen'), ms = 380) {
  if (!target || reducedMotion) return Promise.resolve();
  return new Promise(resolve => {
    let done = false;
    const clear = () => {
      if (done) return;
      done = true;
      target.classList.remove('fx-glitch');
      target.removeEventListener('animationend', onEnd);
      document.removeEventListener('visibilitychange', clear);
      clearTimeout(timer);
      resolve();
    };
    const onEnd = event => {
      if (event.target === target) clear();
    };
    target.addEventListener('animationend', onEnd);
    document.addEventListener('visibilitychange', clear);
    const timer = setTimeout(clear, ms + 120);
    target.classList.remove('fx-glitch');
    void target.offsetWidth;
    target.classList.add('fx-glitch');
  });
}

document.addEventListener('visibilitychange', () => {
  document.querySelectorAll('.fx-glitch').forEach(node => node.classList.remove('fx-glitch'));
});

// ---------------------------------------------------------------- boot sequence

export async function bootSequence({ role, revealTarget }) {
  const node = overlay('fx-boot');
  const pre = el('pre', { class: 'boot-text', 'aria-hidden': 'true' });
  const hint = el('div', { class: 'boot-skip', text: '按任意鍵或點擊略過' });
  node.append(pre, hint);
  const skip = createSkip();
  sound.hum();

  const line = async (text, wait = 120, cls = '') => {
    const span = el('span', { class: cls });
    pre.append(span, '\n');
    await typewrite(span, text, { speed: 6, skip });
    await skip.wait(wait);
    return span;
  };

  // Dot leaders sized to the screen so narrow phones don't wrap them.
  const cols = Math.max(28, Math.min(54, Math.floor((window.innerWidth - 40) / 8.6)));
  const lead = (label, value) => `${label} ${'.'.repeat(Math.max(2, cols - label.length - value.length - 2))} ${value}`;

  try {
    await line(cols < 50 ? 'ORPHEUS BIOS v4.12  (C) 2034' : 'ORPHEUS BIOS v4.12   (C) 2034 ORPHEUS BEHAVIORAL LABS', 160, 'b-head');
    await line(`NODE 07 · B2 OBSERVATION · TERMINAL ${role || '?'}`, 200);
    await line(lead('CPU  OR-7 @ 2.40GHz', 'OK'), 90);
    const mem = await line('MEMORY TEST  000000K', 0);
    if (!skip.skipped && !reducedMotion) {
      for (let k = 0; k <= 524288; k += 32768) {
        mem.textContent = `MEMORY TEST  ${String(k).padStart(6, '0')}K`;
        await skip.wait(28);
        if (skip.skipped) break;
      }
    }
    mem.textContent = lead('MEMORY TEST  524288K', 'OK');
    await line(lead('AUX BUS  BACKUP POWER', '60 MIN'), 90);
    await line(lead('DRIVE C:  ORPHEUS-OS 3.8', 'OK'), 90);
    await line(lead('INTERCOM  CH-1 A <> B', 'LINK'), 90);
    await line(lead('RADIO  CH-3 ANALOG', 'NOISE'), 120, 'b-warn');
    await line('WARNING  CONTAINMENT LOCK ACTIVE · BIOHAZARD 72H', 320, 'b-alert');
    const logo = bigTextNode('ORPHEUS', 'b-logo big-scan');
    node.insertBefore(logo, hint);
    await skip.wait(650);
    const tail = el('pre', { class: 'boot-text', 'aria-hidden': 'true' });
    node.insertBefore(tail, hint);
    const barLine = async (text) => {
      const span = el('span', { class: 'b-load' });
      tail.append(span);
      await typewrite(span, text, { speed: 6, skip });
      return span;
    };
    const BAR = window.innerWidth < 520 ? 14 : 24;
    const bar = await barLine(`載入受試者終端 ${role || ''}… [${'░'.repeat(BAR)}]   0%`);
    for (let i = 1; i <= BAR; i += 1) {
      bar.textContent = `載入受試者終端 ${role || ''}… [${'█'.repeat(i)}${'░'.repeat(BAR - i)}] ${String(Math.round((i / BAR) * 100)).padStart(3)}%`;
      await skip.wait(45 + Math.random() * 60);
    }
    await skip.wait(380);
  } finally {
    skip.dispose();
  }
  node.classList.add('fx-collapse');
  await sleep(reducedMotion ? 0 : 260);
  node.remove();
  await crtPowerOn(revealTarget);
}

// ---------------------------------------------------------------- unlock feedback
export async function accessGranted({ label = '' } = {}) {
  const node = overlay('fx-granted');
  node.append(
    bigTextNode('ACCESS\nGRANTED', 'fx-big'),
    el('div', { class: 'fx-sub', text: label })
  );
  sound.chime();
  const skip = createSkip();
  try {
    await skip.wait(reducedMotion ? 700 : 1150);
  } finally {
    skip.dispose();
  }
  await fadeOut(node, 300);
}

export async function accessDenied(pane) {
  const host = pane || layer();
  const node = el('div', { class: 'fx-denied', role: 'presentation' },
    bigTextNode('ACCESS\nDENIED', 'fx-big'));
  host.append(node);
  sound.buzz();
  if (pane && !reducedMotion) {
    pane.classList.add('fx-jitter');
    setTimeout(() => pane.classList.remove('fx-jitter'), 450);
  }
  await sleep(reducedMotion ? 600 : 950);
  node.classList.add('fx-fade-out');
  await sleep(250);
  node.remove();
}

// ---------------------------------------------------------------- chapter card
export async function chapterCard({ number, title, subtitle, lines = [], sealPath = '' }) {
  await glitch();
  sound.glitch();
  const node = overlay('fx-card');
  const big = el('div', { class: 'card-big' });
  const sub = el('div', { class: 'card-sub' });
  const body = el('div', { class: 'card-lines' });
  const next = sealPath ? el('div', { class: 'card-seal', text: `${number > 1 ? '下一道' : '第一道'}封條：cat ${sealPath}` }) : null;
  node.append(big, sub);
  if (next) node.append(next);
  node.append(body, el('div', { class: 'boot-skip', text: '按任意鍵或點擊繼續' }));
  const skip = createSkip();
  try {
    await skip.wait(380);
    await typewrite(big, `CHAPTER ${pad2(number)}`, { speed: 70, skip });
    await typewrite(sub, `── ${title || ''}${subtitle ? `  ${subtitle}` : ''}`, { speed: 45, skip });
    await skip.wait(350);
    for (const text of lines) {
      const p = el('p', { class: text.startsWith('›') ? 'card-seal' : '' });
      body.append(p);
      await speakInto(p, text, { speed: 35, skip });
      await skip.wait(650);
    }
    await skip.wait(2400);
  } finally {
    skip.dispose();
  }
  await fadeOut(node, 650);
}

// ---------------------------------------------------------------- power restored
export async function powerOnCinematic(onSwitch) {
  const screen = document.getElementById('screen');
  const node = overlay('fx-blackout');
  sound.hum();
  const steps = [180, 90, 140, 70, 260, 60];
  for (let i = 0; i < steps.length; i += 1) {
    node.classList.toggle('lit', i % 2 === 1);
    await sleep(reducedMotion ? 0 : steps[i]);
  }
  node.classList.remove('lit');
  const text = el('pre', { class: 'power-text', 'aria-hidden': 'true' });
  node.append(text);
  await typewrite(text, 'AUX ─── BATTERY ─── CORE\n\n核心供電恢復 · CORE BUS ONLINE', { speed: 28 });
  await sleep(reducedMotion ? 300 : 900);
  if (onSwitch) onSwitch();
  if (screen && !reducedMotion) {
    screen.classList.add('fx-brighten');
    setTimeout(() => screen.classList.remove('fx-brighten'), 1600);
  }
  sound.chime();
  await fadeOut(node, 700);
}

// While any full-screen effect covers the page (its fade included), Enter must
// not send a half-written line hidden behind it. A key held down since then
// must not send it either.
window.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
  if (pending > 0 || event.repeat) event.preventDefault();
}, true);
