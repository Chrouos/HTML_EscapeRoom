// Full screens that replace or cover the OS: waiting room, EXIT PROTOCOL
// (final choice) and the ending cinematic + debrief.
import { el, bigTextNode, formatClock, sleep, reducedMotion } from './util.js';
import { typewrite, createSkip } from './fx.js';
import { sound } from './sound.js';

// ---------------------------------------------------------------- waiting
export function createWaiting(root) {
  let built = false;
  let carrierTimer = null;
  let carrier = null;
  let status = null;

  function copy(text, button, done) {
    const finish = ok => {
      const old = button.textContent;
      button.textContent = ok ? done : '[ 請手動複製 ]';
      setTimeout(() => {
        button.textContent = old;
      }, 1600);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => finish(true), () => finish(false));
      return;
    }
    const area = el('textarea', { class: 'sr-only' });
    area.value = text;
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    finish(ok);
  }

  function build(view) {
    built = true;
    const code = view.code;
    const role = (view.me && view.me.role) || 'A';
    const other = role === 'A' ? 'B' : 'A';
    const link = `${location.origin}/rooms/${code}`;
    carrier = el('pre', { class: 'w-carrier', 'aria-hidden': 'true' });
    status = el('div', { class: 'w-signal' },
      el('span', { class: 'w-bars', 'aria-hidden': 'true' },
        el('i', { text: '▂' }), el('i', { text: '▄' }), el('i', { text: '▆' }), el('i', { text: '█' })),
      el('span', { class: 'w-listen', text: ` LISTENING FOR TERMINAL ${other}` }),
      el('span', { class: 'w-dots', 'aria-hidden': 'true', text: '' }));
    const copyCode = el('button', { type: 'button', class: 'btn', text: '[ 複製房號 ]' });
    copyCode.addEventListener('click', () => copy(code, copyCode, '[ 已複製 ✔ ]'));
    const copyLink = el('button', { type: 'button', class: 'btn', text: '[ 複製邀請連結 ]' });
    copyLink.addEventListener('click', () => copy(link, copyLink, '[ 已複製 ✔ ]'));

    root.replaceChildren(el('div', { class: 'w-wrap' },
      el('div', { class: 'w-head' },
        el('span', { text: `┌─ ORPHEUS FACILITY OS · NODE 07 · 觀測室 ${role}` }),
        el('span', { class: 'w-fill', 'aria-hidden': 'true' }),
        el('span', { text: '─┐', 'aria-hidden': 'true' })),
      el('p', { class: 'w-line', text: `受試者終端 ${role} 已上線。等待第二具終端連線……` }),
      el('div', { class: 'w-code-label', text: 'ROOM CODE · 房號' }),
      bigTextNode(code, 'w-code'),
      el('div', { class: 'w-code-plain', 'aria-label': `房號 ${code.split('').join(' ')}`, text: code }),
      el('div', { class: 'w-actions' }, copyCode, copyLink),
      status,
      carrier,
      el('div', { class: 'w-howto' },
        el('div', { class: 'w-howto-title', text: '── 怎麼找另一位受試者 ──' }),
        el('p', { text: '1. 請對方用自己的電腦或手機打開這個網站。' }),
        el('p', { text: '2. 在首頁按 [2] 加入連線，輸入上面的房號。' }),
        el('p', { text: '   或者，直接把邀請連結傳給對方。' }),
        el('p', { text: '3. 兩具終端都連上後，系統會自動開機。' })),
      el('div', { class: 'w-foot', text: '兩個觀測室彼此看不見，只能靠對講機溝通。' })
    ));

    let dots = 0;
    carrierTimer = setInterval(() => {
      if (!carrier.isConnected) return;
      dots = (dots + 1) % 4;
      status.querySelector('.w-dots').textContent = '.'.repeat(dots);
      const hex = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase());
      carrier.textContent = `CH-1 ${hex.join(' ')}  ·  NO CARRIER`;
    }, reducedMotion ? 1500 : 220);
  }

  return {
    show(view) {
      if (!built) build(view);
      root.hidden = false;
    },
    hide() {
      root.hidden = true;
      clearInterval(carrierTimer);
    }
  };
}

