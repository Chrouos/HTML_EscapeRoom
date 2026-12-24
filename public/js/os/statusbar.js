// Title bar (node + power countdown) and the bottom status line
// (identity, chapter blocks, evidence, radio, help, sound, link glyph).
import { el, formatClock, now } from './util.js';
import { sound } from './sound.js';
import { screenLevel } from './crt.js';

const LOW_POWER_MS = 5 * 60000;

export function createStatusBar({ top, bottom, onRadio, onHelp, onEvidence, onMirror, onExit, onWhisper }) {
  let view = null;
  let linkStatus = 'live';

  const title = el('span', { class: 'top-title' });
  const link = el('span', { class: 'top-link', 'aria-hidden': 'true', title: '連線狀態' });
  const powerLabel = el('span', { class: 'power-label' });
  const powerClock = el('span', { class: 'power-clock' });
  const power = el('span', { class: 'top-power', role: 'timer', 'aria-label': '備援電力剩餘時間' }, powerLabel, ' ', powerClock);
  top.replaceChildren(el('span', { class: 'top-corner', 'aria-hidden': 'true', text: '┌─' }), title,
    el('span', { class: 'top-fill', 'aria-hidden': 'true' }), link, power,
    el('span', { class: 'top-corner', 'aria-hidden': 'true', text: '─┐' }));

  const who = el('span', { class: 'sb-item sb-who' });
  const chapter = el('span', { class: 'sb-item sb-chapter' });
  const evidence = el('button', { type: 'button', class: 'btn sb-item sb-evidence', onclick: () => onEvidence() });
  const radio = el('button', { type: 'button', class: 'btn sb-radio', onclick: () => onRadio() });
  const help = el('button', { type: 'button', class: 'btn sb-help', text: '[?]', 'aria-label': '說明', onclick: () => onHelp() });
  const soundBtn = el('button', { type: 'button', class: 'btn sb-sound', onclick: () => sound.setEnabled(!sound.enabled) });
  const whisper = el('button', { type: 'button', class: 'btn sb-whisper', text: 'ECHO 私訊 ●', hidden: true, 'aria-label': 'ECHO 私訊：前往 COMMS 回覆', onclick: () => onWhisper() });
  const mirror = el('button', { type: 'button', class: 'btn sb-mirror', hidden: true, onclick: () => onMirror() });
  const exit = el('button', { type: 'button', class: 'btn sb-exit', text: '[ EXIT PROTOCOL ]', hidden: true, onclick: () => onExit() });
  const sep = () => el('span', { class: 'sb-sep', 'aria-hidden': 'true', text: '│' });
  bottom.replaceChildren(el('span', { class: 'sb-corner', 'aria-hidden': 'true', text: '└' }),
    who, sep(), chapter, sep(), evidence, sep(), radio, whisper, mirror, exit, help, soundBtn,
    el('span', { class: 'sb-fill', 'aria-hidden': 'true' }));

  function renderSound() {
    soundBtn.textContent = sound.enabled ? '[♪]' : '[♪̸]';
    soundBtn.setAttribute('aria-label', sound.enabled ? '音效：開（點擊關閉）' : '音效：關（點擊開啟）');
    soundBtn.setAttribute('aria-pressed', sound.enabled ? 'true' : 'false');
  }
  sound.onChange(renderSound);
  renderSound();

  function tick() {
    if (!view) return;
    const p = view.power || {};
    const started = Boolean(p.endsAt);
    const remaining = !started ? (p.remainingMs || 0) : p.depleted ? 0 : Math.max(0, p.endsAt - now());
    const depleted = started && (p.depleted || remaining <= 0);
    const on = view.effects && view.effects.powerOn;
    powerLabel.textContent = depleted ? '備援耗盡 · ECHO 供電' : on ? '電力' : '備援電力';
    powerClock.textContent = depleted ? '00:00' : formatClock(remaining);
    const powerLow = started && remaining < LOW_POWER_MS;
    document.body.classList.toggle('power-low', powerLow && !depleted);
    document.body.classList.toggle('power-out', Boolean(depleted));
    document.body.dataset.screen = screenLevel(view, { powerLow: powerLow || depleted });

    const readyAt = (view.radio && view.radio.readyAt) || 0;
    const wait = readyAt - now();
    if (wait > 0) {
      radio.textContent = `[ CH-3 ${Math.ceil(wait / 1000)}s ]`;
      radio.classList.add('cooling');
      radio.setAttribute('aria-label', `老許的對講機冷卻中，還要 ${Math.ceil(wait / 1000)} 秒`);
    } else {
      radio.textContent = '[ CH-3 呼叫老許 ● ]';
      radio.classList.remove('cooling');
      radio.setAttribute('aria-label', '用 CH-3 呼叫老許');
    }
  }

  setInterval(tick, 1000);

  return {
    update(next, { finalHidden = false } = {}) {
      view = next;
      const me = next.me || {};
      title.textContent = `ORPHEUS FACILITY OS · NODE 07 · 觀測室 ${me.role || '?'}`;
      who.textContent = `${me.role || '?'}·${me.name || '受試者'}`;
      const chapters = next.chapters || [];
      const blocks = chapters.map(c => (c.state === 'done' ? '■' : c.state === 'active' ? '▣' : '□')).join('');
      const ch = next.chapter;
      chapter.replaceChildren(
        el('span', { class: 'sb-ch', text: !ch ? 'CH-' : ch.id === 'final' ? `EXIT ${ch.title || ''}` : `CH${ch.number} ${ch.title || ''}` }),
        ' ',
        el('span', { class: 'sb-blocks', 'aria-label': `章節進度 ${chapters.filter(c => c.state === 'done').length}/${chapters.length}`, text: blocks })
      );
      const ev = next.evidence || { count: 0, total: 4 };
      evidence.textContent = `證據 ${ev.count}/${ev.total}`;
      const openCases = (next.sides || []).filter(side => !side.solved).length;
      evidence.setAttribute('aria-label', `證據 ${ev.count}/${ev.total}，${openCases} 個疑點可調查，點擊查看`);
      evidence.title = openCases ? `${openCases} 個疑點可調查` : '查看調查與證據';
      evidence.classList.toggle('has-open-cases', openCases > 0);
      const recovery = next.mirrorRecovery || {};
      mirror.hidden = !['available', 'pending'].includes(recovery.status);
      mirror.textContent = recovery.status === 'pending' ? '[ 紙本核對 ● ]' : '[ 紙本備援 ]';
      mirror.setAttribute('aria-label', recovery.status === 'pending' ? '紙本鏡像核對待處理' : '查看紙本鏡像備援');
      evidence.classList.toggle('has-evidence', ev.count > 0);
      exit.hidden = !(next.phase === 'final' && finalHidden);
      tick();
    },
    setWhisper(on) {
      whisper.hidden = !on;
    },
    setLink(status) {
      linkStatus = status;
      link.textContent = linkStatus === 'live' ? '◦' : '·';
      link.title = linkStatus === 'live' ? '即時連線' : '連線不穩，每幾秒更新一次';
      link.dataset.status = linkStatus;
    },
    tick
  };
}
