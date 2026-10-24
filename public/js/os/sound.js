// Tiny WebAudio synth. No sound files: every effect is generated.
// Audio stays silent until the first user gesture (browser rule), and the
// on/off preference lives in localStorage.
import { store } from './util.js';

const PREF_KEY = 'orpheus:sound';
let enabled = store.get(PREF_KEY, true, 'local') !== false;
let ctx = null;
let master = null;
let unlocked = false;
let lastClick = 0;
const listeners = new Set();

function ensureContext() {
  if (ctx) return ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  ctx = new AudioCtx();
  master = ctx.createGain();
  master.gain.value = 0.22;
  master.connect(ctx.destination);
  return ctx;
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  const audio = ensureContext();
  if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
}

window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });

function ready() {
  return enabled && unlocked && ensureContext() && ctx.state !== 'closed';
}

function tone({ freq = 440, type = 'square', duration = 0.08, volume = 0.3, slideTo = null, delay = 0 }) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noise({ duration = 0.3, volume = 0.25, filter = 1800, delay = 0 }) {
  const start = ctx.currentTime + delay;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.9 ? 0.6 : 1);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = filter;
  band.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(band).connect(gain).connect(master);
  source.start(start);
}

export const sound = {
  get enabled() {
    return enabled;
  },
  setEnabled(value) {
    enabled = Boolean(value);
    store.set(PREF_KEY, enabled, 'local');
    if (enabled) unlock();
    listeners.forEach(fn => fn(enabled));
  },
  onChange(fn) {
    listeners.add(fn);
  },
  key() {
    if (!ready()) return;
    const t = performance.now();
    if (t - lastClick < 28) return;
    lastClick = t;
    tone({ freq: 1800 + Math.random() * 400, type: 'square', duration: 0.012, volume: 0.05 });
  },
  blip() {
    if (!ready()) return;
    tone({ freq: 880, type: 'sine', duration: 0.07, volume: 0.18 });
    tone({ freq: 1320, type: 'sine', duration: 0.06, volume: 0.12, delay: 0.06 });
  },
  glitch() {
    if (!ready()) return;
    for (let i = 0; i < 5; i += 1) {
      tone({ freq: 200 + Math.random() * 900, type: 'sawtooth', duration: 0.03, volume: 0.07, delay: i * 0.035 });
    }
  },
  radio() {
    if (!ready()) return;
    noise({ duration: 0.35, volume: 0.22, filter: 2400 });
    tone({ freq: 1200, type: 'sine', duration: 0.05, volume: 0.08, delay: 0.32 });
  },
  chime() {
    if (!ready()) return;
    [523, 659, 784, 1046].forEach((freq, i) => tone({ freq, type: 'triangle', duration: 0.28, volume: 0.2, delay: i * 0.09 }));
  },
  buzz() {
    if (!ready()) return;
    tone({ freq: 110, type: 'sawtooth', duration: 0.35, volume: 0.25 });
    tone({ freq: 116, type: 'square', duration: 0.35, volume: 0.12 });
  },
  alarm() {
    if (!ready()) return;
    for (let i = 0; i < 3; i += 1) {
      tone({ freq: 740, slideTo: 520, type: 'square', duration: 0.32, volume: 0.12, delay: i * 0.4 });
    }
  },
  hum() {
    if (!ready()) return;
    tone({ freq: 60, slideTo: 180, type: 'sawtooth', duration: 0.9, volume: 0.12 });
    noise({ duration: 0.5, volume: 0.08, filter: 600, delay: 0.1 });
  }
};