// ---------------------------------------------------------------- final choice
export function createFinal({ root, act, onClose }) {
  let lastSig = '';
  let closed = false;
  let message = null;

  function render(view) {
    const final = view.final;
    if (!final) return;
    const sig = JSON.stringify([final, view.evidence && view.evidence.count]);
    if (sig === lastSig) return;
    lastSig = sig;
    const focusId = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset.choice : null;

    const options = el('div', { class: 'final-options', role: 'group', 'aria-label': '撤離選項' });
    for (const option of final.options || []) {
      const chosen = final.mine === option.id;
      const disabled = option.available === false || Boolean(final.mine);
      const button = el('button', {
        type: 'button',
        class: `final-option ${chosen ? 'is-chosen' : ''} ${option.available === false ? 'is-locked' : ''}`,
        disabled: disabled ? true : null,
        dataset: { choice: option.id },
        'aria-pressed': chosen ? 'true' : 'false'
      },
      el('span', { class: 'fo-id', text: `[ ${option.id} ]` }),
      el('span', { class: 'fo-label', text: option.label || '' }),
      option.desc ? el('span', { class: 'fo-desc', text: option.desc }) : null,
      option.available === false ? el('span', { class: 'fo-reason', text: `[鎖定] ${option.reason || '條件不足'}` }) : null);
      button.addEventListener('click', async () => {
        options.querySelectorAll('button').forEach(b => { b.disabled = true; });
        const response = await act({ type: 'final', choice: option.id });
        if (!response.ok) {
          message.textContent = response.message;
          lastSig = '';
          render(view);
        }
      });
      options.append(button);
    }

    const ev = view.evidence || { count: 0, total: 4, items: [] };
    const evidence = el('div', { class: 'final-evidence' },
      el('div', { class: 'fe-title', text: `已取得證據 ${ev.count}/${ev.total}` }),
      ...(ev.items || []).map(item => el('div', { class: 'fe-item', text: `◆ ${item.title}` })),
      ev.count === 0 ? el('div', { class: 'fe-item t-dim', text: '（沒有任何證據）' }) : null);

    let waitText = '兩端各自選擇。對方看不到你的選擇，直到雙方都送出。';
    if (final.mine && !final.partnerChosen) waitText = `你選了 ${final.mine}。等待對方`;
    if (!final.mine && final.partnerChosen) waitText = '對方已經做出選擇。輪到你了。';
    if (final.mine && final.partnerChosen) waitText = '雙方都已送出。主控台處理中';
    message = el('div', { class: 'final-msg', role: 'status' });

    root.replaceChildren(el('div', { class: 'final-box', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'final-title' },
      el('div', { class: 'final-head' },
        el('span', { id: 'final-title', text: '╔══ EXIT PROTOCOL ══╗' }),
        el('span', { class: 'final-sub', text: '[ORPHEUS] 撤離程序需要兩端各自確認。' })),
      bigTextNode('EXIT', 'final-big'),
      options,
      evidence,
      el('div', { class: `final-wait ${final.mine ? 'is-waiting' : ''}` },
        final.mine ? el('span', { class: 'heartbeat', 'aria-hidden': 'true', text: '♥' }) : null,
        el('span', { text: waitText }),
        final.mine && !final.partnerChosen ? el('span', { class: 'w-dots blink', text: '…' }) : null),
      message,
      el('div', { class: 'final-foot' },
        el('span', { class: 't-dim', text: '也可以在終端輸入 choose RESIST 這樣的指令。' }),
        el('button', { type: 'button', class: 'btn', text: '[ 返回終端 ]', onclick: () => hide(true) }))
    ));
    if (focusId) {
      const again = root.querySelector(`[data-choice="${focusId}"]`);
      if (again) again.focus();
    }
  }

  function hide(byUser = false) {
    root.hidden = true;
    if (byUser) {
      closed = true;
      onClose();
    }
  }

  return {
    update(view) {
      if (view.phase !== 'final') {
        root.hidden = true;
        return;
      }
      render(view);
      if (!closed && root.hidden) {
        root.hidden = false;
        sound.alarm();
        const first = root.querySelector('.final-option:not([disabled])');
        if (first) first.focus();
      }
    },
    open() {
      closed = false;
      root.hidden = false;
      onClose();
    },
    get closed() {
      return closed;
    }
  };
}

