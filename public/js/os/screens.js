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
      el('p', { class: 'w-line', text: `受試者終端 ${role} 已上線。等待第二台終端機連線……` }),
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
        el('p', { text: '3. 兩台都連上，就會自動開機。' }),
        el('p', { text: '同一個瀏覽器只能當一位受試者。想自己試玩兩邊，請用無痕視窗開第二台。' })),
      el('div', { class: 'w-foot', text: '兩間觀測室看不到彼此，只能用對講機講話。' })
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
const SETTLE_MS = 700; // longer than a double click
const SETTLE_MAX_MS = 1800; // someone who keeps clicking means it

export function createFinal({ root, act, onClose, onTalk = () => {}, canOpen = () => true }) {
  let lastSig = '';
  let closed = false;
  let lastIncoming = null;
  let message = null;
  // Disabling a focused button drops the focus before the redraw can see it.
  let keepFocus = false;
  let offerId = null; // ECHO's offer as last drawn here
  let shownOfferId = null; // …and actually on screen
  const holdFocus = () => { keepFocus = root.contains(document.activeElement); };

  // The exits move when a request or an offer appears or goes away. A second
  // click aimed at what was there before must not pick an ending, so for a
  // moment nothing that decides can be pressed.
  const DECIDES = '.final-option, .final-route-action, [data-temptation-choice]';
  let lastLayout = null;
  let changedAt = 0;
  let settledAt = 0;
  let settleTimer = null;
  function holdStill() {
    changedAt = performance.now();
    wait();
  }
  function wait(ms = SETTLE_MS) {
    settledAt = Math.min(Math.max(settledAt, performance.now() + ms), changedAt + SETTLE_MAX_MS);
    root.querySelectorAll(DECIDES).forEach(button => button.setAttribute('aria-disabled', 'true'));
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      root.querySelectorAll(DECIDES).forEach(button => button.removeAttribute('aria-disabled'));
    }, settledAt - performance.now());
  }
  // mousedown too, so the ignored press does not leave the keyboard on an exit.
  // Each ignored press starts the wait again, up to SETTLE_MAX_MS in all.
  for (const type of ['mousedown', 'click']) {
    root.addEventListener(type, event => {
      if (performance.now() >= settledAt || !event.target.closest(DECIDES)) return;
      event.preventDefault();
      event.stopPropagation();
      wait();
    }, true);
  }

  function render(view) {
    const final = view.final;
    if (!final) return;
    const temptation = view.temptation || null;
    offerId = temptation && temptation.id;
    const partner = view.partner || {};
    const sig = JSON.stringify([final, partner.present, view.evidence && view.evidence.count, final.pendingRoute || null,
      temptation && [temptation.id, temptation.title, temptation.message, temptation.options]]);
    if (sig === lastSig) return;
    lastSig = sig;
    const focusId = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset.choice : null;
    const routeFocus = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset.routeDecision : null;
    const hadFocus = keepFocus || Boolean(document.activeElement && root.contains(document.activeElement));
    keepFocus = false;

    const pendingRoute = final.pendingRoute || null;
    const routeIsMine = pendingRoute && pendingRoute.initiator === (view.me && view.me.role);
    const routeIsIncoming = pendingRoute && !routeIsMine;
    const routeBusy = { value: false };

    const routeLabel = pendingRoute && pendingRoute.kind === 'backup' ? '備援出口' : '單人撤離路徑';
    const routeText = pendingRoute
      ? (routeIsMine
        ? `你請求了「${routeLabel}」，等待對方回覆。`
        : `對方請求「${routeLabel}」。你可以允許，也可以攔截。攔截之後，對方不能再提。`)
      : '';
    // The receiver may already have committed an ordinary exit before the
    // special route arrived. Keep that choice private (the requester only
    // receives partnerChosen) while making the replacement semantics explicit
    // to the person who must consent.
    const ordinaryChoice = routeIsIncoming && final.mine
      && !['SOLO', 'BACKUP', 'ALLOW'].includes(final.mine);
    const routeChoiceCopy = routeIsIncoming
      ? (ordinaryChoice
        ? '你已經選了出口。允許會取代你先前的選擇，直接結束；攔截就照你原本選的。'
        : '你還沒選出口。允許就直接結束；攔截的話，你還可以自己選。')
      : '';
    const routeEvidence = pendingRoute && pendingRoute.evidenceFound
      ? '你們查過 S3：林澄還沒開口，ECHO 就先寫好了那句話。'
      : pendingRoute
        ? 'S3 還沒查清楚，這個請求的來源沒有人核對過。'
        : '';
    const routeRisk = pendingRoute
      ? (routeIsMine
        ? '風險：ECHO 會先開你這邊的門，對方可能被留在裡面。'
        : '風險：ECHO 會先開對方那邊的門，你可能被留在裡面。')
      : '';
    const s1Found = (view.evidence?.items || []).some(item => item.id === 's1');
    const route = pendingRoute ? el('section', {
      class: `final-route ${routeIsIncoming ? 'is-incoming' : 'is-outgoing'}`,
      role: 'region',
      'aria-labelledby': 'final-route-title'
    },
      el('h2', { id: 'final-route-title', class: 'final-route-title', text: `── ECHO 路徑請求：${routeLabel} ──` }),
      el('p', { class: 'final-route-copy', text: routeText }),
      routeChoiceCopy ? el('p', {
        class: `final-route-choice ${ordinaryChoice ? 'has-choice' : 'no-choice'}`,
        text: routeChoiceCopy
      }) : null,
      el('p', { class: 'final-route-risk', text: routeRisk }),
      el('p', { class: `final-route-evidence ${pendingRoute.evidenceFound ? 'is-found' : 'is-missing'}`, text: routeEvidence }),
      s1Found ? el('p', { class: 'final-route-evidence is-found', text: 'M-04 曾被剪接。ECHO 給的畫面不能當真，門有沒有開要自己確認。' }) : null,
      routeIsIncoming || routeIsMine ? el('div', { class: 'final-route-actions', role: 'group', 'aria-label': routeIsIncoming ? '路徑請求回覆' : '路徑請求操作' },
        routeIsIncoming ? el('button', {
          type: 'button', class: 'btn final-route-action', dataset: { routeDecision: 'allow' },
          text: '[ 允許 ]'
        }) : null,
        routeIsIncoming ? el('button', {
          type: 'button', class: 'btn final-route-action', dataset: { routeDecision: 'block' },
          text: '[ 攔截 ]'
        }) : null,
        routeIsMine ? el('button', {
          type: 'button', class: 'btn final-route-action', dataset: { routeDecision: 'withdraw' },
          text: '[ 撤回請求 ]'
        }) : null) : null
    ) : null;

    // A private ECHO offer can finish arriving after EXIT opens. Keep it in
    // this overlay so the player does not have to guess that a whisper is
    // waiting behind the final screen. It is role-scoped by the server's
    // view; the other terminal receives no temptation data here.
    const whisper = temptation ? el('section', {
      class: 'final-whisper',
      role: 'region',
      'aria-labelledby': 'final-whisper-title'
    },
      el('div', { class: 'tempt-head' },
        el('span', { id: 'final-whisper-title', text: 'ECHO · 私訊' }),
        el('span', { class: 'tempt-title', text: temptation.title || '' })),
      el('div', { class: 'tempt-note', text: '只有你看得到。不回也可以，直接選撤離方式就好。' }),
      el('div', { class: 'final-whisper-copy' },
        ...(temptation.message || []).map(text => el('p', { text }))),
      el('div', { class: 'tempt-actions final-whisper-actions' },
        ...(temptation.options || []).map(option => el('button', {
          type: 'button', class: `btn tempt-${option.id}`,
          text: `[ ${option.label} ]`,
          dataset: { temptationChoice: option.id }
        })))
    ) : null;

    async function answerWhisper(choice) {
      if (!whisper || whisper.dataset.busy === 'true') return;
      whisper.dataset.busy = 'true';
      holdFocus();
      whisper.querySelectorAll('button').forEach(button => { button.disabled = true; });
      const response = await act({ type: 'temptation', id: temptation.id, choice });
      if (!response.ok) {
        whisper.dataset.busy = 'false';
        whisper.querySelectorAll('button').forEach(button => { button.disabled = false; });
        message.textContent = response.message || response.result?.message || '私訊沒有送出去，請再試一次。';
        return;
      }
      const next = response.view;
      if (next && next.phase === 'final' && next.final) {
        lastSig = '';
        render(next);
        message.classList.add('is-ok');
        message.textContent = response.result?.message || '私訊已記錄。';
      }
    }

    if (whisper) whisper.querySelectorAll('[data-temptation-choice]').forEach(button => {
      button.addEventListener('click', () => answerWhisper(button.dataset.temptationChoice));
    });

    async function decideRoute(decision) {
      if (routeBusy.value || !pendingRoute) return;
      if (routeIsMine && decision !== 'withdraw') return;
      if (routeIsIncoming && decision === 'withdraw') return;
      routeBusy.value = true;
      holdFocus();
      route.querySelectorAll('.final-route-action').forEach(button => { button.disabled = true; });
      const response = await act({ type: 'finalRoute', decision, requestId: pendingRoute.requestId });
      if (!response.ok) {
        lastSig = '';
        render(response.view?.phase === 'final' ? response.view : view);
        message.textContent = response.message || response.result?.message || '回覆沒有送出去，請再試一次。';
        return;
      }
      const next = response.view;
      if (next && next.phase === 'final' && next.final) {
        lastSig = '';
        render(next);
        const status = response.result?.status;
        // A receiver who had already committed an ordinary choice does not
        // need to choose again after blocking. The server keeps it, so the
        // overlay should say so instead of repeating the generic reselect copy.
        message.classList.add('is-ok');
        message.textContent = status === 'route_blocked' && ordinaryChoice
          ? '已攔截出口請求。你原本選的出口還在。'
          : response.result?.message || (next.final.pendingRoute
            ? '請求還沒處理完，請再試一次。'
            : '出口請求已撤回，可以重新選。');
      }
    }

    if (route) route.querySelectorAll('.final-route-action').forEach(button => {
      button.addEventListener('click', () => decideRoute(button.dataset.routeDecision));
    });

    const options = el('div', { class: 'final-options', role: 'group', 'aria-label': '撤離選項' });
    for (const option of final.options || []) {
      const chosen = final.mine === option.id;
      const disabled = Boolean(pendingRoute) || option.available === false || chosen;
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
      // While a request is open every option is locked for the same reason,
      // which the request above already gives.
      option.available === false && !pendingRoute ? el('span', { class: 'fo-reason', text: `[鎖定] ${option.reason || '條件不足'}` }) : null);
      button.addEventListener('click', async () => {
        holdFocus();
        options.querySelectorAll('button').forEach(b => { b.disabled = true; });
        const response = await act({ type: 'final', choice: option.id });
        if (!response.ok || ['unavailable', 'stale'].includes(response.result?.status)) {
          lastSig = '';
          render(response.view?.phase === 'final' ? response.view : view);
          message.textContent = response.message || response.result?.message || '目前無法送出，請再試一次。';
        }
      });
      options.append(button);
    }

    const ev = view.evidence || { count: 0, total: 4, items: [] };
    const evidence = el('div', { class: 'final-evidence' },
      el('div', { class: 'fe-title', text: `已取得證據 ${ev.count}/${ev.total}` }),
      ...(ev.items || []).map(item => el('div', { class: 'fe-item', text: `◆ ${item.title}` })),
      ev.count === 0 ? el('div', { class: 'fe-item t-dim', text: '（沒有任何證據）' }) : null,
      ...(final.sourceNotes || []).map(text => el('div', { class: 'fe-missing', text: `⚠ ${text}` })));

    let waitText = '各選各的，對方看不到你選什麼。兩端都送出就定了，不能重來。';
    // Rules, not preferences: what a split vote does.
    const truthOpen = (final.options || []).some(option => option.id === 'TRUTH' && option.available !== false);
    const splitRule = `兩端選的不一樣：只要有一端選 COMPLY，後面就交給 ECHO。${truthOpen
      ? '一端選 RESIST、一端選 TRUTH，就照 RESIST 手動撤離，紀錄不會公開。' : ''}`;
    // A request is not a choice yet: it waits for an answer.
    if (routeIsMine) waitText = `你選了 ${final.mine}，等待對方回覆。要改選，先撤回請求。`;
    else if (routeIsIncoming) {
      waitText = ordinaryChoice
        ? '對方的請求在等你回覆。攔截的話，你原本的選擇不變。'
        : '對方的請求在等你回覆。攔截的話，你再自己選。';
    } else if (final.mine) {
      waitText = final.partnerChosen ? '雙方都已送出。主控台處理中' : `你選了 ${final.mine}，等待對方。對方送出前仍可更改。`;
    } else if (final.partnerChosen) waitText = '對方選好了，換你。';
    const partnerState = routeIsMine ? '還沒回覆你的請求'
      : routeIsIncoming ? '提出請求，等你回覆'
        : final.partnerChosen ? '已經選了' : '還沒選';
    message = el('div', { class: `final-msg ${final.routeNotice ? 'is-ok' : ''}`, role: 'status', text: final.routeNotice || '' });

    const footHint = routeIsIncoming ? '在終端也能回覆：route allow 或 route block。'
      : routeIsMine ? '在終端也能撤回：route withdraw。'
        : '在終端也能選，例如 choose RESIST。';
    const progress = [
      el('div', { class: `final-wait ${final.mine ? 'is-waiting' : ''}` },
        final.mine ? el('span', { class: 'heartbeat', 'aria-hidden': 'true', text: '♥' }) : null,
        el('span', { text: waitText }),
        routeIsMine || (final.mine && !final.partnerChosen) ? el('span', { class: 'w-dots blink', text: '…' }) : null),
      // Whether they have chosen, never what.
      el('div', { class: `final-partner ${partner.present ? '' : 'is-offline'}` },
        el('span', { 'aria-hidden': 'true', text: partner.present ? '● ' : '○ ' }),
        `${partner.name || '對方'}：${partner.present ? '在線上' : '離線中，回來後可以繼續'} · ${partnerState}`)
    ];

    root.replaceChildren(el('div', { class: 'final-box', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'final-title' },
      el('div', { class: 'final-head' },
        el('span', { id: 'final-title', tabindex: '-1', text: '╔══ EXIT PROTOCOL ══╗' }),
        el('span', { class: 'final-sub', text: '[ORPHEUS] 撤離程序需要兩端各自確認。' })),
      pendingRoute ? null : bigTextNode('EXIT', 'final-big'),
      whisper,
      route,
      // Above the options: below them, a phone's footer covers it.
      ...progress,
      message,
      options,
      pendingRoute ? null : el('div', { class: 'final-rule', text: splitRule }),
      evidence,
      el('div', { class: 'final-foot' },
        el('span', { class: 't-dim', text: `先用對講機跟對方講好。${footHint}` }),
        el('button', { type: 'button', class: 'btn final-talk', text: '[ 對講機 ]', onclick: () => { hide(true); onTalk(); } }),
        el('button', { type: 'button', class: 'btn', text: '[ 返回終端 ]', onclick: () => hide(true) }))
    ));
    const layout = JSON.stringify([temptation && temptation.id, pendingRoute && pendingRoute.requestId]);
    if (layout !== lastLayout) holdStill();
    else if (performance.now() < settledAt) wait(0);
    lastLayout = layout;
    if (focusId) {
      const selected = root.querySelector(`[data-choice="${focusId}"]`);
      if (selected && !selected.disabled) selected.focus();
      else focusTitle();
    } else if (routeFocus) {
      const selected = root.querySelector(`[data-route-decision="${routeFocus}"]`);
      if (selected && !selected.disabled) selected.focus();
      else focusTitle();
    } else if (hadFocus) focusTitle();
  }

  // Never focus an exit option for the player: a key they were already typing
  // would press it. Someone in the middle of a sentence keeps their field, and
  // so does the intercom, which stays visible on desktop.
  function focusTitle() {
    const active = document.activeElement;
    if (active && active.matches('input') && (active.value || active.id === 'chat-input')) return;
    const title = root.querySelector('#final-title');
    if (title) title.focus({ preventScroll: true });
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
      // A request that needs this player's answer brings the screen back even
      // after they returned to the terminal.
      const route = view.final && view.final.pendingRoute;
      const incoming = route && route.initiator !== view.me.role ? route.requestId : null;
      if (incoming && incoming !== lastIncoming) closed = false;
      lastIncoming = incoming;
      if (!closed && root.hidden && (incoming || canOpen())) {
        root.hidden = false;
        root.scrollTop = 0; // a request's risk text is at the top
        holdStill();
        sound.alarm();
        focusTitle();
        onClose();
      }
      if (!root.hidden) shownOfferId = offerId;
    },
    offerShown: id => shownOfferId === id,
    open() {
      closed = false;
      root.hidden = false;
      holdStill();
      shownOfferId = offerId;
      focusTitle();
      onClose();
    },
    leave: () => hide(true),
    suppress() {
      root.hidden = true;
    },
    // Not on screen: the status bar offers the way back in.
    get closed() {
      return closed || root.hidden;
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

  // Whatever the player was typing in must not swallow or trigger anything now.
  if (!instant && document.activeElement) document.activeElement.blur();
  const still = { skipped: true, wait: () => Promise.resolve(), dispose() {} };
  let skip = still;
  // One key or tap finishes the current paragraph only, never the whole ending.
  const nextBeat = () => {
    skip.dispose();
    if (!instant) skip = createSkip({ swallowKeys: false });
  };
  let readOn = false;
  const wrap = el('div', { class: 'ending-wrap', role: 'document' });
  root.append(wrap);
  try {
    await (instant ? null : sleep(reducedMotion ? 400 : 1800));
    nextBeat();
    const head = el('div', { class: 'ending-kicker', text: 'ORPHEUS · SESSION 17 · END OF RECORD' });
    const title = el('h1', { class: 'ending-title' });
    wrap.append(head, title);
    await typewrite(title, ending.title || '', { speed: 90, skip });
    await skip.wait(900);
    const lines = el('div', { class: 'ending-lines' });
    wrap.append(lines);
    for (const text of ending.lines || []) {
      nextBeat();
      const p = el('p');
      lines.append(p);
      p.scrollIntoView({ block: 'end', behavior: instant ? 'auto' : 'smooth' });
      await typewrite(p, text, { speed: 32, skip });
      await skip.wait(900);
    }
    let more = null;
    if (!instant) {
      nextBeat();
      more = el('p', { class: 'ending-more', text: '▼ 按任意鍵或點擊，查看這次的紀錄' });
      wrap.append(more);
      more.scrollIntoView({ block: 'end', behavior: 'smooth' });
      await skip.wait(30000);
      readOn = skip.skipped;
      if (readOn) more.remove();
    }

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
    const finalChoiceLabel = value => ({
      SOLO: 'SOLO（單人撤離請求）',
      BACKUP: 'BACKUP（備援出口請求）',
      ALLOW: 'ALLOW（放行對方）',
      COMPLY: 'COMPLY（讓 ECHO 接手）',
      RESIST: 'RESIST（手動撤離）',
      TRUTH: 'TRUTH（公開原始紀錄）'
    }[value] || value || '未選擇');
    const section = (label, items) => {
      const box = el('section', { class: 'debrief-section' }, el('h2', { text: `── ${label}` }));
      const list = items.length ? items : ['（無）'];
      list.forEach(item => box.append(el('p', { text: item })));
      return box;
    };
    const auth = debrief.authorization || {};
    const sourceAudit = debrief.authorizationAudit || {};
    const sourceAuditText = sourceAudit.status === 'auto'
      ? '校驗日期是照 ECHO 講的填的。紙本校驗簿跟版本差異，沒有兩端都看過。'
      : sourceAudit.status === 'manual' && sourceAudit.recoveredFromAuto
        ? '校驗日期先照 ECHO 講的填，之後兩端補看紙本校驗簿與版本差異。'
        : sourceAudit.status === 'manual'
          ? '兩端都看過紙本校驗簿跟版本差異，才填校驗日期。'
          : null;
    const debriefBox = el('div', { class: 'debrief' },
      bigTextNode('DEBRIEF', 'debrief-big'),
      el('h2', { class: 'sr-only', text: 'DEBRIEF' }),
      evidenceSection(debrief.evidence || []),
      section('控制室授權', ['A', 'B'].filter(r => auth[r] !== undefined).map(r => `${nameOf(r)}：${auth[r] || '未表態'}`)),
      sourceAuditText ? section('校驗來源', [sourceAuditText]) : null,
      debrief.finalChoices ? section('最後的選擇', ['A', 'B'].map(r => `${nameOf(r)}：${finalChoiceLabel(debrief.finalChoices[r])}`)) : null,
      (debrief.routeHistory || []).length ? section('出口請求', debrief.routeHistory.map(route => {
        const kind = route.kind === 'backup' ? '備援出口' : '單人撤離';
        const status = { allowed: '對方允許', blocked: '對方攔截', withdrawn: '本人撤回' }[route.status] || '狀態不明';
        return `${nameOf(route.initiator)}提出${kind}：${status}。`;
      })) : null,
      section('你做過的決定', (debrief.myChoices || []).map(itemText)),
      section('你不知道的事', (debrief.partnerSecrets || []).map(itemText)),
      section('花了多久', [debrief.durationMs ? formatClock(debrief.durationMs) : '--:--']),
      el('div', { class: 'ending-actions' }, el('a', { class: 'btn btn-link', href: '/', text: '[ 重新開始 ]' })));
    wrap.append(debriefBox);
    if (!instant && !reducedMotion) {
      debriefBox.classList.add('fx-reveal');
      sound.chime();
    }
    const toDebrief = () => debriefBox.scrollIntoView({ block: 'start', behavior: instant ? 'auto' : 'smooth' });
    if (instant || readOn) toDebrief();
    else {
      // Still on the last paragraph: the record waits below, and the prompt
      // keeps its promise whenever they are ready.
      const open = event => {
        if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(event.key) || event.metaKey || event.ctrlKey || event.altKey) return;
        if (event.target.closest('a')) return;
        event.preventDefault();
        window.removeEventListener('keydown', open);
        root.removeEventListener('click', open);
        more.remove();
        toDebrief();
      };
      window.addEventListener('keydown', open);
      root.addEventListener('click', open);
    }
    // Page keys and arrows scroll without a click first.
    root.tabIndex = -1;
    root.focus({ preventScroll: true });
    if (instant) wrap.scrollTop = 0;
  } finally {
    skip.dispose();
  }
  await sleep(0);
}