// ---------------------------------------------------------------- ending
function itemText(item) {
  if (item === null || item === undefined) return '';
  if (typeof item === 'string') return item;
  if (item.text) return item.text;
  if (item.title) return item.summary ? `${item.title}：${item.summary}` : item.title;
  return String(item.label || item.id || '');
}

export async function playEnding(root, view, { instant = false } = {}) {
  const ending = view.ending;
  if (!ending) return;
  const debrief = ending.debrief || {};
  root.hidden = false;
  root.replaceChildren();
  root.classList.remove('is-lit');
  void root.offsetWidth;
  root.classList.add('is-lit');

  const skip = instant ? { skipped: true, wait: () => Promise.resolve(), dispose() {} } : createSkip({ swallowKeys: false });
  const wrap = el('div', { class: 'ending-wrap', role: 'document' });
  root.append(wrap);
  try {
    await skip.wait(1800);
    const head = el('div', { class: 'ending-kicker', text: 'ORPHEUS · SESSION 17 · END OF RECORD' });
    const title = el('h1', { class: 'ending-title' });
    wrap.append(head, title);
    await typewrite(title, ending.title || '', { speed: 90, skip });
    await skip.wait(900);
    const lines = el('div', { class: 'ending-lines' });
    wrap.append(lines);
    for (const text of ending.lines || []) {
      const p = el('p');
      lines.append(p);
      p.scrollIntoView({ block: 'end', behavior: instant ? 'auto' : 'smooth' });
      await typewrite(p, text, { speed: 32, skip });
      await skip.wait(900);
    }
    await skip.wait(800);

    const me = view.me || {};
    const partner = view.partner || {};
    const nameOf = r => (r === me.role ? me.name : partner.name) || `受試者 ${r}`;
    const evidenceSection = items => {
      const box = el('section', { class: 'debrief-section' }, el('h2', { text: `── 取得的證據 ${items.length}/4` }));
      if (!items.length) box.append(el('p', { text: '（無）' }));
      for (const item of items) {
        if (typeof item === 'string') {
          box.append(el('p', { text: item }));
          continue;
        }
        const title = item.title || '';
        let summary = String(item.summary || '');
        if (title && summary.startsWith(title)) summary = summary.slice(title.length).replace(/^[\s：:，,。—-]+/, '');
        box.append(el('h3', { class: 'debrief-item-title', text: `◆ ${title}` }));
        if (summary) box.append(el('p', { class: 'debrief-item-summary', text: summary }));
      }
      return box;
    };
    const section = (label, items) => {
      const box = el('section', { class: 'debrief-section' }, el('h2', { text: `── ${label}` }));
      const list = items.length ? items : ['（無）'];
      list.forEach(item => box.append(el('p', { text: item })));
      return box;
    };
    const auth = debrief.authorization || {};
    const debriefBox = el('div', { class: 'debrief' },
      bigTextNode('DEBRIEF', 'debrief-big'),
      el('h2', { class: 'sr-only', text: 'DEBRIEF' }),
      evidenceSection(debrief.evidence || []),
      section('控制室授權', ['A', 'B'].filter(r => auth[r] !== undefined).map(r => `${nameOf(r)}：${auth[r] || '未表態'}`)),
      debrief.finalChoices ? section('最後的選擇', ['A', 'B'].map(r => `${nameOf(r)}：${debrief.finalChoices[r] || '未選擇'}`)) : null,
      section('你做過的決定', (debrief.myChoices || []).map(itemText)),
      section('你不知道的事', (debrief.partnerSecrets || []).map(itemText)),
      section('用時', [debrief.durationMs ? formatClock(debrief.durationMs) : '--:--']),
      el('div', { class: 'ending-actions' }, el('a', { class: 'btn btn-link', href: '/', text: '[ 重新開始 ]' })));
    wrap.append(debriefBox);
    if (!instant && !reducedMotion) {
      debriefBox.classList.add('fx-reveal');
      sound.chime();
    }
    debriefBox.scrollIntoView({ block: 'start', behavior: instant ? 'auto' : 'smooth' });
    if (instant) wrap.scrollTop = 0;
  } finally {
    skip.dispose();
  }
  await sleep(0);
}
